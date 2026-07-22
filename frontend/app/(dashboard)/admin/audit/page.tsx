"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalAdminRepository } from "@/lib/admin/admin-repository";
import type { AuditRecord } from "@/lib/admin/types";
import AuditLogTable from "@/components/admin/AuditLogTable";

const repository = new LocalAdminRepository();

export default function AuditPage() {
  const { toast } = useToast();
  const [records, setRecords] = useState<AuditRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState<string>("ALL");
  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  const loadAudit = useCallback(async () => {
    try {
      setLoading(true);
      const data = await repository.getAuditLogs(tenantId);
      setRecords(data);
    } catch { toast("Failed to load audit trail.", "error"); }
    finally { setLoading(false); }
  }, [tenantId, toast]);

  useEffect(() => { loadAudit(); }, [loadAudit]);

  const filtered = filterSeverity === "ALL" ? records : records.filter((r) => r.severity === filterSeverity);

  if (loading) return <div className="p-6">Loading audit trail…</div>;

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Audit Trail" subtitle={`${records.length} administrative actions logged`} />
      <div className="flex gap-2">
        {["ALL", "INFO", "WARNING", "SECURITY", "CRITICAL"].map((s) => (
          <button
            key={s}
            onClick={() => setFilterSeverity(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filterSeverity === s
                ? "bg-indigo-650 text-white"
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:bg-zinc-200"
            }`}
          >
            {s}
          </button>
        ))}
      </div>
      <AuditLogTable records={filtered} />
    </div>
  );
}
