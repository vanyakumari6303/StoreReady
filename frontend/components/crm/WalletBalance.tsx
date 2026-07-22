"use client";

import React, { useState } from "react";
import { LoyaltyProfile } from "@/lib/crm/types";
import { convertPointsToCredits, adjustWalletBalance, addBonusPoints } from "@/lib/crm/loyalty-engine";
import { formatCurrency } from "@/lib/utils/currency";
import { Wallet, Coins, RefreshCw, Plus, ShieldAlert, ArrowDownRight, ArrowUpRight } from "lucide-react";

interface Props {
  profile: LoyaltyProfile;
  onUpdate: () => void;
}

export default function WalletBalance({ profile, onUpdate }: Props) {
  const [pointsToConvert, setPointsToConvert] = useState<number>(100);
  const [adjustAmount, setAdjustAmount] = useState<number>(0);
  const [adjustType, setAdjustType] = useState<"credit" | "debit" | "refund" | "cashback" | "promotional" | "expiry">("cashback");
  const [adjustReason, setAdjustReason] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const handleConvert = () => {
    if (pointsToConvert > profile.points) {
      alert("Insufficient reward points.");
      return;
    }
    if (pointsToConvert < 100) {
      alert("Minimum conversion threshold is 100 points.");
      return;
    }

    setIsProcessing(true);
    try {
      convertPointsToCredits(profile.customerId, pointsToConvert);
      onUpdate();
      alert("Converted successfully!");
    } catch (e) {
      alert("Conversion error.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAdjust = () => {
    if (adjustAmount <= 0) {
      alert("Please enter a positive value.");
      return;
    }
    if (!adjustReason.trim()) {
      alert("Please enter a reason for the wallet transaction ledger.");
      return;
    }

    setIsProcessing(true);
    try {
      adjustWalletBalance(profile.customerId, adjustAmount, adjustType, adjustReason);
      setAdjustAmount(0);
      setAdjustReason("");
      onUpdate();
      alert("Ledger updated successfully!");
    } catch (e) {
      alert("Adjustment error.");
    } finally {
      setIsProcessing(false);
    }
  };

  const ledgerLogs = [...(profile.ledger || [])].reverse();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs font-semibold text-zinc-650 dark:text-zinc-350 leading-relaxed">
      {/* Conversion & Adjustment card panel */}
      <div className="lg:col-span-1 space-y-6">
        {/* Points to Credit Converter */}
        <div className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
          <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-indigo-500" /> Redeems & Converter
          </h4>
          <p className="text-[10px] text-zinc-400 font-bold">
            Convert reward points 1:1 into store wallet credits. Min conversion limit: 100 pts.
          </p>

          <div className="space-y-3">
            <label className="block text-[10px] uppercase font-black text-zinc-400">Points to Convert</label>
            <div className="flex gap-2">
              <input
                type="number"
                min={100}
                step={50}
                value={pointsToConvert}
                onChange={(e) => setPointsToConvert(Math.max(100, Number(e.target.value)))}
                className="flex-1 px-3 py-2 border rounded-xl bg-zinc-50 dark:bg-zinc-950/20 text-xs font-bold focus:outline-none"
              />
              <button
                onClick={handleConvert}
                disabled={isProcessing || profile.points < 100}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/10 disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Convert
              </button>
            </div>
          </div>
        </div>

        {/* Ledger Adjustment Controls */}
        <div className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
          <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-emerald-500" /> Manual Adjustments
          </h4>
          <p className="text-[10px] text-zinc-400 font-bold">
            Manually credit or debit store wallets (e.g. adjustments, customer goodwill bonuses, expiries).
          </p>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
              <div>
                <label className="block uppercase text-zinc-400 mb-1">Adjustment Type</label>
                <select
                  value={adjustType}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setAdjustType(e.target.value as any)}
                  className="w-full p-2 border rounded-xl bg-zinc-50 dark:bg-zinc-950/20 focus:outline-none"
                >
                  <option value="cashback">Adjust</option>
                  <option value="credit">Credit</option>
                  <option value="debit">Debit</option>
                  <option value="refund">Refund</option>
                  <option value="expiry">Expire</option>
                </select>
              </div>
              <div>
                <label className="block uppercase text-zinc-400 mb-1">Value (₹)</label>
                <input
                  type="number"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 border rounded-xl bg-zinc-50 dark:bg-zinc-950/20 text-xs font-bold focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-black text-zinc-400 mb-1">Reason / Reference</label>
              <input
                type="text"
                placeholder="Goodwill credit, order override..."
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl bg-zinc-50 dark:bg-zinc-950/20 text-xs font-bold focus:outline-none"
              />
            </div>

            <button
              onClick={handleAdjust}
              disabled={isProcessing}
              className="w-full py-2.5 bg-zinc-950 dark:bg-zinc-800 text-white rounded-xl font-bold flex items-center justify-center gap-1 hover:bg-zinc-900 transition-all shadow-lg shadow-zinc-950/15"
            >
              <Plus className="w-4 h-4" /> Save Ledger Entry
            </button>
          </div>
        </div>
      </div>

      {/* Ledger Logs Table list */}
      <div className="lg:col-span-2 p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-3">
            <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider">
              Store Wallet Ledger Timeline
            </h4>
            <span className="text-[10px] text-zinc-400 font-bold">
              {ledgerLogs.length} transactions total
            </span>
          </div>

          {ledgerLogs.length === 0 ? (
            <div className="text-center py-12 text-zinc-400">
              <Coins className="w-8 h-8 mx-auto mb-2 text-zinc-300" />
              <p className="text-[10px] uppercase font-black">No Transaction logs</p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-[350px] overflow-y-auto pr-1">
              {ledgerLogs.map((log, idx) => {
                const isDebit = ["debit", "expiry"].includes(log.type);
                const isRefund = log.type === "refund";
                const isAdjustment = log.type === "cashback";

                let amtColor = "text-emerald-600 dark:text-emerald-450";
                let icon = <ArrowUpRight className="w-4 h-4" />;
                if (isDebit) {
                  amtColor = "text-rose-500";
                  icon = <ArrowDownRight className="w-4 h-4" />;
                } else if (isAdjustment) {
                  amtColor = "text-zinc-550 dark:text-zinc-300";
                  icon = <RefreshCw className="w-3.5 h-3.5" />;
                }

                return (
                  <div key={idx} className="py-3 flex justify-between items-center gap-4">
                    <div className="flex gap-2.5 items-start">
                      <span className={`p-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-950/20 ${amtColor}`}>
                        {icon}
                      </span>
                      <div>
                        <p className="font-extrabold text-zinc-850 dark:text-zinc-250 capitalize">
                          {log.type} Transaction
                        </p>
                        <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">{log.reason}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-black ${amtColor}`}>
                        {isDebit ? "-" : "+"}
                        {log.amount}
                      </p>
                      <p className="text-[9px] text-zinc-400 font-bold mt-0.5">
                        {new Date(log.date).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
