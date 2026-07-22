// ─────────────────────────────────────────────────────────────
// Finance Analytics Plugin Registry
// Decoupled pluggable calculators for financial ratios
// ─────────────────────────────────────────────────────────────

import { IFinancePlugin, Account } from "../types";

export class WorkingCapitalPlugin implements IFinancePlugin {
  public name = "Working Capital";
  public calculate(accounts: Account[]): number {
    const currentAssets = accounts
      .filter((a) => ["1000", "1200", "1300"].includes(a.accountCode))
      .reduce((sum, a) => sum + a.balance, 0);
    const currentLiabilities = accounts
      .filter((a) => ["2100", "2200"].includes(a.accountCode))
      .reduce((sum, a) => sum + Math.abs(a.balance), 0);

    return currentAssets - currentLiabilities;
  }
}

export class CurrentRatioPlugin implements IFinancePlugin {
  public name = "Current Ratio";
  public calculate(accounts: Account[]): number {
    const currentAssets = accounts
      .filter((a) => ["1000", "1200", "1300"].includes(a.accountCode))
      .reduce((sum, a) => sum + a.balance, 0);
    const currentLiabilities = accounts
      .filter((a) => ["2100", "2200"].includes(a.accountCode))
      .reduce((sum, a) => sum + Math.abs(a.balance), 0) || 1;

    return Number((currentAssets / currentLiabilities).toFixed(2));
  }
}

export class QuickRatioPlugin implements IFinancePlugin {
  public name = "Quick Ratio";
  public calculate(accounts: Account[]): number {
    const cashAndReceivables = accounts
      .filter((a) => ["1000", "1200"].includes(a.accountCode))
      .reduce((sum, a) => sum + a.balance, 0);
    const currentLiabilities = accounts
      .filter((a) => ["2100", "2200"].includes(a.accountCode))
      .reduce((sum, a) => sum + Math.abs(a.balance), 0) || 1;

    return Number((cashAndReceivables / currentLiabilities).toFixed(2));
  }
}

export class GrossMarginPlugin implements IFinancePlugin {
  public name = "Gross Margin";
  public calculate(accounts: Account[]): number {
    const sales = accounts.find((a) => a.accountCode === "4000")?.balance || 0;
    const cogs = accounts.find((a) => a.accountCode === "5000")?.balance || 0;
    const revenue = Math.abs(sales) || 1;

    return Number((((revenue - cogs) / revenue) * 100).toFixed(2));
  }
}

export class NetMarginPlugin implements IFinancePlugin {
  public name = "Net Margin";
  public calculate(accounts: Account[]): number {
    const sales = accounts.find((a) => a.accountCode === "4000")?.balance || 0;
    const revenue = Math.abs(sales) || 1;
    const expenses = accounts
      .filter((a) => a.category === "expense")
      .reduce((sum, a) => sum + a.balance, 0);

    const netProfit = revenue - expenses;
    return Number(((netProfit / revenue) * 100).toFixed(2));
  }
}

class AnalyticsPluginRegistry {
  private plugins = new Map<string, IFinancePlugin>();

  constructor() {
    this.register("working_capital", new WorkingCapitalPlugin());
    this.register("current_ratio", new CurrentRatioPlugin());
    this.register("quick_ratio", new QuickRatioPlugin());
    this.register("gross_margin", new GrossMarginPlugin());
    this.register("net_margin", new NetMarginPlugin());
  }

  public register(key: string, plugin: IFinancePlugin): void {
    this.plugins.set(key, plugin);
  }

  public get(key: string): IFinancePlugin | undefined {
    return this.plugins.get(key);
  }

  public calculateAll(accounts: Account[]): Record<string, number> {
    const results: Record<string, number> = {};
    this.plugins.forEach((plugin, key) => {
      try {
        results[key] = plugin.calculate(accounts);
      } catch (e) {
        console.error(`Error running analytics plugin calculations: ${plugin.name}`, e);
      }
    });
    return results;
  }
}

export const analyticsPluginRegistry = new AnalyticsPluginRegistry();
export { AnalyticsPluginRegistry };
