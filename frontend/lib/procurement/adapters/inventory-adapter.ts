// ─────────────────────────────────────────────────────────────
// Procurement → Inventory Adapter
// Stock adjustments exclusively through this adapter
// ─────────────────────────────────────────────────────────────

import { GoodsReceiptNote } from "../types";

export interface InventoryStockUpdate {
  productId: string;
  quantityToAdd: number;
  warehouseId?: string;
  sourceGrnId: string;
  sourceGrnNumber: string;
  reason: string;
}

export interface InventoryDamagedRecord {
  productId: string;
  damagedQuantity: number;
  warehouseId?: string;
  sourceGrnId: string;
  reason?: string;
}

export interface InventoryUpdateResult {
  success: boolean;
  updatedProducts: { productId: string; previousStock: number; newStock: number }[];
  damagedRecords: InventoryDamagedRecord[];
  errors: string[];
}

/**
 * Maps a completed GRN into inventory stock increment operations.
 *
 * Rules:
 * - Only accepted quantities increase inventory.
 * - Rejected quantities never affect stock.
 * - Damaged quantities are recorded separately for future handling.
 * - Partial GRNs only increment actually received quantities.
 */
export function mapGRNToInventoryUpdates(grn: GoodsReceiptNote): {
  stockUpdates: InventoryStockUpdate[];
  damagedRecords: InventoryDamagedRecord[];
} {
  const stockUpdates: InventoryStockUpdate[] = [];
  const damagedRecords: InventoryDamagedRecord[] = [];

  grn.receivedItems.forEach((item) => {
    // Only accepted quantities increase stock
    if (item.acceptedQuantity > 0) {
      stockUpdates.push({
        productId: item.productId,
        quantityToAdd: item.acceptedQuantity,
        warehouseId: grn.warehouseId,
        sourceGrnId: grn.id,
        sourceGrnNumber: grn.grnNumber,
        reason: `Goods received via GRN ${grn.grnNumber} for PO ${grn.poNumber}`,
      });
    }

    // Track damaged quantities separately
    if (item.damagedQuantity > 0) {
      damagedRecords.push({
        productId: item.productId,
        damagedQuantity: item.damagedQuantity,
        warehouseId: grn.warehouseId,
        sourceGrnId: grn.id,
        reason: item.reason || `Damaged during receipt — GRN ${grn.grnNumber}`,
      });
    }
  });

  return { stockUpdates, damagedRecords };
}

/**
 * Applies inventory updates using the backend product API.
 * This is the ONLY function that should modify inventory from procurement.
 *
 * In the current client-side architecture, this calls the updateProduct API
 * to increment stock_quantity. In a future backend migration, this would
 * call a dedicated inventory service endpoint.
 */
export async function applyInventoryUpdates(
  stockUpdates: InventoryStockUpdate[],
  fetchProductFn: (productId: string) => Promise<{ stock_quantity: number } | null>,
  updateProductFn: (productId: string, data: { stock_quantity: number }) => Promise<unknown>
): Promise<InventoryUpdateResult> {
  const updatedProducts: { productId: string; previousStock: number; newStock: number }[] = [];
  const errors: string[] = [];

  for (const update of stockUpdates) {
    try {
      const product = await fetchProductFn(update.productId);
      if (!product) {
        errors.push(`Product ${update.productId} not found in inventory.`);
        continue;
      }

      const previousStock = product.stock_quantity || 0;
      const newStock = previousStock + update.quantityToAdd;

      await updateProductFn(update.productId, { stock_quantity: newStock });

      updatedProducts.push({
        productId: update.productId,
        previousStock,
        newStock,
      });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      errors.push(`Failed to update inventory for ${update.productId}: ${message}`);
    }
  }

  return {
    success: errors.length === 0,
    updatedProducts,
    damagedRecords: [],
    errors,
  };
}
