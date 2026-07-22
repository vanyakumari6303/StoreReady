// ─────────────────────────────────────────────────────────────
// Admin Engine Password Policy rules
// Enforces minimum length, numeric, and special characters checks
// ─────────────────────────────────────────────────────────────

import { PasswordPolicy } from "../types";

export const defaultPasswordPolicy: PasswordPolicy = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumeric: true,
  requireSpecial: true,
  lockoutThreshold: 5,
};

export class PasswordPolicyEngine {
  private policy = { ...defaultPasswordPolicy };

  public getPolicy(): PasswordPolicy {
    return { ...this.policy };
  }

  public updatePolicy(newPolicy: Partial<PasswordPolicy>): void {
    this.policy = { ...this.policy, ...newPolicy };
  }

  /**
   * Evaluates if password conforms to policy rules bounds.
   */
  public validate(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < this.policy.minLength) {
      errors.push(`Password must exceed ${this.policy.minLength} characters limit.`);
    }
    if (this.policy.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push("Password must contain at least one uppercase letter.");
    }
    if (this.policy.requireLowercase && !/[a-z]/.test(password)) {
      errors.push("Password must contain at least one lowercase letter.");
    }
    if (this.policy.requireNumeric && !/[0-9]/.test(password)) {
      errors.push("Password must contain at least one numeric digit.");
    }
    if (this.policy.requireSpecial && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push("Password must contain at least one special character symbol.");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
export const passwordPolicyEngine = new PasswordPolicyEngine();
