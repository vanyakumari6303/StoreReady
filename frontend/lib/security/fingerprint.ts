// ─────────────────────────────────────────────────────────────
// StoreReady Security — Browser & Device Fingerprinting
// Generates a deterministic device signature hash from environment variables
// ─────────────────────────────────────────────────────────────

import { sha256 } from "./jwt";

export interface DeviceMetadata {
  userAgent: string;
  timezone: string;
  language: string;
  platform: string;
  ip?: string;
}

export interface IDeviceFingerprinter {
  generateFingerprint(meta: DeviceMetadata): string;
  validateFingerprint(storedHash: string, currentHash: string): boolean;
}

export class DeviceFingerprinter implements IDeviceFingerprinter {
  public generateFingerprint(meta: DeviceMetadata): string {
    const raw = `${meta.userAgent}|${meta.timezone}|${meta.language}|${meta.platform}|${meta.ip || "127.0.0.1"}`;
    return sha256(raw);
  }

  public validateFingerprint(storedHash: string, currentHash: string): boolean {
    return storedHash === currentHash;
  }
}

export const defaultDeviceFingerprinter = new DeviceFingerprinter();
