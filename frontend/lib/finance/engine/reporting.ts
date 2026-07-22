// ─────────────────────────────────────────────────────────────
// Financial Statement Report Generators
// Calculates Trial Balance, Balance Sheet, and P&L balances
// ─────────────────────────────────────────────────────────────

import { Account, TrialBalance, ProfitAndLossReport, BalanceSheet, CashFlowStatement } from "../types";

export class ReportGenerator {
  /**
   * Generates a Trial Balance of active GL balances.
   */
  public generateTrialBalance(accounts: Account[]): TrialBalance {
    let totalDebit = 0;
    let totalCredit = 0;

    const items = accounts.map((a) => {
      const isDebit = ["asset", "expense"].includes(a.category);
      const val = a.balance;
      const debit = isDebit ? (val > 0 ? val : 0) : (val < 0 ? -val : 0);
      const credit = !isDebit ? (val > 0 ? val : 0) : (val < 0 ? -val : 0);

      totalDebit += debit;
      totalCredit += credit;

      return {
        accountCode: a.accountCode,
        accountName: a.accountName,
        debit,
        credit,
      };
    });

    return {
      items,
      totalDebit,
      totalCredit,
    };
  }

  /**
   * Generates a Profit & Loss statement based on Revenues and Expenses.
   */
  public generateProfitAndLoss(accounts: Account[]): ProfitAndLossReport {
    // Revenues are recorded as negative values in standard credit GL entries
    const revenueAccs = accounts.filter((a) => a.category === "revenue");
    const expenseAccs = accounts.filter((a) => a.category === "expense");

    const revenue = revenueAccs.reduce((sum, a) => sum + -a.balance, 0);
    const expenses = expenseAccs.reduce((sum, a) => sum + a.balance, 0);

    const cogs = accounts.find((a) => a.accountCode === "5000")?.balance || 0;
    const grossProfit = revenue - cogs;
    const netProfit = grossProfit - (expenses - cogs);

    return {
      revenue,
      cogs,
      grossProfit,
      expenses,
      netProfit,
    };
  }

  /**
   * Generates a Balance Sheet statement (Assets = Liabilities + Equity).
   */
  public generateBalanceSheet(accounts: Account[]): BalanceSheet {
    const assets = accounts.filter((a) => a.category === "asset").reduce((sum, a) => sum + a.balance, 0);
    const liabilities = accounts.filter((a) => a.category === "liability").reduce((sum, a) => sum + -a.balance, 0);
    const equity = accounts.filter((a) => a.category === "equity").reduce((sum, a) => sum + -a.balance, 0);

    return {
      assets,
      liabilities,
      equity,
    };
  }

  /**
   * Generates Cash Flow statements.
   */
  public generateCashFlow(accounts: Account[]): CashFlowStatement {
    const cash = accounts.find((a) => a.accountCode === "1000")?.balance || 0;
    return {
      operating: cash,
      investing: 0,
      financing: 0,
      netChange: cash,
    };
  }
}
export const reportGenerator = new ReportGenerator();
