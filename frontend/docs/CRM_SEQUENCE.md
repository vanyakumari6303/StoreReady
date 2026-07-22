# CRM Checkout Sequence Diagram

The sequence trace of a customer activity processing run is resolved as follows:

```
POS Terminal     CrmEngine            CrmRepository         LoyaltyStrategy       WalletStrategy
     │               │                      │                       │                   │
     │──Process(ctx)►│                      │                       │                   │
     │               │──getProfile(cust)───►│                       │                   │
     │               │◄─LoyaltyProfile──────│                       │                   │
     │               │                      │                       │                   │
     │               │──calculatePoints(val)───────────────────────►│                   │
     │               │◄─Earned Points───────────────────────────────│                   │
     │               │                      │                       │                   │
     │               │──applyTransaction(val)──────────────────────────────────────────►│
     │               │◄─Updated Balance─────────────────────────────────────────────────│
     │               │                      │                       │                   │
     │               │──saveProfile(prof)──►│                       │                   │
     │               │◄─Saved Profile───────│                       │                   │
     │               │                      │                       │                   │
     │               │──logEvent(details)──►│                       │                   │
```
