// ─────────────────────────────────────────────────────────────
// StoreReady Security — CSRF Protection Token Manager
// Generates, rotates, and validates Anti-CSRF verification codes
// ─────────────────────────────────────────────────────────────

import { generateId } from "../admin/engine/helpers";

export interface ICsrfProtector {
  generate(): string;
  validate(token: string, clientToken: string): boolean;
  rotate(oldToken: string): string;
}

export class CsrfProtector implements ICsrfProtector {
  private activeTokens = new Set<string>();

  public generate(): string {
    const token = `csrf_${generateId("sec")}_${generateId("token")}`;
    this.activeTokens.add(token);
    return token;
  }

  public validate(token: string, clientToken: string): boolean {
    if (!token || !clientToken) return false;
    if (token !== clientToken) return false;
    return this.activeTokens.has(token);
  }

  public rotate(oldToken: string): string {
    this.activeTokens.delete(oldToken);
    return this.generate();
  }
}

export const defaultCsrfProtector = new CsrfProtector();
