// ─────────────────────────────────────────────────────────────
// StoreReady Milestone 13 — Finance Repository (Adopted)
// ─────────────────────────────────────────────────────────────

import { IFinanceRepository, Account, JournalEntry, LedgerEntry, FinancialPeriod } from "./types";
import { readFromStorage, writeToStorage, newId, nowISO } from "@/lib/browser-storage";
import { FinanceEngineConfig } from "./engine/config";

const KEYS = {
  accounts: "storeready_finance_accounts_v1",
  journals: "storeready_finance_journals_v1",
  ledger: "storeready_finance_ledger_v1",
  periods: "storeready_finance_periods_v1",
};

export class LocalFinanceRepository implements IFinanceRepository {
  private listeners: (() => void)[] = [];

  constructor() {
    this.seedDefaultAccounts("default");
  }

  public subscribe(callback: () => void): () => void {
    this.listeners.push(callback);
    return () => this.unsubscribe(callback);
  }

  private unsubscribe(callback: () => void): void {
    this.listeners = this.listeners.filter((l) => l !== callback);
  }

  private notify(): void {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (e) {
        console.error("Finance Repository subscriber notification failed", e);
      }
    });
  }

  private seedDefaultAccounts(tenantId: string) {
    if (typeof window === "undefined") return;
    const store = readFromStorage<Record<string, Account>>(KEYS.accounts, {});
    const now = nowISO();

    FinanceEngineConfig.accounts.forEach((cfg) => {
      if (!store[cfg.id]) {
        store[cfg.id] = {
          id: cfg.id,
          tenantId,
          accountCode: cfg.code,
          accountName: cfg.name,
          category: cfg.category,
          balance: 0,
          createdAt: now,
          updatedAt: now,
        };
      }
    });
    writeToStorage(KEYS.accounts, store);
  }

  // ───── Accounts ─────

  public async getAccounts(tenantId: string): Promise<Account[]> {
    const store = readFromStorage<Record<string, Account>>(KEYS.accounts, {});
    return Object.values(store).filter((a) => a.tenantId === tenantId);
  }

  public async saveAccount(tenantId: string, account: Account): Promise<Account> {
    const store = readFromStorage<Record<string, Account>>(KEYS.accounts, {});
    store[account.id] = account;
    writeToStorage(KEYS.accounts, store);
    this.notify();
    return account;
  }

  // ───── Journals ─────

  public async getJournal(tenantId: string, journalId: string): Promise<JournalEntry | null> {
    const all = readFromStorage<JournalEntry[]>(KEYS.journals, []);
    return all.find((j) => j.id === journalId && j.tenantId === tenantId) || null;
  }

  public async saveJournal(tenantId: string, entry: JournalEntry): Promise<JournalEntry> {
    const all = readFromStorage<JournalEntry[]>(KEYS.journals, []);
    const updated = { ...entry, status: "posted" as const, updatedAt: nowISO() };
    const idx = all.findIndex((j) => j.id === entry.id);
    if (idx >= 0) {
      all[idx] = updated;
    } else {
      all.push(updated);
    }
    writeToStorage(KEYS.journals, all);
    this.notify();
    return updated;
  }

  public async getAllJournals(tenantId: string): Promise<JournalEntry[]> {
    const all = readFromStorage<JournalEntry[]>(KEYS.journals, []);
    return all.filter((j) => j.tenantId === tenantId);
  }

  // ───── Ledgers ─────

  public async getLedgerEntries(tenantId: string, accountId: string): Promise<LedgerEntry[]> {
    const all = readFromStorage<LedgerEntry[]>(KEYS.ledger, []);
    return all.filter((e) => e.accountId === accountId && e.tenantId === tenantId);
  }

  public async saveLedgerEntry(tenantId: string, entry: LedgerEntry): Promise<LedgerEntry> {
    const all = readFromStorage<LedgerEntry[]>(KEYS.ledger, []);
    all.push(entry);
    writeToStorage(KEYS.ledger, all);
    this.notify();
    return entry;
  }

  // ───── Financial Periods ─────

  public async getActivePeriod(tenantId: string): Promise<FinancialPeriod | null> {
    const all = readFromStorage<FinancialPeriod[]>(KEYS.periods, []);
    return all.find((p) => p.tenantId === tenantId && p.status === "open") || null;
  }

  public async savePeriod(tenantId: string, period: FinancialPeriod): Promise<FinancialPeriod> {
    const all = readFromStorage<FinancialPeriod[]>(KEYS.periods, []);
    const idx = all.findIndex((p) => p.id === period.id);
    if (idx >= 0) {
      all[idx] = period;
    } else {
      all.push(period);
    }
    writeToStorage(KEYS.periods, all);
    this.notify();
    return period;
  }

  public getBenchmarkSuite(): unknown { return null; }
}

export const financeRepository = new LocalFinanceRepository();
