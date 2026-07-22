"use client";

import React from "react";
import type { ApiKey } from "@/lib/admin/types";

interface Props {
  keys: ApiKey[];
  onRevoke: (keyId: string) => void;
}

export default function ApiKeysTable({ keys, onRevoke }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-sans">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider text-left border-b border-zinc-200 dark:border-zinc-800">
            <th className="px-4 py-3">Key Name</th>
            <th className="px-4 py-3">Key (Masked)</th>
            <th className="px-4 py-3">Scopes</th>
            <th className="px-4 py-3 text-right">Usage / Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {keys.length === 0 ? (
            <tr>
              <td colSpan={4} className="px-4 py-10 text-center text-zinc-400">
                No API keys provisioned for this tenant.
              </td>
            </tr>
          ) : (
            keys.map((k) => (
              <tr key={k.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30">
                <td className="px-4 py-3 font-semibold text-zinc-800 dark:text-zinc-100">{k.name}</td>
                <td className="px-4 py-3 font-mono text-zinc-400">{k.key.substring(0, 8)}••••••••</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {k.scopes.map((s) => (
                      <span key={s} className="px-1.5 py-0.5 rounded bg-zinc-50 dark:bg-zinc-850 text-[10px] font-mono text-zinc-550">{s}</span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  {k.active ? (
                    <button
                      onClick={() => onRevoke(k.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-650 hover:bg-red-100"
                    >
                      Revoke Key
                    </button>
                  ) : (
                    <span className="text-xs text-zinc-400 font-semibold">Revoked</span>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
export { ApiKeysTable as ApiCredentialsView };
