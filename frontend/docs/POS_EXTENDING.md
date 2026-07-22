# Extending POS Terminal Modules

This document details how to extend the checkout terminal strategies and plugins.

---

## 💵 1. Adding a New Payment Strategy

1. Create a class implementing the `IPaymentStrategy` interface:
   ```typescript
   export class GiftCardPaymentStrategy implements IPaymentStrategy {
     public async process(payment: PaymentRequest): Promise<PaymentStrategyResult> {
       return { success: true, reference: "GIFT_REDEEMED" };
     }
   }
   ```
2. Register the strategy class within `paymentStrategyRegistry` inside `lib/pos/engine/payments.ts`:
   ```typescript
   this.register("gift_card", new GiftCardPaymentStrategy());
   ```

---

## 🖨️ 2. Adding a New Receipt Format Formatter

1. Create a class implementing the `ReceiptLayoutFormatter` interface:
   ```typescript
   export class MiniReceiptFormatter implements ReceiptLayoutFormatter {
     public format(data: ReceiptData): string {
       return `=== mini ===\nTotal: ${data.total}`;
     }
   }
   ```
2. Register the formatter within `receiptLayoutRegistry` inside `lib/pos/engine/receipt.ts`:
   ```typescript
   this.register("mini", new MiniReceiptFormatter());
   ```
