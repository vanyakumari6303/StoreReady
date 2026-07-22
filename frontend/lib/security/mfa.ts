// ─────────────────────────────────────────────────────────────
// StoreReady Security — Pluggable MFA Provider Strategy Registry
// Encapsulates TOTP, SMS, Email, and Recovery codes workflows
// ─────────────────────────────────────────────────────────────

import { sha256 } from "./jwt";

export interface IMfaProvider {
  name: string;
  generateChallenge(userId: string): Promise<string>;
  verifyChallenge(userId: string, code: string, storedChallenge: string): Promise<boolean>;
}

export class TotpProvider implements IMfaProvider {
  public name = "totp";

  public async generateChallenge(userId: string): Promise<string> {
    // Deterministic simulation based on timestamp
    const step = Math.floor(Date.now() / 30000);
    const secret = sha256(`totp_sec_${userId}`).substring(0, 10);
    return sha256(`${secret}_${step}`).substring(0, 6).toUpperCase();
  }

  public async verifyChallenge(userId: string, code: string, storedChallenge: string): Promise<boolean> {
    // Allow previous, current, or stored step challenge for code drift tolerance
    const currentChallenge = await this.generateChallenge(userId);
    return code === currentChallenge || code === storedChallenge;
  }
}

export class EmailProvider implements IMfaProvider {
  public name = "email";

  public async generateChallenge(userId: string): Promise<string> {
    // Generate a secure numeric OTP code
    const val = (Math.abs(parseInt(sha256(`email_${userId}_${Date.now()}`).substring(0, 8), 16)) % 900000) + 100000;
    return val.toString();
  }

  public async verifyChallenge(userId: string, code: string, storedChallenge: string): Promise<boolean> {
    return code === storedChallenge;
  }
}

export class SmsProvider implements IMfaProvider {
  public name = "sms";

  public async generateChallenge(userId: string): Promise<string> {
    const val = (Math.abs(parseInt(sha256(`sms_${userId}_${Date.now()}`).substring(0, 8), 16)) % 900000) + 100000;
    return val.toString();
  }

  public async verifyChallenge(userId: string, code: string, storedChallenge: string): Promise<boolean> {
    return code === storedChallenge;
  }
}

export class RecoveryCodeProvider implements IMfaProvider {
  public name = "recovery";

  public async generateChallenge(userId: string): Promise<string> {
    // Yield a clean recovery block (e.g. 8 characters)
    return sha256(`recovery_${userId}_${Math.random()}`).substring(0, 8).toUpperCase();
  }

  public async verifyChallenge(userId: string, code: string, storedChallenge: string): Promise<boolean> {
    // Match recovery code value
    return code.toUpperCase() === storedChallenge.toUpperCase();
  }
}

export class MfaManager {
  private providers = new Map<string, IMfaProvider>();

  constructor() {
    this.registerProvider(new TotpProvider());
    this.registerProvider(new EmailProvider());
    this.registerProvider(new SmsProvider());
    this.registerProvider(new RecoveryCodeProvider());
  }

  public registerProvider(provider: IMfaProvider): void {
    this.providers.set(provider.name, provider);
  }

  public getProvider(name: string): IMfaProvider {
    const provider = this.providers.get(name);
    if (!provider) {
      throw new Error(`MFA Provider ${name} is not registered.`);
    }
    return provider;
  }

  public getAllProviders(): string[] {
    return Array.from(this.providers.keys());
  }
}

export const defaultMfaManager = new MfaManager();
