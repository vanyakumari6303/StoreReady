// ─────────────────────────────────────────────────────────────
// Finance Ledger Operations
// Manages sub-ledger accounts balance postings
// ─────────────────────────────────────────────────────────────

import { LedgerEntry, JournalEntry, Account } from "../types";
import { generateId } from "./helpers";

export class LedgerManager {
  /**
   * Generates ledger entries from a posted journal entry.
   */
  public postToLedger(
    journal: JournalEntry,
    accountsMap: Record<string, Account>
  ): { ledgerEntries: LedgerEntry[]; updatedAccounts: Account[] } {
    const ledgerEntries: LedgerEntry[] = [];
    const updatedAccounts: Account[] = [];
    const now = new Date().toISOString();

    journal.lines.forEach((line) => {
      const account = accountsMap[line.accountId];
      if (!account) return;

      const beforeBalance = account.balance;
      // Adjust balance (Debits add to Assets/Expenses, credits subtract; vice-versa for Liabilities/Equities/Revenues)
      const isDebit = line.amount > 0;
      const change = line.amount;
      const newBalance = beforeBalance + change;

      account.balance = newBalance;
      account.updatedAt = now;

      ledgerEntries.push({
        id: generateId("ledg"),
        tenantId: journal.tenantId,
        accountId: line.accountId,
        journalId: journal.id,
        debit: isDebit ? change : 0,
        credit: !isDebit ? -change : 0,
        balanceAfter: newBalance,
        createdAt: now,
      });

      updatedAccounts.push(account);
    });

    return {
      ledgerEntries,
      updatedAccounts,
    };
  }
}
export const ledgerManager = new LedgerManager();
