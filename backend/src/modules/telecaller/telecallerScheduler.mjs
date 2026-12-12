
import User from "../users/userModel.mjs";
import Session from "../auth/sessionModel.mjs";

import {
  assignNewLeadsToTelecallers,
} from "./telecallerAssignmentService.mjs";

const istOffsetMs = 330 * 60 * 1000;

const assignmentHour = 9;
const logoutHour = 3;

let assignmentTimer = null;
let logoutTimer = null;
let schedulerStarted = false;

// Get the next scheduled IST time.
const getNextIstTime = (hour, minute = 0) => {
  const currentDate = new Date();

  const indiaDate = new Date(
    currentDate.getTime() + istOffsetMs
  );

  indiaDate.setUTCHours(hour, minute, 0, 0);

  if (
    indiaDate.getTime() <=
    currentDate.getTime() + istOffsetMs
  ) {
    indiaDate.setUTCDate(
      indiaDate.getUTCDate() + 1
    );
  }

  return new Date(
    indiaDate.getTime() - istOffsetMs
  );
};

// Revoke all active telecaller sessions.
const logoutTelecallers = async () => {
  const telecallers = await User.find({
    role: "telecaller",
  })
    .select("_id")
    .lean();

  if (telecallers.length === 0) {
    console.log("No telecaller accounts found for auto logout.");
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
    `Telecaller auto logout completed. Sessions revoked: ${result.modifiedCount}`
  );
};

// Schedule a task every day at the selected IST time.
const scheduleDailyTask = (
  hour,
  minute,
  task,
  taskName,
  updateTimer
) => {
  const nextRun = getNextIstTime(hour, minute);

  const delay = Math.max(
    0,
    nextRun.getTime() - Date.now()
  );

  const timer = setTimeout(async () => {
    updateTimer(null);

    try {
      console.log(
        `${taskName} started at ${new Date().toISOString()}`
      );

      await task();

      console.log(`${taskName} completed successfully.`);
    } catch (error) {
      console.error(
        `${taskName} failed:`,
        error.message
      );
    } finally {
      // Schedule the next run only if scheduler is active.
      if (schedulerStarted) {
        const nextTimer = scheduleDailyTask(
          hour,
          minute,
          task,
          taskName,
          updateTimer
        );

        updateTimer(nextTimer);
      }
    }
  }, delay);

  timer.unref();

  return timer;
};

// Start daily telecaller schedulers.
export const startTelecallerSchedulers = () => {
  if (schedulerStarted) {
    console.log(
      "Telecaller schedulers are already running."
    );
    return;
  }

  schedulerStarted = true;

  assignmentTimer = scheduleDailyTask(
    assignmentHour,
    0,
    async () => {
      console.log(
        "Starting daily automatic lead assignment..."
      );

      const result =
        await assignNewLeadsToTelecallers();

      console.log(
        "Daily lead assignment result:",
        result
      );
    },
    "Daily lead assignment",
    (timer) => {
      assignmentTimer = timer;
    }
  );

  logoutTimer = scheduleDailyTask(
    logoutHour,
    0,
    logoutTelecallers,
    "Daily telecaller logout",
    (timer) => {
      logoutTimer = timer;
    }
  );

  console.log(
    "Telecaller schedulers started. Assignment: 9 AM IST, Logout: 3 AM IST."
  );
};

// Stop schedulers during server shutdown.
export const stopTelecallerSchedulers = () => {
  schedulerStarted = false;

  if (assignmentTimer) {
    clearTimeout(assignmentTimer);
    assignmentTimer = null;
  }

  if (logoutTimer) {
    clearTimeout(logoutTimer);
    logoutTimer = null;
  }

  console.log("Telecaller schedulers stopped.");
};
