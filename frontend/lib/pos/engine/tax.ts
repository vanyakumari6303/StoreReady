// ─────────────────────────────────────────────────────────────
// POS Tax Provider Abstractions
// Abstract tax checks through a TaxProvider interface
// ─────────────────────────────────────────────────────────────

import { TaxProvider } from "../types";

export class GSTTaxProvider implements TaxProvider {
  /**
   * Calculates the GST tax amount based on subtotal.
   */
  public calculateTax(subtotal: number, rate: number): number {
    if (subtotal <= 0 || rate <= 0) return 0;
    return Math.round(((subtotal * rate) / 100) * 100) / 100;
  }
}

export const defaultTaxProvider = new GSTTaxProvider();
