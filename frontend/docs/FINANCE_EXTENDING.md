# Extending Finance & Accounting Modules

This document details how to extend the general ledger accounting ratios.

---

## 📈 1. Adding a New Analytics Ratio Plugin

1. Create a class implementing the `IFinancePlugin` interface:
   ```typescript
   export class DebtToEquityRatioPlugin implements IFinancePlugin {
     public name = "Debt to Equity Ratio";
     public calculate(accounts: Account[]): number {
       const liabilities = accounts
         .filter((a) => a.category === "liability")
         .reduce((sum, a) => sum + Math.abs(a.balance), 0);
       const equity = accounts
         .filter((a) => a.category === "equity")
         .reduce((sum, a) => sum + Math.abs(a.balance), 0) || 1;

       return Number((liabilities / equity).toFixed(2));
     }
   }
   ```
2. Register the plugin class within `analyticsPluginRegistry` inside `lib/finance/engine/analytics.ts`:
   ```typescript
   this.register("debt_to_equity", new DebtToEquityRatioPlugin());
   ```
