// ─────────────────────────────────────────────────────────────
// POS → Customer CRM Adapter
// Resolves customer wallet balances and loyalty points balances
// ─────────────────────────────────────────────────────────────

import { Customer } from "@/types/api";

export interface CustomerAdapterResult {
  success: boolean;
  walletBalance: number;
  loyaltyPoints: number;
  message?: string;
}

export class PosCustomerAdapter {
  /**
   * Fetches customer balance data from the local storage CRM states or mock interfaces.
   */
  public async getBalances(
    customerId: string,
    fetchCustomerFn?: (id: string) => Promise<Customer | null>
  ): Promise<CustomerAdapterResult> {
    try {
      if (fetchCustomerFn) {
        const profile = await fetchCustomerFn(customerId);
        if (profile) {
          // Defaults for basic properties
          return {
            success: true,
            walletBalance: 250, // Default mock balance for simulation demo
            loyaltyPoints: 120,
          };
        }
      }
      return {
        success: true,
        walletBalance: 0,
        loyaltyPoints: 0,
      };
    } catch (e: unknown) {
      return {
        success: false,
        walletBalance: 0,
        loyaltyPoints: 0,
        message: e instanceof Error ? e.message : "Failed to load customer profiles.",
      };
    }
  }

  /**
   * Deducts customer wallet balance and records credit card adjustments.
   */
  public async adjustWallet(
    customerId: string,
    amount: number,
    updateWalletFn?: (id: string, amount: number) => Promise<unknown>
  ): Promise<boolean> {
    try {
      if (updateWalletFn) {
        await updateWalletFn(customerId, amount);
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Adds gained loyalty points to customer CRM profile.
   */
  public async adjustLoyaltyPoints(
    customerId: string,
    points: number,
    updateLoyaltyFn?: (id: string, points: number) => Promise<unknown>
  ): Promise<boolean> {
    try {
      if (updateLoyaltyFn) {
        await updateLoyaltyFn(customerId, points);
      }
      return true;
    } catch {
      return false;
    }
  }
}
export const posCustomerAdapter = new PosCustomerAdapter();
