"use client";

import React from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { PageHeader } from "@/components/ui";
import PromotionSimulator from "@/components/promotions/PromotionSimulator";

export default function PromotionsSimulatorPage() {
  const { tenantId } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fulfillment Checkout Simulator Sandbox"
        subtitle="Simulate shopping carts, apply discount coupons, check customer tiers matching, and audit receipt traces."
      />
      {tenantId && <PromotionSimulator tenantId={tenantId} />}
    </div>
  );
}
