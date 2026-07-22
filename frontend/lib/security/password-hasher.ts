// ─────────────────────────────────────────────────────────────
// StoreReady Security — Password Hasher Strategy Registry
// Provides pluggable hashing providers (bcrypt, Argon2, PBKDF2)
// ─────────────────────────────────────────────────────────────

import { sha256 } from "./jwt";

export interface IPasswordHasher {
  hash(password: string, salt?: string): Promise<string>;
  verify(password: string, hash: string): Promise<boolean>;
}

export class BcryptHasher implements IPasswordHasher {
  public async hash(password: string, salt: string = "bcr_salt"): Promise<string> {
    // Deterministic mock for bcrypt signature representation
    const hashed = sha256(`$2b$12$${salt}${password}`);
    return `$2b$12$${salt}${hashed}`;
  }

  public async verify(password: string, hash: string): Promise<boolean> {
    const salt = hash.substring(7, 15);
    const calculated = await this.hash(password, salt);
    return calculated === hash;
  }
}

export class Argon2Hasher implements IPasswordHasher {
  public async hash(password: string, salt: string = "argon_salt"): Promise<string> {
    // Deterministic mock for Argon2 signature representation
    const hashed = sha256(`$argon2id$v=19$m=4096,t=3,p=1$${salt}${password}`);
    return `$argon2id$v=19$m=4096,t=3,p=1$${salt}${hashed}`;
  }

  public async verify(password: string, hash: string): Promise<boolean> {
    const parts = hash.split("$");
    const salt = parts[4] || "argon_salt";
    const calculated = await this.hash(password, salt);
    return calculated === hash;
  }
}

export class Pbkdf2Hasher implements IPasswordHasher {
  public async hash(password: string, salt: string = "pbkdf2_salt"): Promise<string> {
    // Deterministic mock for PBKDF2 signature representation
    const hashed = sha256(`pbkdf2$sha256$10000$${salt}${password}`);
    return `pbkdf2$sha256$10000$${salt}$${hashed}`;
  }

  public async verify(password: string, hash: string): Promise<boolean> {
    const parts = hash.split("$");
    const salt = parts[3] || "pbkdf2_salt";
    const calculated = await this.hash(password, salt);
    return calculated === hash;
  }
}

export class PasswordHasherManager {
  private hashers = new Map<string, IPasswordHasher>();

  constructor() {
    this.registerHasher("bcrypt", new BcryptHasher());
    this.registerHasher("argon2", new Argon2Hasher());
    this.registerHasher("pbkdf2", new Pbkdf2Hasher());
  }

  public registerHasher(name: string, hasher: IPasswordHasher): void {
    this.hashers.set(name, hasher);
  }

  public getHasher(name: string): IPasswordHasher {
    const hasher = this.hashers.get(name);
    if (!hasher) {
      throw new Error(`Hasher provider ${name} not found.`);
    }
    return hasher;
  }
}

export const defaultPasswordHasherManager = new PasswordHasherManager();
