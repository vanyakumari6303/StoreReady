# POS Checkout Terminal API

The following API signatures are supported by the `PosEngine` module.

---

## 🏛️ Interfaces

### 1. `IPosEngine`
```typescript
export interface IPosEngine {
  checkout(context: PosTransactionContext): Promise<PosCheckoutResult>;
  simulateCheckout(context: PosTransactionContext): Promise<PosCheckoutResult>;
  calculateAnalytics(tenantId: string): Promise<any>;
}
```

### 2. `IPosRepository`
```typescript
export interface IPosRepository {
  getActiveSession(tenantId: string, cashierId: string): Promise<PosSession | null>;
  saveSession(tenantId: string, session: PosSession): Promise<PosSession>;
  getSessionSummary(tenantId: string, sessionId: string): Promise<PosSessionSummary | null>;
  saveReceipt(tenantId: string, receipt: ReceiptData): Promise<ReceiptData>;
  getAllReceipts(tenantId: string): Promise<ReceiptData[]>;
  enqueue(tenantId: string, context: PosTransactionContext): Promise<PendingTransaction>;
  resumeOfflineQueue(tenantId: string): Promise<PendingTransaction[]>;
}
```
