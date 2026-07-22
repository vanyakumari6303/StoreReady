"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalCrmRepository } from "@/lib/crm/client-repository";
import { createCrmEngine } from "@/lib/crm/crm-engine";
import type { LoyaltyProfile, CustomerCLV, ProductRecommendation } from "@/lib/crm/types";
import CustomerProfile from "@/components/crm/CustomerProfile";

const repository = new LocalCrmRepository();
const engine = createCrmEngine({ repository });

// Default mapping mock names
const names: Record<string, string> = {
  cust_1: "Amit Sharma",
  cust_2: "Priya Patel",
  cust_3: "Rohan Das",
};

interface PageProps {
  params: Promise<{ id: string }> | { id: string };
}

export default function CustomerProfilePage({ params }: PageProps) {
  const { toast } = useToast();
  
  // Resolve params safely (supporting React 19 Promise specs)
  const resolvedParams = React.use(Promise.resolve(params));
  const id = resolvedParams.id;

  const [profile, setProfile] = useState<LoyaltyProfile | null>(null);
  const [clv, setClv] = useState<CustomerCLV | null>(null);
  const [recs, setRecs] = useState<ProductRecommendation[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProfileDetails = useCallback(async () => {
    try {
      setLoading(true);
      const [profData, clvData, recsData] = await Promise.all([
        repository.getProfile(id),
        engine.calculateCLV(id),
        engine.generateRecommendations(id),
      ]);
      setProfile(profData);
      setClv(clvData);
      setRecs(recsData);
    } catch {
      toast("Failed to load customer profile details.", "error");
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadProfileDetails();
    const unsub = repository.subscribe(loadProfileDetails);
    return unsub;
  }, [id, loadProfileDetails]);

  if (loading || !profile || !clv) {
    return <div className="p-6">Loading customer 360 profile...</div>;
  }

  const name = names[id] || "Guest Customer";

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title={`${name} — 360 profile`} subtitle={`CRM Account ID: ${id}`} />
      <CustomerProfile profile={profile} clv={clv} recommendations={recs} />
    </div>
  );
}
