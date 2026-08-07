"use client";

import React from "react";
import { Search } from "lucide-react";

interface Props {
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  typeFilter: string;
  setTypeFilter: (v: string) => void;
}

export default function PromotionFilters({
  searchTerm,
  setSearchTerm,
  statusFilter,
  setStatusFilter,
  typeFilter,
  setTypeFilter,
}: Props) {
  return (
    <div
      className="p-4 rounded-2xl border bg-white border-[#E4E8E3] shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between"
    >
      {/* Search Input */}
      <div className="relative w-full sm:max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9AA0A6]" />
        <input
          type="text"
          placeholder="Search by name, code, category..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9.5 pr-4 py-2.5 rounded-xl border border-[#E4E8E3] bg-[#F7F9F7] text-xs font-semibold text-[#1E1E1E] placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
        />
      </div>

      {/* Filter Selectors */}
      <div className="flex items-center gap-3 w-full sm:w-auto">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-[#E4E8E3] bg-[#F7F9F7] text-xs font-semibold text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
        >
          <option value="all">All Lifecycles</option>
          <option value="draft">Drafts</option>
          <option value="scheduled">Scheduled</option>
          <option value="running">Running</option>
          <option value="paused">Paused</option>
          <option value="expired">Expired</option>
          <option value="archived">Archived</option>
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-[#E4E8E3] bg-[#F7F9F7] text-xs font-semibold text-[#1E1E1E] focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
        >
          <option value="all">All Discount Types</option>
          <option value="percentage">Percentage Off</option>
          <option value="flat">Flat Surcharge Off</option>
          <option value="buy_x_get_y">Buy X Get Y (BOGO)</option>
          <option value="free_shipping">Free Shipping</option>
          <option value="cashback">Store Wallet Cashback</option>
          <option value="loyalty_bonus">Loyalty Boosters</option>
          <option value="store_credit">Store Credit Gift</option>
        </select>
      </div>
    </div>
  );
}
