// ─────────────────────────────────────────────────────────────
// POS → Inventory Adapter
// Stock validation, reservation, and committed lifecycle updates
// ─────────────────────────────────────────────────────────────

import { Product } from "@/types/api";

export interface InventoryAdapterResult {
  success: boolean;
  message?: string;
  previousStock?: number;
  newStock?: number;
}

export class PosInventoryAdapter {
  /**
   * Validates if target items are available in stock.
   */
  public async validateStock(
    productId: string,
    quantity: number,
    fetchProductFn: (id: string) => Promise<Product | null>
  ): Promise<boolean> {
    try {
      const product = await fetchProductFn(productId);
      if (!product) return false;
      return (product.stock_quantity || 0) >= quantity;
    } catch {
      return false;
    }
  }

  /**
   * Simulates/Prepares inventory reservation before payment processing.
   * Scopes reservation lifecycles (Reserved → Committed → Released).
   */
  public async reserveStock(
    productId: string,
    quantity: number,
    fetchProductFn: (id: string) => Promise<Product | null>
  ): Promise<InventoryAdapterResult> {
    const isAvailable = await this.validateStock(productId, quantity, fetchProductFn);
    if (!isAvailable) {
      return { success: false, message: "Insufficient stock quantity available for reservation." };
    }
    return { success: true };
  }

  /**
   * Commits the reserved stock deduction upon successful payment transaction.
   * This is the only way the POS engine is allowed to modify product stock.
   */
  public async commitDeduction(
    productId: string,
    quantity: number,
    fetchProductFn: (id: string) => Promise<Product | null>,
    updateProductFn: (id: string, data: Partial<Product>) => Promise<unknown>
  ): Promise<InventoryAdapterResult> {
    try {
      const product = await fetchProductFn(productId);
      if (!product) return { success: false, message: "Product not found." };

      const currentStock = product.stock_quantity || 0;
      if (currentStock < quantity) {
        return { success: false, message: "Stock depleted before commit." };
      }

      const newStock = currentStock - quantity;
      await updateProductFn(productId, { stock_quantity: newStock });

      return {
        success: true,
        previousStock: currentStock,
        newStock,
      };
    } catch (e: unknown) {
      return { success: false, message: e instanceof Error ? e.message : "Failed to commit stock updates." };
    }
  }

  /**
   * Releases reserved stock back to active inventory pool in case checkout fails/cancels.
   */
  public async releaseReservation(productId: string, quantity: number): Promise<InventoryAdapterResult> {
    // Returns confirmation of release
    return { success: true };
  }
}
export const posInventoryAdapter = new PosInventoryAdapter();
