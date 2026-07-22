"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalAdminRepository } from "@/lib/admin/admin-repository";
import type { ApiKey } from "@/lib/admin/types";
import { generateId } from "@/lib/admin/engine/helpers";
import ApiKeysTable from "@/components/admin/ApiKeysTable";

const repository = new LocalAdminRepository();

export default function ApiKeysPage() {
  const { toast } = useToast();
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  useEffect(() => { loadKeys(); }, []);

  async function loadKeys() {
    try {
      setLoading(true);
      const data = await repository.getApiKeys(tenantId);
      setKeys(data);
    } catch { toast("Failed to load API keys.", "error"); }
    finally { setLoading(false); }
  }

  async function handleProvision() {
    if (!newName.trim()) return;
    const key: ApiKey = {
      id: generateId("apikey"),
      tenantId,
      name: newName.trim(),
      key: `sr_live_${generateId("k")}${generateId("k")}`,
      scopes: ["sales:read", "inventory:read", "reporting:read"],
      active: true,
      createdBy: "admin",
      usageCount: 0,
      allowedIPs: [],
    };
    await repository.saveApiKey(tenantId, key);
    toast("API key provisioned.", "success");
    setNewName("");
    loadKeys();
  }

  async function handleRevoke(keyId: string) {
    const key = keys.find((k) => k.id === keyId);
    if (!key) return;
    await repository.saveApiKey(tenantId, { ...key, active: false });
    toast("API key revoked.", "success");
    loadKeys();
  }

  if (loading) return <div className="p-6">Loading API keys…</div>;

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="API Keys Management" subtitle={`${keys.filter((k) => k.active).length} active credentials`} />
      <div className="flex gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New API key name…"
          className="px-3 py-2 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm flex-1 max-w-xs"
        />
        <button onClick={handleProvision} className="px-4 py-2 bg-indigo-650 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700">
          Provision Key
        </button>
      </div>
      <ApiKeysTable keys={keys} onRevoke={handleRevoke} />
    </div>
  );
}
