"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalAdminRepository } from "@/lib/admin/admin-repository";
import type { UserSession } from "@/lib/admin/types";
import SessionTable from "@/components/admin/SessionTable";

const repository = new LocalAdminRepository();

export default function SessionsPage() {
  const { toast } = useToast();
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [loading, setLoading] = useState(true);
  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  useEffect(() => { loadSessions(); }, []);

  async function loadSessions() {
    try {
      setLoading(true);
      const data = await repository.getSessions(tenantId);
      setSessions(data);
    } catch { toast("Failed to load sessions.", "error"); }
    finally { setLoading(false); }
  }

  async function handleTerminate(sessionId: string) {
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) return;
    await repository.saveSession(tenantId, { ...session, active: false, logoutAt: new Date().toISOString() });
    toast("Session terminated successfully.", "success");
    loadSessions();
  }

  if (loading) return <div className="p-6">Loading sessions…</div>;

  const activeSessions = sessions.filter((s) => s.active);

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Active Sessions" subtitle={`${activeSessions.length} active / ${sessions.length} total login sessions`} />
      <SessionTable sessions={sessions} onTerminate={handleTerminate} />
    </div>
  );
}
