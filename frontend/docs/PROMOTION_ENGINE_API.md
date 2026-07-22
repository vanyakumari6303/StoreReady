# StoreReady Promotions API Catalog

This document details parameters structures and interfaces for the Promotions Engine class.

---

## ⚙️ 1. Input Context Structure

```typescript
export interface PromotionCustomer {
  id: string;
  tenantId: string;
  loyaltyTier?: string;
  walletBalance?: number;
  segment?: string;
  birthday?: string;
}

export interface PromotionCartItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  categoryId?: string;
  brandId?: string;
  supplierId?: string;
}

export interface PromotionExecutionContext {
  customer: PromotionCustomer;
  cart: PromotionCartItem[];
  coupon?: string;
  useWallet: boolean;
  tenantId: string;
  date: string;
  isSimulation: boolean;
  orderId?: string;
  sessionId?: string;
}
```

---

## 🧾 2. Execution Traces Output

```typescript
export interface CalculationStep {
  step: string;
  before: number;
  change: number;
  after: number;
  description: string;
}

export interface PromotionExecutionResult {
  success: boolean;
  subtotal: number;
  discount: number;
  cashback: number;
  walletDeduction: number;
  tax: number;
  finalTotal: number;
  rewardPoints: number;
  appliedPromotions: { id: string; name: string; discountAmount: number }[];
  skippedPromotions: { id: string; name: string; reasonCode: string; message: string }[];
  executionTrace: CalculationStep[];
  metadata: {
    processingTimeMs: number;
    evaluatedPromotionCount: number;
    appliedPromotionCount: number;
    skippedPromotionCount: number;
  };
}
```

---

## 🧪 3. Benchmark Telemetry Interface

```typescript
export interface BenchmarkReport {
  runs: number;
  totalDurationMs: number;
  averageLatencyMs: number;
  evaluatedPromotionCount: number;
  memoryEstimateKb: number;
  repositoryReadCount: number;
}
```
Exposed via `runBenchmark(runsCount)` within `lib/promotions/benchmark.ts`.
