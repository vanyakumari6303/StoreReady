"use client";

import React from "react";

interface Props {
  tenantId: string;
  usersCount: number;
  rolesCount: number;
  storesCount: number;
}

export default function TenantCard({ tenantId, usersCount, rolesCount, storesCount }: Props) {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-3 font-sans shadow-lg">
      <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Tenant Organization Profile</h3>
        <span className="text-[10px] font-mono font-bold text-indigo-650 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/20 px-2 py-0.5 rounded">{tenantId}</span>
      </div>
      <div className="grid grid-cols-3 gap-4 text-center">
        <div>
          <div className="text-xl font-black text-zinc-900 dark:text-zinc-50">{usersCount}</div>
          <div className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">Users</div>
        </div>
        <div>
          <div className="text-xl font-black text-zinc-900 dark:text-zinc-50">{rolesCount}</div>
          <div className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">Roles</div>
        </div>
        <div>
          <div className="text-xl font-black text-zinc-900 dark:text-zinc-50">{storesCount}</div>
          <div className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">Stores</div>
        </div>
      </div>
    </div>
  );
}
export { TenantCard as TenantOverviewWidget };
