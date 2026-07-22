"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { createPromotionEngine } from "@/lib/promotions/promotion-engine";
import { PromotionAnalyticsResult } from "@/lib/promotions/types";
import { PageHeader, useToast } from "@/components/ui";
import dynamic from "next/dynamic";
import LoadingSpinner from "@/components/LoadingSpinner";
const PromotionAnalytics = dynamic(() => import("@/components/promotions/PromotionAnalytics"), {
  ssr: false,
  loading: () => <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
});

export default function PromotionsAnalyticsPage() {
  const { tenantId } = useAuth();
  const { toast } = useToast();
  const [analytics, setAnalytics] = useState<PromotionAnalyticsResult | null>(null);
  const [loading, setLoading] = useState(true);

  const engine = React.useMemo(() => createPromotionEngine(), []);

  useEffect(() => {
    const loadStats = async () => {
      if (!tenantId) return;
      try {
        const stats = await engine.calculateAnalytics("30d", tenantId);
        setAnalytics(stats);
      } catch {
        toast("Failed to load campaign analytics.", "error");
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, [tenantId]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Promotions Yield & ROI Analytics"
        subtitle="Review influenced gross sales revenue, coupon redemption rates, and cost outcomes metrics."
      />
      {loading ? (
        <div className="text-center p-12 text-zinc-400">Syncing analytics database...</div>
      ) : (
        analytics && <PromotionAnalytics analytics={analytics} />
      )}
    </div>
  );
}
