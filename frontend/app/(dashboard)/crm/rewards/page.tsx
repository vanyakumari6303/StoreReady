"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalCrmRepository } from "@/lib/crm/client-repository";
import type { LoyaltyProfile } from "@/lib/crm/types";
import RewardHistory from "@/components/crm/RewardHistory";

const repository = new LocalCrmRepository();

const mockCrmCustomers = ["cust_1", "cust_2", "cust_3"];

export default function RewardsOverviewPage() {
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<LoyaltyProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProfiles = useCallback(async () => {
    try {
      setLoading(true);
      const data = await Promise.all(
        mockCrmCustomers.map((id) => repository.getProfile(id))
      );
      setProfiles(data);
    } catch {
      toast("Failed to load rewards records.", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  if (loading) {
    return <div className="p-6">Loading rewards history...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Loyalty Rewards History Ledger" subtitle="Customer cashback allocations and welcome rewards" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {profiles.map((p) => (
          <div key={p.customerId} className="space-y-2">
            <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider pl-1">
              {p.customerId === "cust_1" ? "Amit Sharma" : p.customerId === "cust_2" ? "Priya Patel" : "Rohan Das"}
            </h4>
            <RewardHistory transactions={p.ledger} />
          </div>
        ))}
      </div>
    </div>
  );
}
