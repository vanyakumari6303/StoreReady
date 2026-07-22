"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { PageHeader, useToast } from "@/components/ui";
import PromotionWizard from "@/components/promotions/PromotionWizard";

export default function CreatePromotionPage() {
  const router = useRouter();
  const { tenantId } = useAuth();
  const { toast } = useToast();

  const handleSuccess = (msg: string) => {
    toast(msg, "success");
    router.push("/promotions");
  };

  const handleCancel = () => {
    router.push("/promotions");
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title="Configure New Promotion"
        subtitle="Step-by-step setup for setting up retail percentages discounts, BOGO campaigns, or customer loyalty boosts."
      />
      {tenantId && (
        <PromotionWizard
          tenantId={tenantId}
          onSuccess={handleSuccess}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
}
