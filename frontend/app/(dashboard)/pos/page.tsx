"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, StatCard, useToast } from "@/components/ui";
import { LocalPosRepository } from "@/lib/pos/pos-repository";
import type { PosSession } from "@/lib/pos/types";
import Link from "next/link";

const repository = new LocalPosRepository();

export default function PosOverviewPage() {
  const { toast } = useToast();
  const [session, setSession] = useState<PosSession | null>(null);
  const [loading, setLoading] = useState(true);

  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  const loadSession = useCallback(async () => {
    try {
      setLoading(true);
      const active = await repository.getActiveSession(tenantId, "cashier_01");
      setSession(active);
    } catch {
      toast("Failed to load POS session.", "error");
    } finally {
      setLoading(false);
    }
  }, [tenantId, toast]);

  useEffect(() => {
    loadSession();
    const unsub = repository.subscribe(loadSession);
    return unsub;
  }, [loadSession]);

  async function handleOpenSession() {
    try {
      const newSession: PosSession = {
        id: `ses_${Date.now()}`,
        tenantId,
        cashierId: "cashier_01",
        cashierName: "Cashier #01",
        status: "open",
        openedAt: new Date().toISOString(),
        openingFloat: 2000,
        salesCount: 0,
        totalSales: 0,
      };
      await repository.saveSession(tenantId, newSession);
      toast("POS cash register session opened.", "success");
    } catch {
      toast("Failed to open POS session.", "error");
    }
  }

  async function handleCloseSession() {
    if (!session) return;
    try {
      const closed = {
        ...session,
        status: "closed" as const,
        closedAt: new Date().toISOString(),
        closingFloat: session.openingFloat + session.totalSales,
      };
      await repository.saveSession(tenantId, closed);
      toast("POS cash register session closed.", "success");
    } catch {
      toast("Failed to close POS session.", "error");
    }
  }

  if (loading) {
    return <div className="p-6">Loading terminal session...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader
        title="POS checkout Terminal"
        subtitle="Point of Sale billing operational register"
      />

      {/* Terminal Actions */}
      <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
            {session ? `Active Session: ${session.id.substring(0, 8)}` : "Register Closed"}
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            {session ? `Opened at ${new Date(session.openedAt).toLocaleString()}` : "Open cashier session float to start checkout billing."}
          </p>
        </div>
        <div>
          {session ? (
            <div className="flex gap-2">
              <Link
                href="/pos/checkout"
                className="px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-750"
              >
                Launch Terminal Checkout
              </Link>
              <button
                onClick={handleCloseSession}
                className="px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 text-zinc-650 dark:text-zinc-300 rounded-xl text-xs font-semibold"
              >
                Close Shift Register
              </button>
            </div>
          ) : (
            <button
              onClick={handleOpenSession}
              className="px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
            >
              Open Shift Cash Float (₹2,000)
            </button>
          )}
        </div>
      </div>

      {session && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard title="Opening Cash Float" value="₹2,000" icon="🪙" color="blue" />
          <StatCard title="Total Billing Sum" value={`₹${session.totalSales}`} icon="💰" color="emerald" />
          <StatCard title="Transactions Processed" value={`${session.salesCount} Sales`} icon="📋" color="purple" />
        </div>
      )}
    </div>
  );
}
