# Finance & General Ledger API

The following API signatures are supported by the `FinanceEngine` module.

---

## 🏛️ Interfaces

### 1. `IFinanceEngine`
```typescript
export interface IFinanceEngine {
  postTransaction(
    tenantId: string,
    narration: string,
    sourceModule: JournalEntry["sourceModule"],
    referenceId: string,
    lines: JournalLine[]
  ): Promise<FinancePostingResult>;

  simulatePosting(
    tenantId: string,
    narration: string,
    sourceModule: JournalEntry["sourceModule"],
    referenceId: string,
    lines: JournalLine[]
  ): Promise<FinancePostingResult>;

  generateTrialBalance(tenantId: string): Promise<TrialBalance>;
  generateProfitAndLoss(tenantId: string): Promise<ProfitAndLossReport>;
  generateBalanceSheet(tenantId: string): Promise<BalanceSheet>;
  generateCashFlow(tenantId: string): Promise<CashFlowStatement>;
}
```

### 2. `IFinanceRepository`
```typescript
export interface IFinanceRepository {
  getAccounts(tenantId: string): Promise<Account[]>;
  saveAccount(tenantId: string, account: Account): Promise<Account>;
  getJournal(tenantId: string, journalId: string): Promise<JournalEntry | null>;
  saveJournal(tenantId: string, entry: JournalEntry): Promise<JournalEntry>;
  getLedgerEntries(tenantId: string, accountId: string): Promise<LedgerEntry[]>;
  saveLedgerEntry(tenantId: string, entry: LedgerEntry): Promise<LedgerEntry>;
  getActivePeriod(tenantId: string): Promise<FinancialPeriod | null>;
  savePeriod(tenantId: string, period: FinancialPeriod): Promise<FinancialPeriod>;
  getAllJournals(tenantId: string): Promise<JournalEntry[]>;
}
```
