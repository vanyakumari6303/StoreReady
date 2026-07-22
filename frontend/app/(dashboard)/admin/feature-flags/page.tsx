"use client";

import React, { useState, useEffect } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalAdminRepository } from "@/lib/admin/admin-repository";
import type { FeatureFlag } from "@/lib/admin/types";
import FeatureFlagsPanel from "@/components/admin/FeatureFlagsPanel";

const repository = new LocalAdminRepository();

export default function FeatureFlagsPage() {
  const { toast } = useToast();
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const tenantId = typeof window !== "undefined" ? localStorage.getItem("auth_tenant") || "default" : "default";

  useEffect(() => { loadFlags(); }, []);

  async function loadFlags() {
    try {
      setLoading(true);
      const data = await repository.getFeatureFlags(tenantId);
      setFlags(data);
    } catch { toast("Failed to load feature flags.", "error"); }
    finally { setLoading(false); }
  }

  async function handleToggle(key: string, enabled: boolean) {
    const flag = flags.find((f) => f.key === key);
    if (!flag) return;
    await repository.saveFeatureFlag(tenantId, { ...flag, enabled });
    toast(`Feature "${key}" ${enabled ? "enabled" : "disabled"}.`, "success");
    loadFlags();
  }

  if (loading) return <div className="p-6">Loading feature flags…</div>;

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Feature Flags Registry" subtitle={`${flags.filter((f) => f.enabled).length} of ${flags.length} features enabled`} />
      <FeatureFlagsPanel flags={flags} onToggle={handleToggle} />
    </div>
  );
}
