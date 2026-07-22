"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalCrmRepository } from "@/lib/crm/client-repository";
import { createCrmEngine } from "@/lib/crm/crm-engine";
import type { LoyaltyProfile, CustomerCLV } from "@/lib/crm/types";
import LoyaltyCard from "@/components/crm/LoyaltyCard";

const repository = new LocalCrmRepository();
const engine = createCrmEngine({ repository });

const mockCrmCustomers = ["cust_1", "cust_2", "cust_3"];

export default function LoyaltyOverviewPage() {
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<LoyaltyProfile[]>([]);
  const [clvs, setClvs] = useState<CustomerCLV[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [p, c] = await Promise.all([
        Promise.all(mockCrmCustomers.map((id) => repository.getProfile(id))),
        Promise.all(mockCrmCustomers.map((id) => engine.calculateCLV(id))),
      ]);
      setProfiles(p);
      setClvs(c);
    } catch {
      toast("Failed to load loyalty tier matrices.", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return <div className="p-6">Loading loyalty milestones...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Loyalty Tiers Milestones" subtitle="Bronze, Silver, Gold, Platinum, Diamond programs progress" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {profiles.map((p, idx) => (
          <div key={p.customerId} className="space-y-2">
            <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider pl-1">
              {p.customerId === "cust_1" ? "Amit Sharma" : p.customerId === "cust_2" ? "Priya Patel" : "Rohan Das"}
            </h4>
            {clvs[idx] && <LoyaltyCard points={p.points} clv={clvs[idx]} />}
          </div>
        ))}
      </div>
    </div>
  );
}
