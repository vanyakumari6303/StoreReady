"use client";

import React from "react";
import type { UserSession } from "@/lib/admin/types";

interface Props {
  sessions: UserSession[];
  onTerminate: (sessionId: string) => void;
}

export default function SessionTable({ sessions, onTerminate }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-sans">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider text-left border-b border-zinc-200 dark:border-zinc-800">
            <th className="px-4 py-3">Session ID</th>
            <th className="px-4 py-3">User ID</th>
            <th className="px-4 py-3">Device / Browser</th>
            <th className="px-4 py-3">IP Address</th>
            <th className="px-4 py-3">Login Time</th>
            <th className="px-4 py-3 text-right">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {sessions.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-4 py-10 text-center text-zinc-400">
                No active sessions recorded.
              </td>
            </tr>
          ) : (
            sessions.map((s) => (
              <tr key={s.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30">
                <td className="px-4 py-3 font-mono text-xs text-indigo-650 dark:text-indigo-400">{s.id}</td>
                <td className="px-4 py-3 font-mono text-zinc-500">{s.userId}</td>
                <td className="px-4 py-3 text-zinc-650">{s.device} / {s.browser}</td>
                <td className="px-4 py-3 font-mono text-zinc-500">{s.ipAddress}</td>
                <td className="px-4 py-3 text-zinc-500 text-xs">{new Date(s.loginAt).toLocaleString()}</td>
                <td className="px-4 py-3 text-right">
                  {s.active ? (
                    <button
                      onClick={() => onTerminate(s.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-650 hover:bg-red-100"
                    >
                      Terminate
                    </button>
                  ) : (
                    <span className="text-xs text-zinc-400 font-semibold">Expired</span>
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
export { SessionTable as SessionsListView };
