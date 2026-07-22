"use client";

import React from "react";
import {
  PO_STATUS_COLORS,
  PO_STATUS_LABELS,
  SUPPLIER_STATUS_COLORS,
  SUPPLIER_STATUS_LABELS,
  GRN_STATUS_LABELS,
} from "@/lib/procurement/engine/constants";
import type { PurchaseOrderStatus, SupplierStatus, GRNStatus } from "@/lib/procurement/types";

interface Props {
  status: string;
  type?: "po" | "supplier" | "grn";
}

const GRN_STATUS_COLORS: Record<GRNStatus, string> = {
  draft: "#6b7280",
  partial: "#f97316",
  completed: "#10b981",
  failed: "#ef4444",
};

export default function ProcurementStatusBadge({ status, type = "po" }: Props) {
  let label = status;
  let color = "#6b7280";

  if (type === "po") {
    label = PO_STATUS_LABELS[status as PurchaseOrderStatus] || status;
    color = PO_STATUS_COLORS[status as PurchaseOrderStatus] || color;
  } else if (type === "supplier") {
    label = SUPPLIER_STATUS_LABELS[status as SupplierStatus] || status;
    color = SUPPLIER_STATUS_COLORS[status as SupplierStatus] || color;
  } else if (type === "grn") {
    label = GRN_STATUS_LABELS[status as GRNStatus] || status;
    color = GRN_STATUS_COLORS[status as GRNStatus] || color;
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap"
      style={{
        backgroundColor: `${color}18`,
        color: color,
        border: `1px solid ${color}30`,
      }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  );
}
