"use client";

import React, { useState } from "react";
import { PageHeader } from "@/components/ui";
import ReportBuilder from "@/components/reporting/ReportBuilder";
import ReportPreview from "@/components/reporting/ReportPreview";

export interface ReportConfig {
  metric: string;
}

export default function ExecutiveCustomReportPage() {
  const [config, setConfig] = useState<ReportConfig | null>(null);

  function handleQueryGenerate(queryConfig: ReportConfig) {
    setConfig(queryConfig);
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Custom Query builder" subtitle="Create dynamic reports across modules" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ReportBuilder onGenerate={handleQueryGenerate} />
        <ReportPreview config={config} />
      </div>
    </div>
  );
}
