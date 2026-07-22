import { api } from "./client";
import { SalesOrder } from "@/types/api";

// Local Storage Helper Utilities
function getLocalDuplicated(): SalesOrder[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("storeready_duplicated_orders") || "[]");
  } catch {
    return [];
  }
}

function saveLocalDuplicated(orders: SalesOrder[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem("storeready_duplicated_orders", JSON.stringify(orders));
}

function getLocalModified(): Record<string, Partial<SalesOrder>> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem("storeready_modified_orders") || "{}");
  } catch {
    return {};
  }
}

function saveLocalModified(modified: Record<string, Partial<SalesOrder>>) {
  if (typeof window === "undefined") return;
  localStorage.setItem("storeready_modified_orders", JSON.stringify(modified));
}

function getLocalDeleted(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("storeready_deleted_orders") || "[]");
  } catch {
    return [];
  }
}

function saveLocalDeleted(ids: string[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem("storeready_deleted_orders", JSON.stringify(ids));
}

// ─── API Client Methods ──────────────────────────────────────────────────────

export async function fetchSalesOrders(): Promise<SalesOrder[]> {
  // Call raw orders list from backend
  const res = await api.get<SalesOrder[]>("/orders/");
  const backendOrders = res.data;

  // Load local storage layers
  const deletedIds = new Set(getLocalDeleted());
  const modifiedMap = getLocalModified();
  const duplicatedList = getLocalDuplicated();

  // 1. Filter out deleted orders from backend list
  let processed = backendOrders.filter((o) => !deletedIds.has(o.id));

  // 2. Override modified orders in-place
  processed = processed.map((o) => {
    if (modifiedMap[o.id]) {
      return { ...o, ...modifiedMap[o.id] } as SalesOrder;
    }
    return o;
  });

  // 3. Append duplicated/created orders
  processed = [...processed, ...duplicatedList];

  // Sort orders descending by created_at
  return processed.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

// Alias for fetchSalesOrders
export async function fetchOrders(): Promise<SalesOrder[]> {
  return fetchSalesOrders();
}

export async function getOrderById(id: string): Promise<SalesOrder> {
  const deletedIds = new Set(getLocalDeleted());
  if (deletedIds.has(id)) {
    throw new Error("Order not found (deleted locally)");
  }

  // Check if it's a locally duplicated order
  const duplicatedList = getLocalDuplicated();
  const dupMatch = duplicatedList.find((o) => o.id === id);
  if (dupMatch) {
    const modifiedMap = getLocalModified();
    return { ...dupMatch, ...(modifiedMap[id] || {}) } as SalesOrder;
  }

  // Otherwise fetch from backend and apply local modifications if any
  const res = await api.get<SalesOrder>(`/orders/${id}`);
  const modifiedMap = getLocalModified();
  if (modifiedMap[id]) {
    return { ...res.data, ...modifiedMap[id] } as SalesOrder;
  }
  return res.data;
}

// Alias for getOrderById
export async function fetchOrder(id: string): Promise<SalesOrder> {
  return getOrderById(id);
}

export async function updateOrderStatus(id: string, status: string): Promise<SalesOrder> {
  // Check if it's a local order first
  const duplicatedList = getLocalDuplicated();
  const isLocal = duplicatedList.some((o) => o.id === id);

  const nowStr = new Date().toISOString();
  const patchPayload: Partial<SalesOrder> = {
    status,
    updated_at: nowStr,
  };

  if (status === "processing") patchPayload.processing_at = nowStr;
  else if (status === "packed") patchPayload.packed_at = nowStr;
  else if (status === "shipped") patchPayload.shipped_at = nowStr;
  else if (status === "delivered") {
    patchPayload.delivered_at = nowStr;
    patchPayload.completed_at = nowStr;
  }

  if (isLocal) {
    const updatedLocal = duplicatedList.map((o) => {
      if (o.id === id) {
        return { ...o, ...patchPayload } as SalesOrder;
      }
      return o;
    });
    saveLocalDuplicated(updatedLocal);
    return getOrderById(id);
  }

  // Otherwise patch backend
  const res = await api.patch<SalesOrder>(`/orders/${id}/status`, { status });
  
  // Update local modified map to keep track
  const modifiedMap = getLocalModified();
  modifiedMap[id] = { ...(modifiedMap[id] || {}), ...patchPayload };
  saveLocalModified(modifiedMap);

  return { ...res.data, ...patchPayload } as SalesOrder;
}

export async function cancelOrder(id: string): Promise<SalesOrder> {
  // Check if it's a local order first
  const duplicatedList = getLocalDuplicated();
  const isLocal = duplicatedList.some((o) => o.id === id);

  if (isLocal) {
    return updateOrderStatus(id, "cancelled");
  }

  // Otherwise trigger backend cancel endpoint
  const res = await api.post<SalesOrder>(`/sales-orders/${id}/cancel`);
  
  const modifiedMap = getLocalModified();
  modifiedMap[id] = { ...(modifiedMap[id] || {}), status: "cancelled", updated_at: new Date().toISOString() };
  saveLocalModified(modifiedMap);

  return res.data;
}

export async function updateOrder(id: string, data: Partial<SalesOrder>): Promise<SalesOrder> {
  const duplicatedList = getLocalDuplicated();
  const isLocal = duplicatedList.some((o) => o.id === id);

  if (isLocal) {
    const updatedLocal = duplicatedList.map((o) => {
      if (o.id === id) {
        return { ...o, ...data } as SalesOrder;
      }
      return o;
    });
    saveLocalDuplicated(updatedLocal);
    return getOrderById(id);
  }

  // For backend orders, save edit fields to local storage modifications map
  const modifiedMap = getLocalModified();
  modifiedMap[id] = { ...(modifiedMap[id] || {}), ...data, updated_at: new Date().toISOString() };
  saveLocalModified(modifiedMap);

  return getOrderById(id);
}

export async function deleteOrder(id: string): Promise<void> {
  const duplicatedList = getLocalDuplicated();
  const isLocal = duplicatedList.some((o) => o.id === id);

  if (isLocal) {
    const updatedLocal = duplicatedList.filter((o) => o.id !== id);
    saveLocalDuplicated(updatedLocal);
    return;
  }

  // Append backend ID to deleted list
  const deletedIds = getLocalDeleted();
  if (!deletedIds.includes(id)) {
    deletedIds.push(id);
    saveLocalDeleted(deletedIds);
  }
}

// ─── Legacy Cart helpers ────────────────────────────────────────────────────
export async function clearCart(): Promise<void> {
  await api.delete("/cart");
}

export async function addItemToCart(data: {
  product_id: string;
  quantity: number;
}): Promise<void> {
  await api.post("/cart/items", data);
}

export async function checkoutCart(data: {
  customer_id: string | null;
  tax_amount: number;
  discount_amount: number;
  payment_provider: string;
}): Promise<{ sales_order: SalesOrder; payment?: any; razorpay_order_id?: string; razorpay_key?: string }> {
  const res = await api.post<{ sales_order: SalesOrder; payment?: any; razorpay_order_id?: string; razorpay_key?: string }>("/cart/checkout", data);
  return res.data;
}
