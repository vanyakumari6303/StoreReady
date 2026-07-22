# Procurement Workflows

This document describes the validation checks and approval transitions.

---

## 📈 1. Purchase Order (PO) State Transitions

```
[Draft] ──► [Pending Approval] ──► [Approved] ──► [Sent to Supplier]
  │                 │                    │                  │
  ▼                 ▼                    ▼                  ▼
[Cancelled]     [Rejected]           [Cancelled]       [Partially / Fully Received]
                                                            │
                                                            ▼
                                                         [Closed]
```

---

## 🔒 2. Configuration-Driven Approvals

The required approvals are resolved dynamically based on PO total amount:
- **POs ≤ ₹50,000**: Requires `Manager` approval.
- **POs ₹50,000 – ₹500,000**: Requires `Manager` AND `Finance` approval.
- **POs > ₹500,000**: Requires `Manager`, `Finance`, AND `Procurement Head` approval.

The engine coordinates comments and timestamps sequentially to enforce this chain.
