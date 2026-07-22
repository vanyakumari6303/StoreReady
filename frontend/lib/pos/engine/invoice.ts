// ─────────────────────────────────────────────────────────────
// Invoice Formatting Registry
// Renders structured business invoices (Standard Tax, Simple)
// ─────────────────────────────────────────────────────────────

import { InvoiceData, InvoiceFormatter } from "../types";

export class StandardTaxInvoiceFormatter implements InvoiceFormatter {
  public format(data: InvoiceData): string {
    const lines: string[] = [];
    lines.push("========================================");
    lines.push("              TAX INVOICE               ");
    lines.push("========================================");
    lines.push(`Invoice No: ${data.invoiceNumber}`);
    lines.push(`Tenant ID:  ${data.tenantId}`);
    lines.push(`Date:       ${new Date(data.date).toLocaleDateString()}`);
    if (data.customerName) {
      lines.push(`Customer:   ${data.customerName}`);
    }
    lines.push("----------------------------------------");
    lines.push("Item Description      Qty     Price    Total");
    lines.push("----------------------------------------");
    data.items.forEach((item) => {
      lines.push(`${item.productName.padEnd(20).substring(0, 20)} ${item.quantity.toString().padStart(4)}  ${item.unitPrice.toString().padStart(8)} ${item.total.toString().padStart(8)}`);
    });
    lines.push("----------------------------------------");
    lines.push(`Subtotal:                    ₹${data.subtotal.toLocaleString()}`);
    if (data.discount > 0) {
      lines.push(`Discount:                  -₹${data.discount.toLocaleString()}`);
    }
    lines.push(`Tax (GST):                   ₹${data.tax.toLocaleString()}`);
    lines.push(`GRAND TOTAL:                 ₹${data.total.toLocaleString()}`);
    lines.push("========================================");
    lines.push("GSTIN: 22AAAAA0000A1Z5");
    lines.push("========================================");

    return lines.join("\n");
  }
}

class InvoiceFormatterRegistry {
  private formatters = new Map<string, InvoiceFormatter>();

  constructor() {
    this.register("standard", new StandardTaxInvoiceFormatter());
  }

  public register(name: string, formatter: InvoiceFormatter): void {
    this.formatters.set(name, formatter);
  }

  public get(name: string): InvoiceFormatter {
    return this.formatters.get(name) || this.formatters.get("standard")!;
  }
}

export const invoiceFormatterRegistry = new InvoiceFormatterRegistry();
