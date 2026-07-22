"use client";

import React from "react";
import type { User } from "@/lib/admin/types";

interface Props {
  users: User[];
  onToggleStatus: (userId: string) => void;
}

export default function UsersTable({ users, onToggleStatus }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-sans">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider text-left border-b border-zinc-200 dark:border-zinc-800">
            <th className="px-4 py-3">User Profile</th>
            <th className="px-4 py-3">Email Address</th>
            <th className="px-4 py-3">Role Code</th>
            <th className="px-4 py-3">Stores assigned</th>
            <th className="px-4 py-3 text-right">Status controls</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {users.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-10 text-center text-zinc-400">
                No users configured in this tenant.
              </td>
            </tr>
          ) : (
            users.map((u) => (
              <tr key={u.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30">
                <td className="px-4 py-3 font-semibold text-zinc-800 dark:text-zinc-100">{u.name}</td>
                <td className="px-4 py-3 text-zinc-500 font-mono">{u.email}</td>
                <td className="px-4 py-3 text-xs uppercase text-indigo-650 dark:text-indigo-400 font-bold">{u.roleId}</td>
                <td className="px-4 py-3 text-zinc-650">{u.stores.join(", ") || "—"}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => onToggleStatus(u.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      u.active
                        ? "bg-red-50 text-red-650 hover:bg-red-100"
                        : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                    }`}
                  >
                    {u.active ? "Deactivate User" : "Activate User"}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
export { UsersTable as UsersListView };
