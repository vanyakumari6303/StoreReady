# POS Checkout Sequence Diagram

The sequence trace of a checkout transaction is resolved as follows:

```
Cashier       PosPage             PosEngine         PromotionEngine   InventoryAdapter
  │              │                    │                    │                 │
  │──Checkout(ctx)───────────────────►│                    │                 │
  │              │                    │──CalculateCart──┐  │                 │
  │              │                    │                 │  │                 │
  │              │                    │◄────────────────┘  │                 │
  │              │                    │──calculateFinalInvoice──────────────►│
  │              │                    │◄─────────────────────────────────────│
  │              │                    │──calculateTax──┐   │                 │
  │              │                    │                │   │                 │
  │              │                    │◄───────────────┘   │                 │
  │              │                    │──processPaymentStrategy─────────────►│
  │              │                    │◄─────────────────────────────────────│
  │              │                    │──commitDeduction─────────────────────│──► [Commit Stock]
  │              │                    │◄─────────────────────────────────────│
  │              │                    │──saveReceipt───┐   │                 │
  │              │                    │                │   │                 │
  │              │                    │◄───────────────┘   │                 │
  │              │◄──PosCheckoutResult│                    │                 │
```
