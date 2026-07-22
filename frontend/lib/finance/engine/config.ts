// ─────────────────────────────────────────────────────────────
// Finance GL Account Codes Configuration
// Centralized Chart of Accounts mappings
// ─────────────────────────────────────────────────────────────

export const FinanceEngineConfig = {
  // Chart of accounts configurations
  accounts: [
    { code: "1000", name: "Cash Register Drawer", category: "asset" as const, id: "acc_cash_register" },
    { code: "1200", name: "Accounts Receivable", category: "asset" as const, id: "acc_receivables" },
    { code: "1300", name: "Inventory Asset Stock", category: "asset" as const, id: "acc_inventory_asset" },
    { code: "2100", name: "Accounts Payable", category: "liability" as const, id: "acc_payables" },
    { code: "2200", name: "Wallet Points Liability", category: "liability" as const, id: "acc_wallet_liability" },
    { code: "3000", name: "Retained Earnings Equity", category: "equity" as const, id: "acc_equity" },
    { code: "4000", name: "Sales Revenue", category: "revenue" as const, id: "acc_sales_revenue" },
    { code: "5000", name: "Cost of Goods Sold (COGS)", category: "expense" as const, id: "acc_cogs" },
    { code: "5100", name: "Inventory Shrinkage Expense", category: "expense" as const, id: "acc_shrinkage_expense" },
    { code: "5200", name: "Promotional Marketing Expense", category: "expense" as const, id: "acc_promotional_expense" },
    { code: "5300", name: "Discount Offer Expense", category: "expense" as const, id: "acc_discount_expense" },
  ],

  // VAT defaults
  gstRate: 18,
};
export const CHART_OF_ACCOUNTS = FinanceEngineConfig.accounts;
