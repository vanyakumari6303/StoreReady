# Procurement API Reference

This document outlines the parameter models and structures used by the Procurement Engine.

---

## 🏭 1. Suppliers

```typescript
export interface EnterpriseSupplier {
  id: string;
  tenantId: string;
  name: string;
  category?: string;
  contactName: string;
  contactEmail: string;
  phone: string;
  address: SupplierAddress;
  gstNumber: string;
  panNumber: string;
  paymentTerms: "COD" | "NET_15" | "NET_30" | "NET_60" | "NET_90";
  creditLimit: number;
  currency: string;
  bankDetails: BankDetails;
  rating: number;
  isPreferred: boolean;
  leadTimeDays: number;
  status: "active" | "inactive" | "archived";
  tags: string[];
}
```

---

## 📋 2. Purchase Orders (PO)

```typescript
export interface PurchaseOrder {
  id: string;
  tenantId: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  status: "draft" | "pending_approval" | "approved" | "sent" | "partially_received" | "received" | "closed" | "cancelled";
  lineItems: POLineItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  shippingCost: number;
  discountAmount: number;
  rebateAmount: number;
  totalAmount: number;
}
```

---

## 📦 3. Goods Receipt Notes (GRN)

```typescript
export interface GoodsReceiptNote {
  id: string;
  tenantId: string;
  grnNumber: string;
  purchaseOrderId: string;
  poNumber: string;
  status: "draft" | "partial" | "completed" | "failed";
  receivedItems: GRNLineItem[];
  processingId: string;
  processedAt?: string;
  inventoryUpdated: boolean;
}
```
