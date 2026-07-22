"use client";

import React from "react";
import type { PasswordPolicy } from "@/lib/admin/types";

interface Props {
  policy: PasswordPolicy;
  onUpdate: (updates: Partial<PasswordPolicy>) => void;
}

export default function PasswordPolicyCard({ policy, onUpdate }: Props) {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-150 pb-2">
        Password Security Policy Configuration
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="space-y-1">
          <label className="text-zinc-500 block font-semibold">Minimum Character Length</label>
          <input
            type="number"
            min={6}
            max={32}
            value={policy.minLength}
            onChange={(e) => onUpdate({ minLength: parseInt(e.target.value, 10) || 8 })}
            className="w-full px-3 py-2 border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg"
          />
        </div>
        <div className="space-y-1">
          <label className="text-zinc-500 block font-semibold">Lockout Threshold (Failed Attempts)</label>
          <input
            type="number"
            min={3}
            max={15}
            value={policy.lockoutThreshold}
            onChange={(e) => onUpdate({ lockoutThreshold: parseInt(e.target.value, 10) || 5 })}
            className="w-full px-3 py-2 border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg"
          />
        </div>
      </div>
      <div className="space-y-2 text-xs">
        {[
          { key: "requireUppercase" as const, label: "Require Uppercase Letters (A-Z)" },
          { key: "requireLowercase" as const, label: "Require Lowercase Letters (a-z)" },
          { key: "requireNumeric" as const, label: "Require Numeric Digits (0-9)" },
          { key: "requireSpecial" as const, label: "Require Special Characters (!@#$)" },
        ].map((rule) => (
          <label key={rule.key} className="flex items-center gap-2.5 py-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={policy[rule.key]}
              onChange={(e) => onUpdate({ [rule.key]: e.target.checked })}
              className="rounded border-zinc-300 text-indigo-600"
            />
            <span className="text-zinc-700 dark:text-zinc-300">{rule.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
export { PasswordPolicyCard as PasswordRulesEditor };
