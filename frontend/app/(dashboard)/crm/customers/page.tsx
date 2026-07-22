"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PageHeader, useToast } from "@/components/ui";
import { LocalCrmRepository } from "@/lib/crm/client-repository";
import type { Customer } from "@/types/api";
import CustomerTable from "@/components/crm/CustomerTable";
import { useRouter } from "next/navigation";

const repository = new LocalCrmRepository();

export default function CustomersPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  // Default simulated members list
  const mockCrmCustomersList: Customer[] = [
    { id: "cust_1", name: "Amit Sharma", email: "amit.sharma@example.com", phone: "9876543210", tenant_id: "default", is_active: true, created_at: "", updated_at: "" },
    { id: "cust_2", name: "Priya Patel", email: "priya.patel@example.com", phone: "8765432109", tenant_id: "default", is_active: true, created_at: "", updated_at: "" },
    { id: "cust_3", name: "Rohan Das", email: "rohan.das@example.com", phone: "7654321098", tenant_id: "default", is_active: true, created_at: "", updated_at: "" },
  ];

  const loadCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setCustomers(mockCrmCustomersList);
    } catch {
      toast("Failed to load customer profiles.", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  function handleSelectCustomer(c: Customer) {
    router.push(`/crm/customers/${c.id}`);
  }

  if (loading) {
    return <div className="p-6">Loading directory...</div>;
  }

  return (
    <div className="p-6 space-y-6 font-sans">
      <PageHeader title="Customer Directory" subtitle="Manage retail buyer profiles" />
      <CustomerTable customers={customers} onSelect={handleSelectCustomer} />
    </div>
  );
}
