"use client";

import React from "react";
import type { FeatureFlag } from "@/lib/admin/types";

interface Props {
  flags: FeatureFlag[];
  onToggle: (key: string, enabled: boolean) => void;
}

export default function FeatureFlagsPanel({ flags, onToggle }: Props) {
  return (
    <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-150 pb-2">
        Platform Feature Flags Registry
      </h3>
      <div className="space-y-2">
        {flags.map((f) => (
          <div key={f.key} className="flex items-center justify-between py-2 px-3 rounded-xl border border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/50 dark:hover:bg-zinc-850/20">
            <div>
              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-100">{f.key}</span>
              <p className="text-[10px] text-zinc-400 mt-0.5">{f.description}</p>
            </div>
            <button
              onClick={() => onToggle(f.key, !f.enabled)}
              className={`w-10 h-5 rounded-full relative transition-colors ${f.enabled ? "bg-emerald-500" : "bg-zinc-300 dark:bg-zinc-700"}`}
              aria-label={`Toggle feature flag ${f.key}`}
            >
              <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${f.enabled ? "left-5" : "left-0.5"}`} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
export { FeatureFlagsPanel as FeatureToggleView };
