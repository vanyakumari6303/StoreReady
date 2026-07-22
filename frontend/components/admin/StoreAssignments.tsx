"use client";

import React from "react";
import type { User } from "@/lib/admin/types";

interface Props {
  users: User[];
  availableStores: { id: string; name: string }[];
  onAssign: (userId: string, storeId: string) => void;
}

export default function StoreAssignments({ users, availableStores, onAssign }: Props) {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-150 pb-2">
        User → Store Branch Assignments
      </h3>
      <div className="space-y-3">
        {users.map((u) => (
          <div key={u.id} className="flex items-center justify-between py-2 px-3 rounded-xl border border-zinc-100 dark:border-zinc-800">
            <div>
              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-100">{u.name}</span>
              <p className="text-[10px] text-zinc-400 mt-0.5">Current: {u.stores.join(", ") || "None"}</p>
            </div>
            <select
              onChange={(e) => onAssign(u.id, e.target.value)}
              className="px-2 py-1 text-xs border border-zinc-200 rounded-lg"
              defaultValue=""
            >
              <option value="" disabled>Assign store…</option>
              {availableStores.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}
export { StoreAssignments as StoreScopeEditor };
