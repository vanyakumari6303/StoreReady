"use client";

import React from "react";
import { PageHeader } from "@/components/ui";
import SecurityDashboard from "@/components/admin/SecurityDashboard";

export default function SecurityAdminPage() {
  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader
        title="Security Platform"
        subtitle="Incident management, secret vault, and rate-limiting controls"
      />
      <SecurityDashboard />
    </div>
  );
}
