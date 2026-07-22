// ─────────────────────────────────────────────────────────────
// StoreReady Core — ID Generator
// Centralized factory for all identifier types
// ─────────────────────────────────────────────────────────────

export interface IIdGenerator {
  /** prefix_TIMESTAMP36_RANDOM4 — general purpose */
  newId(prefix: string): string;
  /** RFC 4122 v4 UUID (pure JS, no crypto dependency) */
  newUUID(): string;
  /** prefix_0001, prefix_0002, ... — display-safe sequential */
  newSequential(prefix: string, sequence: number): string;
  /** INV-YYYYMMDD-NNNN */
  newInvoiceNumber(date?: Date): string;
  /** ORD-YYYYMMDD-NNNN */
  newOrderNumber(date?: Date): string;
  /** AUD_TIMESTAMP36_RANDOM */
  newAuditId(): string;
}

export class IdGenerator implements IIdGenerator {
  private invoiceSeq = 1;
  private orderSeq = 1;

  newId(prefix: string): string {
    const ts = Date.now().toString(36).toUpperCase();
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${prefix}_${ts}_${rand}`;
  }

  /**
   * Pure JS RFC 4122 v4 UUID.
   * No window.crypto dependency — safe in SSR and test environments.
   */
  newUUID(): string {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  newSequential(prefix: string, sequence: number): string {
    return `${prefix}_${String(sequence).padStart(4, "0")}`;
  }

  newInvoiceNumber(date = new Date()): string {
    const dateStr = date.toISOString().substring(0, 10).replace(/-/g, "");
    const seq = String(this.invoiceSeq++).padStart(4, "0");
    return `INV-${dateStr}-${seq}`;
  }

  newOrderNumber(date = new Date()): string {
    const dateStr = date.toISOString().substring(0, 10).replace(/-/g, "");
    const seq = String(this.orderSeq++).padStart(4, "0");
    return `ORD-${dateStr}-${seq}`;
  }

  newAuditId(): string {
    const ts = Date.now().toString(36).toUpperCase();
    const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `AUD_${ts}_${rand}`;
  }
}

export const defaultIdGenerator: IIdGenerator = new IdGenerator();
