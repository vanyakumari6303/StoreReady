"use client";

import React from "react";
import type { Role } from "@/lib/admin/types";

interface Props {
  roles: Role[];
  selectedRoleId?: string;
  onSelect: (role: Role) => void;
}

export default function RolesTable({ roles, selectedRoleId, onSelect }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-sans">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider text-left border-b border-zinc-200 dark:border-zinc-800">
            <th className="px-4 py-3">Role name</th>
            <th className="px-4 py-3">Role ID</th>
            <th className="px-4 py-3">Permissions mappings</th>
            <th className="px-4 py-3 text-right">Immutable system role</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {roles.map((r) => {
            const isSelected = selectedRoleId === r.id;
            return (
              <tr 
                key={r.id} 
                onClick={() => onSelect(r)}
                className={`cursor-pointer transition-colors ${
                  isSelected 
                    ? "bg-indigo-50/10 dark:bg-indigo-950/20" 
                    : "hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30"
                }`}
              >
                <td className="px-4 py-3 font-semibold text-zinc-850 dark:text-zinc-100">{r.name}</td>
                <td className="px-4 py-3 font-mono text-zinc-500">{r.id}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {r.permissions.map((p) => (
                      <span key={p} className="px-2 py-0.5 rounded bg-zinc-50 dark:bg-zinc-850 text-[10px] font-mono text-zinc-650">
                        {p}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    r.systemRole ? "bg-amber-50 text-amber-600" : "bg-zinc-50 text-zinc-400"
                  }`}>
                    {r.systemRole ? "System" : "Custom"}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
export { RolesTable as RolesListView };
