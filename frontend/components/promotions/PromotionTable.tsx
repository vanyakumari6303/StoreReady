"use client";

import React, { useState } from "react";
import { Copy, ToggleLeft, ToggleRight, Trash2, Edit2, Play, Pause, Archive } from "lucide-react";
import { Promotion, PromotionStatus } from "@/lib/promotions/types";
import PromotionStatusBadge from "./PromotionStatusBadge";
import { formatCurrency } from "@/lib/utils/currency";
import { ConfirmDialog, EmptyState } from "../ui";

interface Props {
  promotions: Promotion[];
  onToggleStatus: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function PromotionTable({
  promotions,
  onToggleStatus,
  onDuplicate,
  onDelete,
}: Props) {
  const [selectedPromo, setSelectedPromo] = useState<Promotion | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const getRuleSummary = (p: Promotion) => {
    let result = `Scope: ${p.scope.toUpperCase()}`;
    if (p.rules.minPurchaseAmount) {
      result += ` (Min: ₹${p.rules.minPurchaseAmount})`;
    }
    return result;
  };

  const getDiscountSummary = (p: Promotion) => {
    switch (p.type) {
      case "percentage":
        return `${p.value}% Off`;
      case "flat":
        return `₹${p.value} Off`;
      case "buy_x_get_y":
        return `BOGO (Buy X Get Y)`;
      case "free_shipping":
        return "Free Shipping";
      case "cashback":
        return `${p.value}% Cashback`;
      case "loyalty_bonus":
        return `${p.value}x Points`;
      case "store_credit":
        return `₹${p.value} Store Credit`;
      default:
        return `${p.value}`;
    }
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-900 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs font-semibold">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-950/20 text-zinc-450 border-b border-zinc-200 dark:border-zinc-800 text-[10px] uppercase tracking-wider">
              <th className="p-4">Name / ID</th>
              <th className="p-4">Category</th>
              <th className="p-4">Priority</th>
              <th className="p-4">Details</th>
              <th className="p-4">Rules</th>
              <th className="p-4 text-center">Status</th>
              <th className="p-4 text-center">Redeemed</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-150 dark:divide-zinc-800 text-zinc-750 dark:text-zinc-350">
            {promotions.length > 0 ? (
              promotions.map((p) => {
                const isActive = p.status === "running";
                const isPaused = p.status === "paused";
                const isDraft = p.status === "draft";

                return (
                  <tr key={p.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-950/10">
                    <td className="p-4">
                      <div className="font-extrabold text-zinc-950 dark:text-zinc-50">{p.name}</div>
                      <div className="text-[10px] text-zinc-400 mt-0.5 font-mono">{p.id}</div>
                      {p.isCoupon && p.code && (
                        <span className="inline-block mt-1 font-mono text-[9px] font-black tracking-wider bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-700 dark:text-zinc-300">
                          🎫 {p.code}
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <span className="font-bold text-[9px] uppercase bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
                        {p.category}
                      </span>
                    </td>
                    <td className="p-4 font-mono text-center">
                      Priority {p.priority}
                    </td>
                    <td className="p-4 font-extrabold text-zinc-950 dark:text-zinc-50">
                      {getDiscountSummary(p)}
                    </td>
                    <td className="p-4 text-zinc-500">
                      {getRuleSummary(p)}
                    </td>
                    <td className="p-4 text-center">
                      <PromotionStatusBadge status={p.status} />
                    </td>
                    <td className="p-4 text-center font-extrabold">
                      {p.timesRedeemed || 0}
                    </td>
                    <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-3 font-bold">
                        {(isActive || isPaused || isDraft) && (
                          <button
                            onClick={() => onToggleStatus(p.id)}
                            className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-750"
                            title={isActive ? "Pause Campaign" : "Resume Campaign"}
                          >
                            {isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          </button>
                        )}
                        <button
                          onClick={() => onDuplicate(p.id)}
                          className="inline-flex items-center gap-1 text-indigo-500 hover:text-indigo-700"
                          title="Duplicate Promotion"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        {p.status !== "archived" && (
                          <button
                            onClick={() => {
                              setSelectedPromo(p);
                              setIsDeleteOpen(true);
                            }}
                            className="inline-flex items-center gap-1 text-rose-500 hover:text-rose-700"
                            title="Delete Promotion"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={8} className="p-0">
                  <EmptyState
                    title="No Promotions Registered"
                    description="Launch a new discount template preset, or run the simulator sandbox."
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        isOpen={isDeleteOpen}
        title="Archive Promotion"
        message={`Are you sure you want to soft delete (archive) "${selectedPromo?.name}"? Its redemption logs will be preserved for BI compliance audits.`}
        confirmText="Archive Campaign"
        onConfirm={() => {
          if (selectedPromo) {
            onDelete(selectedPromo.id);
          }
          setIsDeleteOpen(false);
          setSelectedPromo(null);
        }}
        onCancel={() => {
          setIsDeleteOpen(false);
          setSelectedPromo(null);
        }}
        isDanger
      />
    </div>
  );
}
