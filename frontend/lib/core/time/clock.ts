// ─────────────────────────────────────────────────────────────
// StoreReady Core — Clock Abstraction
// Replaces direct new Date() calls for testability
// ─────────────────────────────────────────────────────────────

export interface IClock {
  /** Current date-time as a Date object */
  now(): Date;
  /** Current date-time as ISO-8601 string */
  nowISO(): string;
  /** Current date as YYYY-MM-DD string */
  today(): string;
  /** Returns current Unix timestamp in milliseconds */
  timestamp(): number;
  /** Days elapsed between two ISO-8601 date strings (absolute) */
  daysBetween(a: string, b: string): number;
  /** Returns true if the given ISO date is in the past */
  isPast(isoDate: string): boolean;
  /** Returns true if the given ISO date is in the future */
  isFuture(isoDate: string): boolean;
}

// ───── SystemClock ─────
// Production: delegates to real system time.

export class SystemClock implements IClock {
  now(): Date {
    return new Date();
  }
  nowISO(): string {
    return new Date().toISOString();
  }
  today(): string {
    return new Date().toISOString().substring(0, 10);
  }
  timestamp(): number {
    return Date.now();
  }
  daysBetween(a: string, b: string): number {
    const ms = Math.abs(new Date(b).getTime() - new Date(a).getTime());
    return Math.floor(ms / (1000 * 60 * 60 * 24));
  }
  isPast(isoDate: string): boolean {
    return new Date(isoDate) < new Date();
  }
  isFuture(isoDate: string): boolean {
    return new Date(isoDate) > new Date();
  }
}

// ───── FixedClock ─────
// Testing: always returns a predetermined date-time.

export class FixedClock implements IClock {
  private fixed: Date;

  constructor(date: Date | string) {
    this.fixed = typeof date === "string" ? new Date(date) : date;
  }

  now(): Date { return new Date(this.fixed); }
  nowISO(): string { return this.fixed.toISOString(); }
  today(): string { return this.fixed.toISOString().substring(0, 10); }
  timestamp(): number { return this.fixed.getTime(); }

  daysBetween(a: string, b: string): number {
    const ms = Math.abs(new Date(b).getTime() - new Date(a).getTime());
    return Math.floor(ms / (1000 * 60 * 60 * 24));
  }
  isPast(isoDate: string): boolean {
    return new Date(isoDate) < this.fixed;
  }
  isFuture(isoDate: string): boolean {
    return new Date(isoDate) > this.fixed;
  }

  /** Advances the fixed clock by the given number of minutes */
  advance(minutes: number): void {
    this.fixed = new Date(this.fixed.getTime() + minutes * 60_000);
  }
}

// ───── Default Singleton ─────

export const defaultClock: IClock = new SystemClock();
