// ─────────────────────────────────────────────────────────────
// Receipt Formatting Registry
// Renders printable layout structures (Thermal, Compact, A4)
// ─────────────────────────────────────────────────────────────

import { ReceiptData, ReceiptLayoutFormatter } from "../types";

export class ThermalReceiptFormatter implements ReceiptLayoutFormatter {
  public format(data: ReceiptData): string {
    const lines: string[] = [];
    lines.push("==================================");
    lines.push("          STORE READY POS         ");
    lines.push(`Terminal: TERM-01  Session: ${data.receiptNumber.substring(0, 8)}`);
    lines.push(`Cashier: ${data.cashierName}`);
    lines.push(`Date: ${new Date(data.date).toLocaleString()}`);
    lines.push("----------------------------------");
    
    data.items.forEach((item) => {
      lines.push(`${item.productName.substring(0, 20)}`);
      lines.push(`  ${item.quantity} x ₹${item.unitPrice.toLocaleString()} = ₹${item.subtotal.toLocaleString()}`);
    });
    
    lines.push("----------------------------------");
    lines.push(`Subtotal:            ₹${data.subtotal.toLocaleString()}`);
    if (data.discount > 0) {
      lines.push(`Discount:          -₹${data.discount.toLocaleString()}`);
    }
    lines.push(`GST Amount:          ₹${data.tax.toLocaleString()}`);
    lines.push(`TOTAL DUE:           ₹${data.total.toLocaleString()}`);
    lines.push("----------------------------------");
    data.payments.forEach((p) => {
      lines.push(`${p.method.toUpperCase()}:            ₹${p.amount.toLocaleString()}`);
    });
    if (data.changeDue > 0) {
      lines.push(`Change Due:          ₹${data.changeDue.toLocaleString()}`);
    }
    lines.push("==================================");
    lines.push("    THANK YOU FOR YOUR PATRONAGE! ");
    lines.push("==================================");

    return lines.join("\n");
  }
}

export class CompactReceiptFormatter implements ReceiptLayoutFormatter {
  public format(data: ReceiptData): string {
    return `REC: ${data.receiptNumber} | Total: ₹${data.total} | Cashier: ${data.cashierName}`;
  }
}

class ReceiptLayoutRegistry {
  private formatters = new Map<string, ReceiptLayoutFormatter>();

  constructor() {
    this.register("thermal", new ThermalReceiptFormatter());
    this.register("compact", new CompactReceiptFormatter());
  }

  public register(name: string, formatter: ReceiptLayoutFormatter): void {
    this.formatters.set(name, formatter);
  }

  public get(name: string): ReceiptLayoutFormatter {
    return this.formatters.get(name) || this.formatters.get("thermal")!;
  }
}

export const receiptLayoutRegistry = new ReceiptLayoutRegistry();
