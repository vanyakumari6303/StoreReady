"use client";

import React, { useRef } from "react";
import { X, Printer, Download, Receipt } from "lucide-react";
import { SalesOrder, Customer, Product } from "@/types/api";
import { formatCurrency } from "@/lib/utils/currency";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  order: SalesOrder;
  customer?: Customer;
  productsMap: Map<string, Product>;
}

export default function InvoicePreviewModal({
  isOpen,
  onClose,
  order,
  customer,
  productsMap,
}: Props) {
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const handlePrint = () => {
    const printContents = printAreaRef.current?.innerHTML;
    if (!printContents) return;

    const win = window.open("", "_blank");
    if (!win) {
      alert("Popup blocker blocked printing invoice frame.");
      return;
    }

    win.document.write(`
      <html>
        <head>
          <title>Invoice - ${order.order_number}</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              color: #2d3748;
              padding: 40px;
              line-height: 1.5;
            }
            .invoice-box {
              max-width: 800px;
              margin: auto;
            }
            .header-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 30px;
            }
            .header-table td {
              vertical-align: top;
            }
            .store-name {
              font-size: 24px;
              font-weight: 800;
              color: #1a202c;
            }
            .invoice-title {
              font-size: 22px;
              font-weight: 800;
              text-align: right;
              color: #718096;
            }
            .details-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 40px;
              margin-bottom: 40px;
              font-size: 13px;
            }
            .details-block h4 {
              margin: 0 0 8px 0;
              font-size: 11px;
              text-transform: uppercase;
              color: #718096;
              letter-spacing: 0.5px;
            }
            .details-block p {
              margin: 3px 0;
            }
            .item-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 30px;
              font-size: 13px;
            }
            .item-table th {
              background-color: #f7fafc;
              border-bottom: 2px solid #edf2f7;
              font-weight: 700;
              text-align: left;
              padding: 10px 12px;
            }
            .item-table td {
              border-bottom: 1px solid #edf2f7;
              padding: 10px 12px;
            }
            .summary-table {
              width: 250px;
              margin-left: auto;
              border-collapse: collapse;
              font-size: 13px;
            }
            .summary-table td {
              padding: 6px 12px;
              text-align: right;
            }
            .summary-table tr.total-row td {
              font-weight: 800;
              font-size: 16px;
              color: #1a202c;
              border-top: 2px solid #edf2f7;
              padding-top: 10px;
            }
            .footer-note {
              margin-top: 60px;
              text-align: center;
              font-size: 11px;
              color: #a0aec0;
              border-top: 1px solid #edf2f7;
              padding-top: 20px;
            }
            @media print {
              body {
                padding: 0;
              }
            }
          </style>
        </head>
        <body>
          <div class="invoice-box">
            ${printContents}
          </div>
        </body>
      </html>
    `);

    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 500);
  };

  const handleDownloadHTML = () => {
    const printContents = printAreaRef.current?.innerHTML;
    if (!printContents) return;

    const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Invoice - ${order.order_number}</title>
  <style>
    body { font-family: sans-serif; color: #333; padding: 30px; line-height: 1.5; }
    .box { max-width: 700px; margin: auto; border: 1px solid #eee; padding: 30px; border-radius: 8px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { background: #f9f9f9; border-bottom: 2px solid #eee; padding: 10px; text-align: left; }
    td { padding: 10px; border-bottom: 1px solid #eee; }
    .right { text-align: right; }
    .total { font-weight: bold; font-size: 1.2em; }
  </style>
</head>
<body>
  <div class="box">
    ${printContents}
  </div>
</body>
</html>`;

    const blob = new Blob([fullHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `invoice_${order.order_number}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs">
      <div
        className="relative w-full max-w-2xl rounded-2xl border bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-2xl animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]"
      >
        {/* Header toolbar */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-indigo-500" />
            <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">
              Invoice Preview — {order.order_number}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-2 rounded-xl border hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-650 dark:text-zinc-350"
              style={{ borderColor: "var(--sr-border)" }}
              title="Print Invoice"
            >
              <Printer className="w-4.5 h-4.5" />
            </button>
            <button
              onClick={handleDownloadHTML}
              className="p-2 rounded-xl border hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-650 dark:text-zinc-350"
              style={{ borderColor: "var(--sr-border)" }}
              title="Download HTML"
            >
              <Download className="w-4.5 h-4.5" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-350 hover:bg-zinc-50 dark:hover:bg-zinc-850 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Print Content Area */}
        <div className="flex-1 p-8 overflow-y-auto" ref={printAreaRef}>
          {/* Header block */}
          <table className="header-table" style={{ width: "100%", marginBottom: "30px" }}>
            <tbody>
              <tr>
                <td style={{ verticalAlign: "top" }}>
                  <div className="store-name" style={{ fontSize: "22px", fontWeight: 800 }}>StoreReady Store</div>
                  <div style={{ fontSize: "12px", color: "#718096", marginTop: "4px" }}>
                    10-Minute Instant Launch Platform
                  </div>
                </td>
                <td style={{ verticalAlign: "top", textAlign: "right" }}>
                  <div className="invoice-title" style={{ fontSize: "20px", fontWeight: 850, color: "#a0aec0" }}>INVOICE</div>
                  <div style={{ fontSize: "12px", color: "#4a5568", marginTop: "6px" }}>
                    Order No: <b>{order.order_number}</b>
                  </div>
                  <div style={{ fontSize: "11px", color: "#718096" }}>
                    Date: {new Date(order.created_at).toLocaleDateString("en-IN")}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          {/* Details columns */}
          <div
            className="details-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "30px",
              marginBottom: "35px",
              fontSize: "12px",
            }}
          >
            {/* Bill to */}
            <div className="details-block">
              <h4 style={{ fontSize: "10px", textTransform: "uppercase", color: "#718096", margin: "0 0 6px 0", letterSpacing: "0.5px" }}>
                Billing Address
              </h4>
              <p style={{ fontWeight: 700, color: "#2d3748" }}>{customer?.name || "Guest Checkout"}</p>
              {customer?.email && <p>Email: {customer.email}</p>}
              {customer?.phone && <p>Phone: {customer.phone}</p>}
              {customer?.address && <p>{customer.address}</p>}
            </div>

            {/* Meta status details */}
            <div className="details-block" style={{ textAlign: "right" }}>
              <h4 style={{ fontSize: "10px", textTransform: "uppercase", color: "#718096", margin: "0 0 6px 0", letterSpacing: "0.5px" }}>
                Payment & Order Metadata
              </h4>
              <p>Order Status: <span style={{ fontWeight: 700, textTransform: "capitalize" }}>{order.status}</span></p>
              <p>Payment Mode: <b>Razorpay Wallet</b></p>
              <p>Payment: <span style={{ fontWeight: 700, textTransform: "capitalize" }}>{order.status === "refunded" ? "Refunded" : "Paid"}</span></p>
            </div>
          </div>

          {/* Items table */}
          <table
            className="item-table"
            style={{ width: "100%", borderCollapse: "collapse", marginBottom: "25px", fontSize: "12px" }}
          >
            <thead>
              <tr style={{ borderBottom: "2px solid #edf2f7", background: "#f8fafc" }}>
                <th style={{ padding: "8px 10px", textAlign: "left", fontWeight: 750 }}>Description</th>
                <th style={{ padding: "8px 10px", textAlign: "right", fontWeight: 750 }}>Qty</th>
                <th style={{ padding: "8px 10px", textAlign: "right", fontWeight: 750 }}>Unit Price</th>
                <th style={{ padding: "8px 10px", textAlign: "right", fontWeight: 750 }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items?.map((item) => {
                const prod = productsMap.get(item.product_id);
                return (
                  <tr key={item.id} style={{ borderBottom: "1px solid #edf2f7" }}>
                    <td style={{ padding: "10px" }}>
                      <div style={{ fontWeight: 700 }}>{prod?.name || "Product SKU Lookup"}</div>
                      <div style={{ fontSize: "10px", color: "#a0aec0" }}>SKU ID: {item.product_id.slice(0, 8)}</div>
                    </td>
                    <td style={{ padding: "10px", textAlign: "right" }}>{item.quantity}</td>
                    <td style={{ padding: "10px", textAlign: "right" }}>{formatCurrency(Number(item.unit_price))}</td>
                    <td style={{ padding: "10px", textAlign: "right" }}>
                      {formatCurrency(item.quantity * Number(item.unit_price))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Subtotal summary layout */}
          <table
            className="summary-table"
            style={{ width: "230px", marginLeft: "auto", borderCollapse: "collapse", fontSize: "12px" }}
          >
            <tbody>
              <tr>
                <td style={{ padding: "4px" }}>Subtotal:</td>
                <td style={{ padding: "4px", textAlign: "right" }}>{formatCurrency(Number(order.subtotal_amount))}</td>
              </tr>
              {Number(order.tax_amount) > 0 && (
                <tr>
                  <td style={{ padding: "4px" }}>Tax:</td>
                  <td style={{ padding: "4px", textAlign: "right" }}>{formatCurrency(Number(order.tax_amount))}</td>
                </tr>
              )}
              {Number(order.discount_amount) > 0 && (
                <tr style={{ color: "#e53e3e" }}>
                  <td style={{ padding: "4px" }}>Discount:</td>
                  <td style={{ padding: "4px", textAlign: "right" }}>-{formatCurrency(Number(order.discount_amount))}</td>
                </tr>
              )}
              <tr style={{ fontWeight: 800, borderTop: "2px solid #edf2f7", fontSize: "14px" }}>
                <td style={{ padding: "10px 4px 0 4px", color: "#1a202c" }}>Total Due:</td>
                <td style={{ padding: "10px 4px 0 4px", textAlign: "right", color: "#1a202c" }}>
                  {formatCurrency(Number(order.total_amount))}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="footer-note" style={{ marginTop: "50px", textAlign: "center", fontSize: "10px", color: "#a0aec0", borderTop: "1px solid #edf2f7", paddingTop: "15px" }}>
            Thank you for shopping at StoreReady. If you have any inquiries regarding this document, please contact support.
          </div>
        </div>
      </div>
    </div>
  );
}
