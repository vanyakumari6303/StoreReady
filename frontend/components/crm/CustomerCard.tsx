"use client";

import React from "react";
import type { LoyaltyProfile } from "@/lib/crm/types";
import { TIER_CONSTANTS } from "@/lib/crm/engine/constants";

interface Props {
  profile: LoyaltyProfile;
  onEdit?: () => void;
}

export default function CustomerCard({ profile, onEdit }: Props) {
  const tier = TIER_CONSTANTS[profile.level];

  return (
    <div
      className="p-5 rounded-2xl border text-white space-y-4 font-sans relative overflow-hidden shadow-xl"
      style={{
        background: `linear-gradient(135deg, ${tier.color}dd, ${tier.color})`,
        borderColor: `${tier.color}50`,
      }}
    >
      <div className="absolute top-0 right-0 text-7xl translate-x-4 -translate-y-4 opacity-15 select-none font-black">
        ★
      </div>

      <div className="flex items-start justify-between">
        <div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 text-white font-bold uppercase tracking-wider">
            {tier.label}
          </span>
          <h3 className="text-lg font-black mt-2 tracking-tight">Active loyalty Pass</h3>
        </div>
        {onEdit && (
          <button onClick={onEdit} className="text-xs bg-white/20 hover:bg-white/30 text-white px-2.5 py-1 rounded-lg">
            Edit Profile
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 pt-2">
        <div>
          <div className="text-[10px] text-white/70 uppercase font-semibold">Reward Points</div>
          <div className="text-xl font-extrabold">{profile.points} PTS</div>
        </div>
        <div>
          <div className="text-[10px] text-white/70 uppercase font-semibold">Wallet Credit</div>
          <div className="text-xl font-extrabold">₹{profile.walletBalance.toLocaleString()}</div>
        </div>
      </div>

      <div className="text-xs text-white/80 pt-2 border-t border-white/20 italic">
        {tier.description}
      </div>
    </div>
  );
}
