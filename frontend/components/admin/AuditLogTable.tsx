"use client";

import React from "react";
import type { AuditRecord } from "@/lib/admin/types";

interface Props {
  records: AuditRecord[];
}

export default function AuditLogTable({ records }: Props) {
  const severityColor: Record<string, string> = {
    INFO: "bg-blue-50 text-blue-600",
    WARNING: "bg-amber-50 text-amber-600",
    SECURITY: "bg-purple-50 text-purple-600",
    CRITICAL: "bg-red-50 text-red-600",
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-sans">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider text-left border-b border-zinc-200 dark:border-zinc-800">
            <th className="px-4 py-3">Timestamp</th>
            <th className="px-4 py-3">User</th>
            <th className="px-4 py-3">Module</th>
            <th className="px-4 py-3">Action</th>
            <th className="px-4 py-3 text-right">Severity</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {records.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-10 text-center text-zinc-400">
                No audit records logged yet.
              </td>
            </tr>
          ) : (
            records.map((r) => (
              <tr key={r.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30">
                <td className="px-4 py-3 text-xs text-zinc-500">{new Date(r.timestamp).toLocaleString()}</td>
                <td className="px-4 py-3 font-mono text-zinc-650">{r.userId}</td>
                <td className="px-4 py-3 uppercase text-xs font-bold text-zinc-500">{r.module}</td>
                <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">{r.action}</td>
                <td className="px-4 py-3 text-right">
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${severityColor[r.severity] || "bg-zinc-50 text-zinc-400"}`}>
                    {r.severity}
                  </span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
export { AuditLogTable as AuditTrailView };
