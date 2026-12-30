
import Session from "./sessionModel.mjs";

const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000;
const ABSOLUTE_SESSION_TIMEOUT_MS = 8 * 60 * 60 * 1000;

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const adminRoles = [
  "superAdmin",
  "managerAdmin",
  "telecaller",
  "collegeAdmin",
  "collegeStaff",
  "consultationAdmin",
  "consultationStaff",
];

function getNextThreeAmIst(now = new Date()) {
  const istTime = new Date(now.getTime() + IST_OFFSET_MS);

  istTime.setUTCHours(3, 0, 0, 0);

  if (istTime.getTime() <= now.getTime() + IST_OFFSET_MS) {
    istTime.setUTCDate(istTime.getUTCDate() + 1);
  }

  return new Date(istTime.getTime() - IST_OFFSET_MS);
}

// Create a new server-side session.
export async function createSession(userId, refreshTokenHash, role) {
  if (!userId || !refreshTokenHash) {
    throw new Error("User ID and refresh token hash are required.");
  }

  const now = new Date();

  const absoluteExpiresAt = adminRoles.includes(role)
    ? getNextThreeAmIst(now)
    : new Date(now.getTime() + ABSOLUTE_SESSION_TIMEOUT_MS);

  const session = await Session.create({
    user: userId,
    role, // Added
    refreshTokenHash,
    lastActivityAt: now,
    lastRefreshAt: now,
    absoluteExpiresAt,
  });

  return session;
}

// Check whether a session is revoked, inactive, or absolutely expired.
export function getSessionExpiryReason(session, now = new Date()) {
  if (!session) {
    return "SESSION_NOT_FOUND";
  }

  if (session.revokedAt) {
    return "SESSION_REVOKED";
  }

  if (session.absoluteExpiresAt <= now) {
    return "SESSION_ABSOLUTE_EXPIRED";
  }

  // Admin: only 3 AM absolute expiry.
  if (adminRoles.includes(session.role)) {
    return null;
  }

  // Student: existing 15-minute inactivity timeout.
  const inactivityExpiresAt =
    new Date(session.lastActivityAt).getTime() +
    INACTIVITY_TIMEOUT_MS;

  if (inactivityExpiresAt <= now.getTime()) {
    return "SESSION_IDLE_EXPIRED";
  }

  return null;
}

// Update meaningful authenticated activity.
// Never extend the original absolute expiry.
export async function updateSessionActivity(
  sessionId,
  role,
  now = new Date()
) {
  const query = {
    _id: sessionId,
    revokedAt: null,
    absoluteExpiresAt: { $gt: now },
  };

  // Student only: retain 15-minute inactivity restriction.
  if (!adminRoles.includes(role)) {
    query.lastActivityAt = {
      $gt: new Date(now.getTime() - INACTIVITY_TIMEOUT_MS),
    };
  }

  return Session.findOneAndUpdate(
    query,
    {
      $max: {
        lastActivityAt: now,
      },
    },
    {
      returnDocument: "after",
    }
  );
}

// Revoke a session immediately.
export async function revokeSession(sessionId) {
  if (!sessionId) {
    return null;
  }

  return Session.findOneAndUpdate(
    {
      _id: sessionId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    }
  );
}

export async function revokeAllUserSessions(userId, mongoSession = null) {
  if (!userId) return null;

  const now = new Date();

  return Session.updateMany(
    {
      user: userId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: now,
      },
    },
    mongoSession ? { session: mongoSession } : {}
  );
}
