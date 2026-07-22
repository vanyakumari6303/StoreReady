"use client";

import React from "react";
import { PageHeader } from "@/components/ui";
import OperationalDashboard from "@/components/admin/OperationalDashboard";

export default function OperationalPage() {
  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader
        title="Operations Center"
        subtitle="Health monitoring, telemetry, licensing & approval workflows"
      />
      <OperationalDashboard />
    </div>
  );
}
