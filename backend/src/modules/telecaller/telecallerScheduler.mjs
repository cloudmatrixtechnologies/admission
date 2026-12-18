
import User from "../users/userModel.mjs";
import Session from "../auth/sessionModel.mjs";
import TelecallerSchedulerLock from "./telecallerSchedulerLockModel.mjs";
import {
  assignNewLeadsToTelecallers,
} from "./telecallerAssignmentService.mjs";

const istOffsetMs = 330 * 60 * 1000;
const assignmentHour = 9;
const logoutHour = 3;
const lockDurationMs = 30 * 60 * 1000;

let assignmentTimer = null;
let logoutTimer = null;
let schedulerStarted = false;

const getIndiaDateKey = () => {
  const indiaDate = new Date(Date.now() + istOffsetMs);

  return [
    indiaDate.getUTCFullYear(),
    String(indiaDate.getUTCMonth() + 1).padStart(2, "0"),
    String(indiaDate.getUTCDate()).padStart(2, "0"),
  ].join("-");
};

const getNextIstTime = (hour, minute = 0) => {
  const now = new Date();
  const indiaNow = new Date(now.getTime() + istOffsetMs);

  const targetIndiaTime = new Date(
    Date.UTC(
      indiaNow.getUTCFullYear(),
      indiaNow.getUTCMonth(),
      indiaNow.getUTCDate(),
      hour,
      minute,
      0,
      0
    )
  );

  if (targetIndiaTime.getTime() <= indiaNow.getTime()) {
    targetIndiaTime.setUTCDate(
      targetIndiaTime.getUTCDate() + 1
    );
  }

  return new Date(
    targetIndiaTime.getTime() - istOffsetMs
  );
};

const acquireSchedulerLock = async (lockName) => {
  const now = new Date();

  try {
    const lock = await TelecallerSchedulerLock.findOneAndUpdate(
      {
        lockName,
        lockedUntil: { $lte: now },
      },
      {
        $set: {
          lockedAt: now,
          lockedUntil: new Date(now.getTime() + lockDurationMs),
        },
      },
      {
        returnDocument: "after",
      }
    );

    if (lock) {
      return lock._id;
    }

    const existingLock = await TelecallerSchedulerLock.findOne({
      lockName,
    }).lean();

    if (existingLock) {
      return null;
    }

    const createdLock = await TelecallerSchedulerLock.create({
      lockName,
      lockedAt: now,
      lockedUntil: new Date(now.getTime() + lockDurationMs),
    });

    return createdLock._id;
  } catch (error) {
    if (error.code === 11000) {
      return null;
    }

    throw error;
  }
};

const releaseSchedulerLock = async (lockName, lockId) => {
  await TelecallerSchedulerLock.updateOne(
    {
      _id: lockId,
      lockName,
    },
    {
      $set: {
        lockedUntil: new Date(0),
      },
    }
  );
};

const runLockedTask = async (taskName, task) => {
  const lockName = `${taskName}:${getIndiaDateKey()}`;

  const lockId = await acquireSchedulerLock(lockName);

  if (!lockId) {
    console.log(`[Telecaller Scheduler] ${taskName} already running or completed.`);
    return false;
  }

  try {
    await task();

    // Keep successful daily lock until the next day.
    await TelecallerSchedulerLock.updateOne(
      {
        _id: lockId,
        lockName,
      },
      {
        $set: {
          lockedUntil: getNextIstTime(0, 0),
        },
      }
    );

    return true;
  } catch (error) {
    await releaseSchedulerLock(lockName, lockId);
    throw error;
  }
};

const logoutTelecallers = async () => {
  const telecallers = await User.find({
    role: "telecaller",
  })
    .select("_id")
    .lean();

  if (telecallers.length === 0) {
    console.log("[Telecaller Scheduler] No telecallers found.");
    return;
  }

  const telecallerIds = telecallers.map(
    (telecaller) => telecaller._id
  );

  const result = await Session.updateMany(
    {
      user: { $in: telecallerIds },
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    }
  );

  console.log(
    `[Telecaller Scheduler] Revoked ${result.modifiedCount} telecaller sessions.`
  );
};

const scheduleDailyTask = (
  taskName,
  hour,
  task,
  timerSetter
) => {
  const scheduleNextRun = () => {
    const nextRun = getNextIstTime(hour);
    const delay = Math.max(
      0,
      nextRun.getTime() - Date.now()
    );

    const timer = setTimeout(async () => {
      try {
        const executed = await runLockedTask(
          taskName,
          task
        );

        if (executed) {
          console.log(
            `[Telecaller Scheduler] ${taskName} completed successfully.`
          );
        }
      } catch (error) {
        console.error(
          `[Telecaller Scheduler] ${taskName} failed:`,
          error
        );
      } finally {
        scheduleNextRun();
      }
    }, delay);

    timerSetter(timer);
  };

  scheduleNextRun();
};

export const startTelecallerSchedulers = () => {
  if (schedulerStarted) {
    return;
  }

  schedulerStarted = true;

  scheduleDailyTask(
    "daily-lead-assignment",
    assignmentHour,
    assignNewLeadsToTelecallers,
    (timer) => {
      assignmentTimer = timer;
    }
  );

  scheduleDailyTask(
    "daily-telecaller-logout",
    logoutHour,
    logoutTelecallers,
    (timer) => {
      logoutTimer = timer;
    }
  );

  console.log(
    "[Telecaller Scheduler] Started. Lead assignment: 9 AM IST. Logout: 3 AM IST."
  );
};

export const stopTelecallerSchedulers = () => {
  if (assignmentTimer) {
    clearTimeout(assignmentTimer);
    assignmentTimer = null;
  }

  if (logoutTimer) {
    clearTimeout(logoutTimer);
    logoutTimer = null;
  }

  schedulerStarted = false;

  console.log("[Telecaller Scheduler] Stopped.");
};
