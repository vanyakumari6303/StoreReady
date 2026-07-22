// ─────────────────────────────────────────────────────────────
// StoreReady Admin — Enterprise Secret Manager
// Provides a secure vault interface for sensitive credentials
// IMPORTANT: Never exposes plaintext secrets to the UI layer
// ─────────────────────────────────────────────────────────────

import { sha256 } from "../security/jwt";
import { readFromStorage, writeToStorage } from "./storage";
import { generateId } from "./engine/helpers";

const SECRET_STORE_KEY = "storeready_admin_secrets_v1";

export type SecretType =
  | "database"
  | "smtp"
  | "payment"
  | "jwt"
  | "oauth"
  | "webhook"
  | "api_key"
  | "custom";

export interface SecretRecord {
  id: string;
  name: string;
  type: SecretType;
  hashedValue: string;    // SHA-256 hash — NEVER store plaintext
  description?: string;
  tenantId: string;
  createdAt: string;
  rotatedAt?: string;
  active: boolean;
}

export interface ISecretManager {
  storeSecret(tenantId: string, name: string, type: SecretType, plaintext: string, description?: string): Promise<string>;
  verifySecret(tenantId: string, secretId: string, candidatePlaintext: string): Promise<boolean>;
  listSecrets(tenantId: string): Promise<Omit<SecretRecord, "hashedValue">[]>;
  rotateSecret(tenantId: string, secretId: string, newPlaintext: string): Promise<boolean>;
  revokeSecret(tenantId: string, secretId: string): Promise<void>;
}

export class SecretManager implements ISecretManager {
  private getSecrets(): SecretRecord[] {
    return readFromStorage<SecretRecord[]>(SECRET_STORE_KEY, []);
  }

  private save(secrets: SecretRecord[]): void {
    writeToStorage(SECRET_STORE_KEY, secrets);
  }

  public async storeSecret(
    tenantId: string,
    name: string,
    type: SecretType,
    plaintext: string,
    description?: string
  ): Promise<string> {
    const id = generateId("sec");
    const hashedValue = sha256(`secret_salt_${tenantId}::${plaintext}`);

    const record: SecretRecord = {
      id,
      name,
      type,
      hashedValue,
      description,
      tenantId,
      createdAt: new Date().toISOString(),
      active: true,
    };

    const secrets = this.getSecrets();
    secrets.push(record);
    this.save(secrets);

    return id; // Return ID only — caller never receives plaintext back
  }

  public async verifySecret(tenantId: string, secretId: string, candidatePlaintext: string): Promise<boolean> {
    const secrets = this.getSecrets();
    const record = secrets.find((s) => s.id === secretId && s.tenantId === tenantId && s.active);
    if (!record) return false;

    const candidateHash = sha256(`secret_salt_${tenantId}::${candidatePlaintext}`);
    return candidateHash === record.hashedValue;
  }

  public async listSecrets(tenantId: string): Promise<Omit<SecretRecord, "hashedValue">[]> {
    const secrets = this.getSecrets();
    return secrets
      .filter((s) => s.tenantId === tenantId)
      .map(({ hashedValue: _omit, ...safe }) => safe); // Strip hashed value from list
  }

  public async rotateSecret(tenantId: string, secretId: string, newPlaintext: string): Promise<boolean> {
    const secrets = this.getSecrets();
    const idx = secrets.findIndex((s) => s.id === secretId && s.tenantId === tenantId);
    if (idx === -1) return false;

    secrets[idx] = {
      ...secrets[idx],
      hashedValue: sha256(`secret_salt_${tenantId}::${newPlaintext}`),
      rotatedAt: new Date().toISOString(),
    };
    this.save(secrets);
    return true;
  }

  public async revokeSecret(tenantId: string, secretId: string): Promise<void> {
    const secrets = this.getSecrets();
    const idx = secrets.findIndex((s) => s.id === secretId && s.tenantId === tenantId);
    if (idx !== -1) {
      secrets[idx] = { ...secrets[idx], active: false };
      this.save(secrets);
    }
  }
}

export const defaultSecretManager = new SecretManager();
