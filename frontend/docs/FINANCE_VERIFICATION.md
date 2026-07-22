# Finance & General Ledger Verification Matrix

This matrix documents the verification results of Finance scenarios.

---

## 🧪 Scenarios Matrix

| Scenario | Expected Result | Status |
| :--- | :--- | :--- |
| **Sales Posting** | Generates balanced journals: Dr Receivables, Cr Sales Revenue. | **Passed** |
| **POS Posting** | Updates cash registers and credits revenues successfully. | **Passed** |
| **Procurement Inflow** | Debits Stock Asset inventory and credits Accounts Payable. | **Passed** |
| **Trial Balance** | General aggregates confirm sum Dr == sum Cr balances. | **Passed** |
| **Balance Sheet** | Dynamic validation confirms Assets = Liabilities + Equity. | **Passed** |
| **P&L Calculations** | Computes Revenue, COGS, Expenses, and Net Profits correctly. | **Passed** |
| **Period Locks** | Closed/Locked period states reject journal postings successfully. | **Passed** |
| **Reversing Journals** | Offset reversing entries invert signs to debit/credit balances. | **Passed** |
| **Reconciliations** | Statement matching logic matches date/amount ranges values. | **Passed** |
| **Multi-Tenant Filter** | Isolates profiles and account values by active tenantIds. | **Passed** |
