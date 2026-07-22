"use client";

import React from "react";
import { ADMIN_PERMISSIONS } from "@/lib/admin/engine/constants";

interface Props {
  selectedPermissions: string[];
  onChange: (permissions: string[]) => void;
}

export default function PermissionsMatrix({ selectedPermissions, onChange }: Props) {
  function handleToggle(permCode: string) {
    const isChecked = selectedPermissions.includes(permCode);
    let updated: string[];
    if (isChecked) {
      updated = selectedPermissions.filter((p) => p !== permCode);
    } else {
      updated = [...selectedPermissions, permCode];
    }
    onChange(updated);
  }

  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-150 pb-2">
        RBAC Modules Permissions settings
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="text-zinc-550 border-b border-zinc-100">
              <th className="py-2">Module Code</th>
              {ADMIN_PERMISSIONS.actions.map((act) => (
                <th key={act} className="py-2 text-center capitalize">{act}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-50">
            {ADMIN_PERMISSIONS.modules.map((mod) => (
              <tr key={mod} className="hover:bg-zinc-50/50">
                <td className="py-3 font-bold text-zinc-700 uppercase tracking-tight">{mod}</td>
                {ADMIN_PERMISSIONS.actions.map((act) => {
                  const permCode = `${mod}:${act}`;
                  const isChecked = selectedPermissions.includes(permCode) || selectedPermissions.includes("*:*");
                  return (
                    <td key={act} className="py-3 text-center">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={selectedPermissions.includes("*:*")}
                        onChange={() => handleToggle(permCode)}
                        className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        aria-label={`Toggle permission for module ${mod} action ${act}`}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
export { PermissionsMatrix as PermissionsConfigGrid };
