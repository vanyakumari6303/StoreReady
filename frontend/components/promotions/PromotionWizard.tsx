"use client";

import React, { useState, useEffect, useMemo } from "react";
import { ArrowLeft, ArrowRight, Save, Wand2 } from "lucide-react";
import { Promotion, PromotionStatus, PromotionType, PromotionCategory, PromotionScope } from "@/lib/promotions/types";
import { PROMOTION_PRESETS, PROMOTION_TYPES, PROMOTION_CATEGORIES } from "@/lib/promotions/engine/constants";
import { generateId, generateRandomCode } from "@/lib/promotions/engine/helpers";
import { LocalPromotionRepository } from "@/lib/promotions/promotion-repository";
import { checkOverlap } from "@/lib/promotions/engine/validators";
import PromotionRulesEditor from "./PromotionRulesEditor";
import { useToast } from "../ui";

interface Props {
  tenantId: string;
  onSuccess: (msg: string) => void;
  onCancel: () => void;
}

export default function PromotionWizard({ tenantId, onSuccess, onCancel }: Props) {
  const [step, setStep] = useState(1);
  const { toast } = useToast();
  const repo = React.useMemo(() => new LocalPromotionRepository(), []);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  // Form State
  const [name, setName] = useState("");
  const [category, setCategory] = useState<PromotionCategory>("SEASONAL");
  const [type, setType] = useState<PromotionType>("percentage");
  const [scope, setScope] = useState<PromotionScope>("order");
  const [value, setValue] = useState(10);
  const [priority, setPriority] = useState(3);
  const [isCoupon, setIsCoupon] = useState(false);
  const [code, setCode] = useState("");

  // Rules, Schedule, Limits
  const [rules, setRules] = useState<any>({
    minPurchaseAmount: undefined,
    maxPurchaseAmount: undefined,
    minQuantity: undefined,
    onlyFirstOrder: false,
    targetLoyaltyTiers: [],
    targetCategories: [],
    birthdayMonthCheck: false,
  });

  const [schedule, setSchedule] = useState<any>({
    startDate: new Date().toISOString().split("T")[0],
    endDate: "",
    startTime: undefined,
    endTime: undefined,
    weekdaysOnly: false,
    weekendsOnly: false,
    festivalCampaign: false,
    happyHour: false,
  });

  // Initialize default endDate (30 days from now) on mount
  useEffect(() => {
    const end = new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    setSchedule((prev: any) => ({ ...prev, endDate: end }));
  }, [now]);

  const [limits, setLimits] = useState<any>({
    globalUsageLimit: undefined,
    perCustomerLimit: undefined,
    perDayLimit: undefined,
  });

  const handleApplyPreset = (preset: Partial<Promotion>) => {
    setName(preset.name || "");
    setCategory(preset.category || "SEASONAL");
    setType(preset.type || "percentage");
    setScope(preset.scope || "order");
    setValue(preset.value || 10);
    setPriority(preset.priority || 3);
    setIsCoupon(preset.isCoupon || false);
    setCode(preset.code || "");
    
    if (preset.rules) setRules({ ...rules, ...preset.rules });
    if (preset.schedule) setSchedule({ ...schedule, ...preset.schedule });
    if (preset.limits) setLimits({ ...limits, ...preset.limits });

    toast(`Applied template: "${preset.name}"`, "success");
    setStep(2); // Skip straight to target mapping details
  };

  const handleGenerateCode = () => {
    const prefix = name ? name.substring(0, 4).toUpperCase() : "SR";
    const generated = generateRandomCode(prefix, 6);
    setCode(generated);
    toast(`Generated coupon code: ${generated}`, "success");
  };

  const handleNext = () => {
    // Basic step validations
    if (step === 1 && !name.trim()) {
      toast("Please provide a name for this promotion.", "warning");
      return;
    }
    if (step === 1 && isCoupon && !code.trim()) {
      toast("Please specify a coupon code or click generate.", "warning");
      return;
    }
    setStep((prev) => Math.min(prev + 1, 7));
  };

  const handlePrev = () => {
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSave = async () => {
    try {
      const newPromo: Promotion = {
        id: generateId(isCoupon ? "coupon" : "promo"),
        tenantId,
        version: 1,
        priority,
        status: "running", // Immediately active if schedule permits
        category,
        type,
        scope,
        value,
        rules,
        schedule,
        limits,
        name,
        isCoupon,
        code: isCoupon ? code.trim().toUpperCase() : undefined,
        timesRedeemed: 0,
        source: "LOCAL",
        syncStatus: "pending",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Check conflict overlap
      const existing = await repo.getAll(tenantId);
      const overlapPromo = checkOverlap(newPromo, existing);
      if (overlapPromo) {
        toast(`⚠ Conflict Warning: Overlaps with coupon code "${overlapPromo.code}" or ID ${overlapPromo.id}`, "error");
        return;
      }

      await repo.save(tenantId, newPromo);
      onSuccess(`Campaign "${name}" configured successfully!`);
    } catch (e: any) {
      toast(e.message || "Failed to save promotion.", "error");
    }
  };

  return (
    <div className="space-y-6">
      {/* Wizard Header Progress tracker */}
      <div className="flex justify-between items-center bg-zinc-50 dark:bg-zinc-950 p-4 border rounded-xl">
        {Array.from({ length: 7 }).map((_, i) => {
          const stepNum = i + 1;
          const isActive = step === stepNum;
          const isCompleted = step > stepNum;

          return (
            <div key={stepNum} className="flex items-center gap-2">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ${
                  isActive
                    ? "bg-indigo-650 text-white"
                    : isCompleted
                    ? "bg-emerald-500 text-white"
                    : "bg-zinc-200 dark:bg-zinc-800 text-zinc-500"
                }`}
              >
                {stepNum}
              </span>
              <span className="hidden md:inline text-[9px] font-bold uppercase tracking-wider text-zinc-500">
                {stepNum === 1
                  ? "Type"
                  : stepNum === 2
                  ? "Target"
                  : stepNum === 3
                  ? "Rules"
                  : stepNum === 4
                  ? "Schedule"
                  : stepNum === 5
                  ? "Limits"
                  : stepNum === 6
                  ? "Preview"
                  : "Save"}
              </span>
              {stepNum < 7 && <span className="hidden md:inline text-zinc-300">➔</span>}
            </div>
          );
        })}
      </div>

      {/* Step Renderings */}
      <div className="p-6 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 min-h-[300px]">
        {/* Step 1: Promotion Type & Presets */}
        {step === 1 && (
          <div className="space-y-5">
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white uppercase tracking-wider border-b pb-2">
              Step 1: Campaign Presets & Basic Config
            </h3>
            
            {/* Quick Templates Selection */}
            <div className="space-y-2">
              <label className="block text-[10px] font-black uppercase text-zinc-400">
                Select Predefined Campaign Presets
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                {PROMOTION_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="p-3 border rounded-xl text-left bg-zinc-50/30 hover:bg-indigo-50/10 dark:bg-zinc-950/20 border-zinc-200 dark:border-zinc-800 text-xs transition-all hover:border-indigo-200"
                  >
                    <span className="font-extrabold text-zinc-900 dark:text-zinc-100 block">{preset.name}</span>
                    <span className="text-[10px] text-zinc-450 mt-1 block uppercase">{preset.category}Preset</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Input */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-zinc-150">
              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase text-zinc-400">
                  Promotion Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Clearance Monsoon Sale"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase text-zinc-400">
                  Campaign Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PromotionCategory)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
                >
                  {PROMOTION_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Coupon Toggle code generator */}
            <div className="p-4 border rounded-xl bg-zinc-50/30 flex justify-between items-center text-xs">
              <div className="space-y-1">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-zinc-800 dark:text-zinc-200">
                  <input
                    type="checkbox"
                    checked={isCoupon}
                    onChange={(e) => setIsCoupon(e.target.checked)}
                    className="rounded border-zinc-300 text-indigo-650 w-4 h-4"
                  />
                  <span>Require Coupon Code for checkout redemption</span>
                </label>
                <p className="text-[10px] text-zinc-400 leading-normal">
                  Coupon promotions require shopper to explicitly apply a checkout text token.
                </p>
              </div>

              {isCoupon && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="SAVE50"
                    className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-mono font-bold text-center w-32 focus:outline-none uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateCode}
                    className="p-2 border rounded-xl bg-white dark:bg-zinc-900 hover:bg-zinc-50"
                    title="Generate code"
                  >
                    <Wand2 className="w-4 h-4 text-indigo-500" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 2: Target & Scope */}
        {step === 2 && (
          <div className="space-y-5">
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white uppercase tracking-wider border-b pb-2">
              Step 2: Discount Scope & Value Matrix
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase text-zinc-400">
                  Discount Math Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as PromotionType)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
                >
                  {PROMOTION_TYPES.map((t) => (
                    <option key={t.type} value={t.type}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase text-zinc-400">
                  Discount Value (₹ / %)
                </label>
                <input
                  type="number"
                  value={value}
                  onChange={(e) => setValue(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase text-zinc-400">
                  Priority level (ASC, Lower=1st)
                </label>
                <input
                  type="number"
                  value={priority}
                  onChange={(e) => setPriority(parseInt(e.target.value, 10) || 3)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1 pt-3">
              <label className="block text-[10px] font-black uppercase text-zinc-400">
                Discount Scope Target Scope
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { value: "order", label: "Entire Order Checkout" },
                  { value: "category", label: "Specific Product Categories" },
                  { value: "product", label: "Specific Products Stack" },
                  { value: "loyalty_tier", label: "Target Loyalty Tier Level" },
                ].map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setScope(s.value as PromotionScope)}
                    className={`p-3 border rounded-xl text-[10px] font-black uppercase tracking-wider text-center ${
                      scope === s.value
                        ? "bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/20"
                        : "border-zinc-200 dark:border-zinc-850 text-zinc-500"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Rules configuration */}
        {step === 3 && (
          <div className="space-y-5">
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white uppercase tracking-wider border-b pb-2">
              Step 3: Constraint Eligibility Rules
            </h3>
            <PromotionRulesEditor rules={rules} onChange={setRules} />
          </div>
        )}

        {/* Step 4: Scheduling */}
        {step === 4 && (
          <div className="space-y-5">
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white uppercase tracking-wider border-b pb-2">
              Step 4: Scheduling Calendars
            </h3>
            <div className="grid grid-cols-2 gap-4 text-xs font-semibold">
              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase text-zinc-400">Start Date</label>
                <input
                  type="date"
                  value={schedule.startDate}
                  onChange={(e) => setSchedule({ ...schedule, startDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase text-zinc-400">End Date</label>
                <input
                  type="date"
                  value={schedule.endDate}
                  onChange={(e) => setSchedule({ ...schedule, endDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs focus:outline-none"
                />
              </div>
            </div>

            {/* Weekdays Weekends Happy Hour check */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-zinc-150">
              <label className="flex items-center gap-2 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={schedule.weekdaysOnly}
                  onChange={(e) => setSchedule({ ...schedule, weekdaysOnly: e.target.checked })}
                  className="rounded text-indigo-650"
                />
                <span>Weekdays Only (Mon-Fri)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={schedule.weekendsOnly}
                  onChange={(e) => setSchedule({ ...schedule, weekendsOnly: e.target.checked })}
                  className="rounded text-indigo-650"
                />
                <span>Weekends Only (Sat-Sun)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={schedule.happyHour}
                  onChange={(e) => setSchedule({ ...schedule, happyHour: e.target.checked })}
                  className="rounded text-indigo-650"
                />
                <span>Happy Hour Constraint</span>
              </label>
            </div>
          </div>
        )}

        {/* Step 5: Limits */}
        {step === 5 && (
          <div className="space-y-5">
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white uppercase tracking-wider border-b pb-2">
              Step 5: Stacking & Usage Limits
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-semibold">
              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase text-zinc-400">Global Use Cap</label>
                <input
                  type="number"
                  value={limits.globalUsageLimit || ""}
                  onChange={(e) => setLimits({ ...limits, globalUsageLimit: parseInt(e.target.value, 10) || undefined })}
                  placeholder="Unlimited"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase text-zinc-400">Limit Per Customer</label>
                <input
                  type="number"
                  value={limits.perCustomerLimit || ""}
                  onChange={(e) => setLimits({ ...limits, perCustomerLimit: parseInt(e.target.value, 10) || undefined })}
                  placeholder="Unlimited"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase text-zinc-400">Redemptions Per Day</label>
                <input
                  type="number"
                  value={limits.perDayLimit || ""}
                  onChange={(e) => setLimits({ ...limits, perDayLimit: parseInt(e.target.value, 10) || undefined })}
                  placeholder="Unlimited"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 6: Preview Card */}
        {step === 6 && (
          <div className="space-y-5 flex flex-col items-center">
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white uppercase tracking-wider border-b pb-2 w-full text-center">
              Step 6: Promotion Preview Card
            </h3>
            <div className="w-full max-w-sm p-5 border rounded-2xl bg-zinc-50/20 dark:bg-zinc-950/10 border-indigo-200 dark:border-indigo-900 space-y-4">
              <div className="flex justify-between items-start">
                <div className="space-y-0.5">
                  <span className="text-[8px] font-black uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950 text-indigo-650 px-2 py-0.5 rounded">
                    {category} PREVIEW
                  </span>
                  <h4 className="text-sm font-black text-zinc-950 dark:text-zinc-50">{name || "Untitled Campaign"}</h4>
                </div>
                <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-blue-50 text-blue-600 border border-blue-100">
                  Ready
                </span>
              </div>
              <div className="border-t pt-3 border-zinc-200/80">
                <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                  {type === "percentage" ? `${value}% OFF` : type === "flat" ? `₹${value} OFF` : `+₹${value}`}
                </span>
                <p className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider mt-1">
                  Scope target: {scope}
                </p>
              </div>
              <div className="space-y-1 text-[10px] text-zinc-500">
                <div>📅 Running: {schedule.startDate} to {schedule.endDate}</div>
                {rules.minPurchaseAmount && <div>🛒 Requires min order spend of ₹{rules.minPurchaseAmount}</div>}
                {limits.globalUsageLimit && <div>🎟 Limit cap: {limits.globalUsageLimit} redemptions</div>}
                {isCoupon && code && <div>🎫 Code: <span className="font-mono font-bold text-zinc-700 bg-white border px-1 rounded">{code}</span></div>}
              </div>
            </div>
          </div>
        )}

        {/* Step 7: Confirm & Save */}
        {step === 7 && (
          <div className="space-y-5 text-center py-6">
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white uppercase tracking-wider border-b pb-2">
              Step 7: Lock In & Publish
            </h3>
            <p className="text-zinc-400 font-semibold text-xs max-w-sm mx-auto">
              Ready to publish promotion to live transactions stream? If scheduling boundaries are matched, campaign state will execute running.
            </p>
            <div className="pt-4 flex justify-center">
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-6 py-3 rounded-xl bg-zinc-950 dark:bg-zinc-800 text-white font-bold hover:bg-zinc-900 text-xs shadow-lg"
              >
                <Save className="w-4 h-4" /> Save & Activate Campaign
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Navigations buttons */}
      <div className="flex justify-between items-center">
        <button
          onClick={step === 1 ? onCancel : handlePrev}
          className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-750 text-xs font-bold px-3 py-2 rounded-xl border"
        >
          <ArrowLeft className="w-4 h-4" /> {step === 1 ? "Cancel" : "Previous Step"}
        </button>

        {step < 7 && (
          <button
            onClick={handleNext}
            className="inline-flex items-center gap-1 bg-indigo-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-indigo-750 shadow-sm"
          >
            Next Step <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
