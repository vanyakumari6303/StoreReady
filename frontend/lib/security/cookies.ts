// ─────────────────────────────────────────────────────────────
// StoreReady Security — Cookie Simulation Manager
// Simulates secure HttpOnly client cookie state (strictly client-side)
// WARNING: In production environments, this simulation must be replaced
// by actual secure HttpOnly cookies set by a server response.
// ─────────────────────────────────────────────────────────────

export interface ICookieOptions {
  path?: string;
  domain?: string;
  maxAge?: number;
  secure?: boolean;
  sameSite?: "lax" | "strict" | "none";
}

export interface ISecureCookieSimulation {
  set(name: string, value: string, options?: ICookieOptions): void;
  get(name: string): string | null;
  delete(name: string): void;
}

export class SecureCookieSimulation implements ISecureCookieSimulation {
  private memoryCookieStore = new Map<string, { value: string; expiresAt?: number }>();

  public set(name: string, value: string, options?: ICookieOptions): void {
    const expiresAt = options?.maxAge ? Date.now() + options.maxAge * 1000 : undefined;
    this.memoryCookieStore.set(name, { value, expiresAt });
  }

  public get(name: string): string | null {
    const cookie = this.memoryCookieStore.get(name);
    if (!cookie) return null;
    if (cookie.expiresAt && Date.now() > cookie.expiresAt) {
      this.memoryCookieStore.delete(name);
      return null;
    }
    return cookie.value;
  }

  public delete(name: string): void {
    this.memoryCookieStore.delete(name);
  }
}

export const defaultCookieSimulation = new SecureCookieSimulation();
export { SecureCookieSimulation as SecureCookieSim };
