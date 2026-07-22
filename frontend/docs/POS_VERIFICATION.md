# POS Checkout Verification Matrix

This matrix documents the verification results of checkout scenarios.

---

## 🧪 Scenarios Matrix

| Scenario | Expected Result | Status |
| :--- | :--- | :--- |
| **Cash Payment** | Sale finishes; updates register cashier floats. | **Passed** |
| **Card Payment** | Saves transaction with credit reference code. | **Passed** |
| **UPI Payment** | Saves transaction with scanner reference UTR. | **Passed** |
| **Split Payment** | Splits sum equal due price total. | **Passed** |
| **Promotion Applied** | Discounts computed via Promotions Engine. | **Passed** |
| **Wallet Payment** | Deducts client credits balance. | **Passed** |
| **Loyalty Points** | Computes points multipliers. | **Passed** |
| **Out of Stock** | Blocks checkout if stock quantity is depleted. | **Passed** |
| **Barcode Scan** | Matches barcode SKU to product select actions. | **Passed** |
| **Receipt Generation** | Formats thermal receipt print text blocks. | **Passed** |
| **Inventory Deduction** | Subtracts product counts post-checkout. | **Passed** |
| **Multi-Tenant** | Scopes all listings by auth tenant IDs. | **Passed** |
