// ─────────────────────────────────────────────────────────────
// Finance Journal Operations
// Coordinates journal entries drafting and reversing logs
// ─────────────────────────────────────────────────────────────

import { JournalEntry, JournalLine } from "../types";
import { generateId } from "./helpers";

export class JournalManager {
  /**
   * Drafts a new double-entry journal transaction.
   */
  public draftJournal(
    tenantId: string,
    narration: string,
    sourceModule: JournalEntry["sourceModule"],
    referenceId: string,
    lines: JournalLine[],
    userId: string
  ): JournalEntry {
    const now = new Date().toISOString();
    return {
      id: generateId("jrn"),
      tenantId,
      status: "draft",
      narration,
      sourceModule,
      referenceId,
      lines,
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    };
  }

  /**
   * Generates reversing journal entry to offset a posted entry.
   */
  public reverseJournal(
    original: JournalEntry,
    userId: string
  ): JournalEntry {
    const now = new Date().toISOString();
    const reversedLines = original.lines.map((l) => ({
      accountId: l.accountId,
      amount: -l.amount, // Invert Debit/Credit signs
    }));

    return {
      id: generateId("jrev"),
      tenantId: original.tenantId,
      status: "reversed",
      narration: `Reversal of journal entry: ${original.id} - ${original.narration}`,
      sourceModule: original.sourceModule,
      referenceId: original.referenceId,
      lines: reversedLines,
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    };
  }
}
export const journalManager = new JournalManager();
