"use client";

import React, { useState, useEffect, useRef } from "react";
import { Customer } from "@/types/api";

interface Props {
  onSelect: (customer: Customer | null) => void;
  selectedCustomer: Customer | null;
}

export default function CustomerSelector({ onSelect, selectedCustomer }: Props) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Mock customer registers for selection demo
  const mockCustomers: Customer[] = [
    { id: "cust_1", name: "Amit Sharma", email: "amit.sharma@example.com", phone: "9876543210", tenant_id: "default", is_active: true, created_at: "", updated_at: "" },
    { id: "cust_2", name: "Priya Patel", email: "priya.patel@example.com", phone: "8765432109", tenant_id: "default", is_active: true, created_at: "", updated_at: "" },
    { id: "cust_3", name: "Rohan Das", email: "rohan.das@example.com", phone: "7654321098", tenant_id: "default", is_active: true, created_at: "", updated_at: "" },
  ];

  const filtered = mockCustomers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.phone || "").includes(searchTerm)
  );

  useEffect(() => {
    function handleGlobalKeys(e: KeyboardEvent) {
      if (e.key === "F4") {
        e.preventDefault();
        setIsOpen(true);
      }
    }
    window.addEventListener("keydown", handleGlobalKeys);
    return () => window.removeEventListener("keydown", handleGlobalKeys);
  }, []);

  return (
    <div className="relative font-sans" ref={dropdownRef}>
      <div className="flex gap-2">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex-1 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm text-left flex justify-between items-center"
        >
          <span>👤 {selectedCustomer ? selectedCustomer.name : "Guest Customer (F4)"}</span>
          <span className="text-xs text-zinc-400">▼</span>
        </button>
        {selectedCustomer && (
          <button
            onClick={() => onSelect(null)}
            className="px-3 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 text-zinc-650 dark:text-zinc-300 rounded-xl text-xs font-semibold"
          >
            Clear
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl z-30 p-3 space-y-2">
          <input
            type="text"
            placeholder="Filter customers by name or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs focus:outline-none"
          />
          <div className="max-h-40 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
            {filtered.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  onSelect(c);
                  setIsOpen(false);
                }}
                className="w-full px-3 py-2 text-left hover:bg-zinc-50 dark:hover:bg-zinc-850/30 text-xs"
              >
                <div className="font-semibold text-zinc-900 dark:text-zinc-50">{c.name}</div>
                <div className="text-zinc-400">{c.phone}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
