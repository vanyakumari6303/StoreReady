"use client";

import React, { useState, useEffect } from "react";
import { Search, Mail, Phone, MapPin, UserCheck, Plus, AlertTriangle, RefreshCw } from "lucide-react";
import { fetchCustomers } from "@/lib/api/customers";
import { Customer } from "@/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function CustomersPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCustomers();
      setCustomers(data);
    } catch (err: unknown) {
      console.error(err);
      const e = err as { response?: { data?: { detail?: string } }; message?: string };
      setError(
        e.response?.data?.detail ||
        e.message ||
        "Failed to load customers from the backend API."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredCustomers = customers.filter((customer) =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (customer.email || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <LoadingSpinner size="lg" />
        <p className="text-sm text-zinc-500 font-medium">Loading customers from backend database...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 rounded-2xl border border-rose-100 dark:border-rose-950/20 bg-rose-50/30 dark:bg-rose-950/5 max-w-2xl mx-auto space-y-6 text-center">
        <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-sm">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-bold text-zinc-900 dark:text-white">API Connection Failure</h3>
          <p className="text-sm text-zinc-650 dark:text-zinc-400 leading-relaxed">
            {error}
          </p>
          <p className="text-xs text-zinc-400 dark:text-zinc-500">
            Please check your credentials in the header connection panel.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 rounded-xl text-sm font-semibold transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Customer Directory
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium">
            Manage your registered customer accounts, view their profiles, and status summaries.
          </p>
        </div>
        <button className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-lg shadow-indigo-600/10 transition-colors">
          <Plus className="w-4 h-4" /> Add Customer
        </button>
      </div>

      {/* Control Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center p-4 rounded-xl border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-900">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 dark:text-zinc-500" />
          <input
            type="text"
            placeholder="Search customers by name/email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20 text-sm"
          />
        </div>
      </div>

      {/* Grid of Customers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCustomers.length > 0 ? (
          filteredCustomers.map((customer) => (
            <div
              key={customer.id}
              className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-900 hover:shadow-lg transition-shadow duration-300 relative group"
            >
              {/* Active Badge */}
              <span className={`absolute top-6 right-6 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                customer.is_active
                  ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400"
                  : "bg-zinc-105 dark:bg-zinc-800 text-zinc-400"
              }`}>
                <UserCheck className="w-3.5 h-3.5" />
                {customer.is_active ? "Active" : "Inactive"}
              </span>

              {/* Avatar & Info */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-extrabold flex items-center justify-center text-lg">
                    {customer.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold text-zinc-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {customer.name}
                    </h3>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500 font-medium" title={customer.id}>
                      ID: {customer.id.substring(0, 8)}...
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-sm text-zinc-650 dark:text-zinc-455">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                    <span className="truncate">{customer.email || "No email provided"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                    <span>{customer.phone || "No phone provided"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                    <span className="truncate">{customer.address || "No address listed"}</span>
                  </div>
                </div>

                {/* Date info footer */}
                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 text-xxs text-zinc-400 font-medium">
                  Registered: {new Date(customer.created_at).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full py-12 text-center text-zinc-500 dark:text-zinc-400">
            No customers found in live backend.
          </div>
        )}
      </div>
    </div>
  );
}
