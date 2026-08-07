"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, StatCard, useToast } from "@/components/ui";
import { LocalCrmRepository } from "@/lib/crm/client-repository";
import { createCrmEngine } from "@/lib/crm/crm-engine";
import type { LoyaltyProfile, CustomerCLV } from "@/lib/crm/types";
import CustomerAnalytics from "@/components/crm/CustomerAnalytics";
import Link from "next/link";

const repository = new LocalCrmRepository();
const engine = createCrmEngine({ repository });

// Default mock customer lists for dashboard display
const mockCrmCustomers = [
  { id: "cust_1", name: "Amit Sharma" },
  { id: "cust_2", name: "Priya Patel" },
  { id: "cust_3", name: "Rohan Das" },
];

export default function CrmOverviewPage() {
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<LoyaltyProfile[]>([]);
  const [clvs, setClvs] = useState<CustomerCLV[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const profileList = await Promise.all(
        mockCrmCustomers.map((c) => repository.getProfile(c.id))
      );
      const clvList = await Promise.all(
        mockCrmCustomers.map((c) => engine.calculateCLV(c.id))
      );
      setProfiles(profileList);
      setClvs(clvList);
    } catch {
      toast("Failed to load CRM dashboard metrics data.", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
    const unsub = repository.subscribe(loadData);
    return unsub;
  }, [loadData]);

  const subPages = [
    { title: "Customers Directory", desc: "Manage member profiles and customer 360 views", href: "/crm/customers", icon: "👥" },
    { title: "Wallet Ledger", desc: "View wallet credits balances and transactions history", href: "/crm/wallet", icon: "🪙" },
    { title: "Loyalty Tier milestones", desc: "Configure Silver, Gold, Platinum rewards rules", href: "/crm/loyalty", icon: "🏆" },
    { title: "Points Rewards", desc: "Points redemptions and cashbacks logs", href: "/crm/rewards", icon: "💎" },
    { title: "RFM Segments", desc: "VIP, At Risk, and Dormant buyer tags lists", href: "/crm/segments", icon: "📊" },
    { title: "CRM Analytics", desc: "Customer lifetime values and purchase frequencies", href: "/crm/analytics", icon: "📈" },
  ];

  if (loading) {
    return <div className="p-6">Loading CRM dashboard...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="CRM & Loyalty platform" subtitle="Customer profiles directories, loyalty programs, wallet balances" />

      {/* Analytics KPIs */}
      <CustomerAnalytics profiles={profiles} clvs={clvs} />

      {/* Sub Modules links */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {subPages.map((page) => (
          <Link
            key={page.title}
            href={page.href}
            className="p-5 rounded-2xl border border-[#E4E8E3] bg-white hover:border-[#345C32] hover:shadow-md transition-all group"
          >
            <div className="text-2xl mb-2">{page.icon}</div>
            <h4 className="text-sm font-extrabold text-[#1E1E1E] group-hover:text-[#345C32] transition-colors">{page.title}</h4>
            <p className="text-xs text-[#5F6368] font-semibold mt-1 leading-relaxed">{page.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
