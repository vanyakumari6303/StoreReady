// ─────────────────────────────────────────────────────────────
// StoreReady Security — Risk Score Engine
// Calculates a 0-100 threat risk score based on security signals
// ─────────────────────────────────────────────────────────────

export interface RiskSignals {
  failedLoginCount: number;
  suspiciousLoginCount: number;
  differentIpCount: number;
  mfaFailures: number;
  blockedApiCalls: number;
  unusualHour: boolean;   // Login at an unusual time (e.g. 2-4am)
}

export interface RiskAssessment {
  score: number;          // 0-100
  level: "low" | "medium" | "high" | "critical";
  signals: RiskSignals;
  shouldLock: boolean;
  reason?: string;
}

export interface IRiskScoreEngine {
  assess(userId: string, signals: RiskSignals): RiskAssessment;
}

export class RiskScoreEngine implements IRiskScoreEngine {
  public assess(userId: string, signals: RiskSignals): RiskAssessment {
    let score = 0;

    // Failed logins — weighted heavily
    score += Math.min(signals.failedLoginCount * 10, 40);

    // Suspicious login patterns
    score += Math.min(signals.suspiciousLoginCount * 8, 24);

    // Multiple IPs in a short window
    score += Math.min(signals.differentIpCount * 5, 20);

    // MFA failures
    score += Math.min(signals.mfaFailures * 6, 12);

    // Blocked API calls
    score += Math.min(signals.blockedApiCalls * 2, 6);

    // Unusual hour
    if (signals.unusualHour) score += 8;

    // Cap at 100
    score = Math.min(score, 100);

    const level =
      score >= 80 ? "critical" :
      score >= 60 ? "high" :
      score >= 40 ? "medium" : "low";

    const shouldLock = score >= 80;

    const reason = shouldLock
      ? `Risk score ${score}/100 exceeds threshold. Account locked for security review.`
      : undefined;

    return { score, level, signals, shouldLock, reason };
  }
}

export const defaultRiskScoreEngine = new RiskScoreEngine();
