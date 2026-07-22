"use client";

import React from "react";
import { PromotionRules } from "@/lib/promotions/types";
import { ALL_CATEGORIES } from "@/lib/store-templates/categories";

interface Props {
  rules: PromotionRules;
  onChange: (rules: PromotionRules) => void;
}

export default function PromotionRulesEditor({ rules, onChange }: Props) {
  const updateRuleField = (field: keyof PromotionRules, value: any) => {
    onChange({
      ...rules,
      [field]: value,
    });
  };

  const toggleCategory = (cat: string) => {
    const current = rules.targetCategories || [];
    const next = current.includes(cat)
      ? current.filter((c) => c !== cat)
      : [...current, cat];
    updateRuleField("targetCategories", next);
  };

  const toggleTier = (tier: string) => {
    const current = rules.targetLoyaltyTiers || [];
    const next = current.includes(tier)
      ? current.filter((t) => t !== tier)
      : [...current, tier];
    updateRuleField("targetLoyaltyTiers", next);
  };

  return (
    <div className="space-y-4 text-xs font-semibold text-zinc-700 dark:text-zinc-350">
      {/* Min Purchase & Max Purchase */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="block text-[10px] font-black uppercase text-zinc-400">
            Minimum Order Total (₹)
          </label>
          <input
            type="number"
            value={rules.minPurchaseAmount || ""}
            onChange={(e) => updateRuleField("minPurchaseAmount", parseFloat(e.target.value) || undefined)}
            placeholder="e.g. 1500"
            className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-[10px] font-black uppercase text-zinc-400">
            Minimum Match Quantity
          </label>
          <input
            type="number"
            value={rules.minQuantity || ""}
            onChange={(e) => updateRuleField("minQuantity", parseInt(e.target.value, 10) || undefined)}
            placeholder="e.g. 3"
            className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
          />
        </div>
      </div>

      {/* Target Loyalty Tiers */}
      <div className="space-y-2">
        <label className="block text-[10px] font-black uppercase text-zinc-400">
          Target Loyalty Tiers
        </label>
        <div className="flex flex-wrap gap-2">
          {["bronze", "silver", "gold", "platinum", "diamond"].map((tier) => {
            const isChecked = (rules.targetLoyaltyTiers || []).includes(tier);
            return (
              <button
                key={tier}
                type="button"
                onClick={() => toggleTier(tier)}
                className={`px-3 py-1.5 rounded-full border text-[10px] font-black uppercase tracking-wider transition-colors ${
                  isChecked
                    ? "bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/20"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:bg-zinc-50"
                }`}
              >
                {tier}
              </button>
            );
          })}
        </div>
      </div>

      {/* Target Product Categories */}
      <div className="space-y-2">
        <label className="block text-[10px] font-black uppercase text-zinc-400">
          Target Catalog Categories
        </label>
        <div className="h-32 overflow-y-auto p-3 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50/10 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {ALL_CATEGORIES.map((cat) => {
            const isChecked = (rules.targetCategories || []).includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => toggleCategory(cat)}
                className={`px-2 py-1 rounded text-left flex items-center gap-1.5 text-[10px] ${
                  isChecked
                    ? "bg-indigo-50/50 text-indigo-600 font-extrabold dark:bg-indigo-950/20"
                    : "text-zinc-500 hover:bg-zinc-100/50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => {}}
                  className="rounded border-zinc-300 pointer-events-none"
                />
                <span className="truncate">{cat}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Customer order type flags */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-zinc-800 dark:text-zinc-350">
          <input
            type="checkbox"
            checked={rules.onlyFirstOrder || false}
            onChange={(e) => updateRuleField("onlyFirstOrder", e.target.checked)}
            className="rounded border-zinc-300 text-indigo-600"
          />
          <span>New Customer Registration Only</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-zinc-800 dark:text-zinc-350">
          <input
            type="checkbox"
            checked={rules.birthdayMonthCheck || false}
            onChange={(e) => updateRuleField("birthdayMonthCheck", e.target.checked)}
            className="rounded border-zinc-300 text-indigo-600"
          />
          <span>Birthday Month Validation Rule</span>
        </label>
      </div>
    </div>
  );
}
