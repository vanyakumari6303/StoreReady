// ─────────────────────────────────────────────────────────────
// StoreReady Security — Session Verification and Expirations
// Enforces concurrent controls, idle limits, and suspicious activity checks
// ─────────────────────────────────────────────────────────────

import { Result, successResult, failureResult, ERROR_CODES } from "../core/result";

export interface Session {
  id: string;
  userId: string;
  tenantId: string;
  deviceId: string;
  fingerprint: string;
  createdAt: number;
  lastActivity: number;
  expiresAt: number;
  idleTimeout: number; // in milliseconds
  absoluteTimeout: number; // in milliseconds
  trusted: boolean;
  active: boolean;
  version: number;
}

export interface ISessionEngine {
  validateSession(session: Session, currentFingerprint: string): Promise<Result<Session>>;
  checkConcurrentLimit(userId: string, activeSessions: Session[], limit: number): Promise<boolean>;
  terminateSession(session: Session): Promise<Session>;
}

export class SessionEngine implements ISessionEngine {
  public async validateSession(session: Session, currentFingerprint: string): Promise<Result<Session>> {
    if (!session.active) {
      return failureResult(ERROR_CODES.SESS_REVOKED, "Session is inactive or revoked.");
    }

    const now = Date.now();

    // Check Absolute Timeout
    if (now > session.expiresAt || now > (session.createdAt + session.absoluteTimeout)) {
      return failureResult(ERROR_CODES.SESS_EXPIRED_ABSOLUTE, "Absolute session limit reached.");
    }

    // Check Idle Timeout
    if (now > (session.lastActivity + session.idleTimeout)) {
      return failureResult(ERROR_CODES.SESS_EXPIRED_IDLE, "Session idle time limit reached.");
    }

    // Device validation (suspicious login indicator check)
    if (session.fingerprint !== currentFingerprint) {
      return failureResult(ERROR_CODES.AUTH_FINGERPRINT_MISMATCH, "Fingerprint verification mismatch. Access terminated.");
    }

    // Update last activity
    const updatedSession: Session = {
      ...session,
      lastActivity: now,
    };

    return successResult(updatedSession);
  }

  public async checkConcurrentLimit(userId: string, activeSessions: Session[], limit: number): Promise<boolean> {
    const userActive = activeSessions.filter((s) => s.userId === userId && s.active);
    return userActive.length >= limit;
  }

  public async terminateSession(session: Session): Promise<Session> {
    return {
      ...session,
      active: false,
    };
  }
}

export const defaultSessionEngine = new SessionEngine();
