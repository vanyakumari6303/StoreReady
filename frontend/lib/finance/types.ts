// ─────────────────────────────────────────────────────────────
// StoreReady Milestone 13 — Finance & Accounting
// Core Types and Interface Definitions
// ─────────────────────────────────────────────────────────────

export type AccountCategory = "asset" | "liability" | "equity" | "revenue" | "expense";
export type JournalStatus = "draft" | "posted" | "reversed";
export type PeriodStatus = "open" | "closed" | "locked";

export interface Account {
  id: string;
  tenantId: string;
  accountCode: string; // e.g., "1000" for Cash, "2000" for AP
  accountName: string;
  category: AccountCategory;
  parentAccount?: string;
  balance: number;
  createdAt: string;
  updatedAt: string;
}

export interface JournalLine {
  accountId: string;
  amount: number; // positive for debit, negative for credit
}

export interface JournalEntry {
  id: string;
  tenantId: string;
  status: JournalStatus;
  narration: string;
  sourceModule: "sales" | "procurement" | "inventory" | "pos" | "crm" | "promotions";
  referenceId: string;
  lines: JournalLine[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface LedgerEntry {
  id: string;
  tenantId: string;
  accountId: string;
  journalId: string;
  debit: number;
  credit: number;
  balanceAfter: number;
  createdAt: string;
}

export interface FinancialPeriod {
  id: string;
  tenantId: string;
  periodCode: string; // e.g. "2026-Q2"
  startDate: string;
  endDate: string;
  status: PeriodStatus;
}

// ───── Reporting models ─────

export interface TrialBalanceItem {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
}

export interface TrialBalance {
  items: TrialBalanceItem[];
  totalDebit: number;
  totalCredit: number;
}

export interface ProfitAndLossReport {
  revenue: number;
  cogs: number;
  grossProfit: number;
  expenses: number;
  netProfit: number;
}

export interface BalanceSheet {
  assets: number;
  liabilities: number;
  equity: number;
}

export interface CashFlowStatement {
  operating: number;
  investing: number;
  financing: number;
  netChange: number;
}

// ───── Future Types Envelopes (Types Only) ─────

export interface Budget {
  id: string;
  accountId: string;
  amountLimit: number;
  periodCode: string;
}

export interface Forecast {
  id: string;
  predictedRevenue: number;
  periodCode: string;
}

export interface CostCenter {
  id: string;
  code: string;
  name: string;
}

export interface Department {
  id: string;
  name: string;
}

export interface ProjectAccounting {
  id: string;
  projectId: string;
  revenue: number;
}

export interface FixedAsset {
  id: string;
  name: string;
  costValue: number;
}

export interface Depreciation {
  id: string;
  assetId: string;
  rate: number;
}

export interface Loan {
  id: string;
  principal: number;
  interestRate: number;
}

export interface Payroll {
  id: string;
  employeeId: string;
  salary: number;
}

export interface TaxReturn {
  id: string;
  taxableIncome: number;
}

export interface BankStatement {
  id: string;
  bankName: string;
  closingBalance: number;
}

export interface BankReconciliation {
  id: string;
  statementId: string;
  unreconciledDifference: number;
}

export interface ForeignCurrency {
  code: string;
  symbol: string;
}

export interface ExchangeRate {
  fromCurrency: string;
  toCurrency: string;
  rate: number;
}

export interface RecurringJournal {
  id: string;
  recurringInterval: string;
}

// ───── Strategy & Plugin Interfaces ─────

export interface IFinancePlugin {
  name: string;
  calculate(accounts: Account[]): number;
}

// ───── Event Catalog types ─────

export type FinanceEventType =
  | "JOURNAL_CREATED"
  | "JOURNAL_POSTED"
  | "JOURNAL_REVERSED"
  | "LEDGER_UPDATED"
  | "ACCOUNT_BALANCE_UPDATED"
  | "REPORT_GENERATED"
  | "PERIOD_CLOSED"
  | "RECONCILIATION_COMPLETED"
  | "FINANCE_ERROR";

export interface FinanceEvent {
  type: FinanceEventType;
  timestamp: string;
  tenantId: string;
  payload: Record<string, unknown>;
}

// ───── Repository & Engine Interfaces ─────

export interface FinanceExecutionTrace {
  step: string;
  before: unknown;
  after: unknown;
  description: string;
}

export interface FinancePostingResult {
  success: boolean;
  journalEntry?: JournalEntry;
  trace: FinanceExecutionTrace[];
  errors: string[];
  metadata: {
    processingTimeMs: number;
    repositoryReads: number;
    repositoryWrites: number;
    rulesEvaluated: number;
    strategiesExecuted: number;
    eventsPublished: number;
  };
}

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
  subscribe(callback: () => void): () => void;
}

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
