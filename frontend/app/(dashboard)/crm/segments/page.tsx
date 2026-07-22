"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalCrmRepository } from "@/lib/crm/client-repository";
import type { LoyaltyProfile } from "@/lib/crm/types";
import SegmentBadge from "@/components/crm/SegmentBadge";

const repository = new LocalCrmRepository();

const mockCrmCustomers = ["cust_1", "cust_2", "cust_3"];

export default function SegmentsOverviewPage() {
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
      toast("Failed to load customer segments.", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  if (loading) {
    return <div className="p-6">Loading segments overview...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="RFM Customer Tag Segments" subtitle="RFM Tag classifications calculated dynamically" />
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider text-left border-b border-zinc-200 dark:border-zinc-800">
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">CRM Level</th>
              <th className="px-4 py-3">Active Tag Segments</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-850">
            {profiles.map((p) => (
              <tr key={p.customerId}>
                <td className="px-4 py-3 font-semibold text-zinc-800 dark:text-zinc-100">
                  {p.customerId === "cust_1" ? "Amit Sharma" : p.customerId === "cust_2" ? "Priya Patel" : "Rohan Das"}
                </td>
                <td className="px-4 py-3 text-xs uppercase font-bold text-zinc-500">{p.level}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {p.tags.map((tag) => <SegmentBadge key={tag} segment={tag} />)}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
