# Finance Posting Sequence Diagram

The sequence trace of a finance transaction posting run is resolved as follows:

```
POS/Sales     FinanceEngine        FinanceRepository     JournalManager     LedgerManager
    │               │                      │                   │                  │
    │──Post(lines)─►│                      │                   │                  │
    │               │──getActivePeriod()──►│                   │                  │
    │               │◄─Period Open─────────│                   │                  │
    │               │                      │                   │                  │
    │               │──validateBalanced()──┐                   │                  │
    │               │                      │                   │                  │
    │               │◄─────────────────────┘                   │                  │
    │               │                                          │                  │
    │               │──draftJournal(lines)────────────────────►│                  │
    │               │◄─Draft Entry─────────────────────────────│                  │
    │               │                                          │                  │
    │               │──postToLedger(journal)─────────────────────────────────────►│
    │               │◄─Ledger Entries / Balances──────────────────────────────────│
    │               │                      │                   │                  │
    │               │──saveJournal(entry)─►│                   │                  │
    │               │──saveLedgerEntries()►│                   │                  │
    │               │◄─Persisted Status────│                   │                  │
```
