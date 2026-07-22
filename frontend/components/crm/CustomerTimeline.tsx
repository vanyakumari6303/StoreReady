"use client";

import React from "react";
import type { ActivityEvent } from "@/lib/crm/types";

interface Props {
  activities: ActivityEvent[];
}

export default function CustomerTimeline({ activities }: Props) {
  return (
    <div className="space-y-4 font-sans">
      <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Activity Timeline</h3>
      <div className="relative pl-6 space-y-4">
        {/* Timeline line */}
        <div className="absolute left-2.5 top-2 bottom-2 w-0.5 bg-zinc-200 dark:bg-zinc-800" />

        {activities.length === 0 ? (
          <div className="text-xs text-zinc-400 italic pl-1">No activities logged yet.</div>
        ) : (
          activities.map((a) => (
            <div key={a.id} className="relative flex items-start gap-3">
              {/* Dot */}
              <div className="absolute -left-5 top-1.5 w-2 h-2 rounded-full bg-indigo-500 ring-4 ring-white dark:ring-zinc-950" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-zinc-800 dark:text-zinc-200">{a.type.replace(/_/g, " ")}</span>
                  <span className="text-[10px] text-zinc-400">{new Date(a.timestamp).toLocaleString()}</span>
                </div>
                {a.metadata && (
                  <div className="text-xs text-zinc-500 mt-0.5">
                    {(a.metadata.reason as string) || (a.metadata.title as string) || JSON.stringify(a.metadata)}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
