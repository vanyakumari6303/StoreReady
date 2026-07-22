"use client";

import React, { useState, useEffect, useMemo, use } from "react";
import { useRouter } from "next/navigation";
import { getCustomerById } from "@/lib/api/customers";
import { fetchOrders } from "@/lib/api/orders";
import { fetchProducts } from "@/lib/api/inventory";
import { Customer, SalesOrder, Product } from "@/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import { getCRMProfile, getActivities } from "@/lib/crm/client-storage";
import { addBonusPoints, evaluateLoyaltyTier } from "@/lib/crm/loyalty-engine";
import { LOYALTY_LEVELS } from "@/lib/crm/loyalty-config";
import { LoyaltyProfile, ActivityEvent, CustomerCLV } from "@/lib/crm/types";

// Visual CRM Components
import CustomerHeader from "@/components/crm/CustomerHeader";
import LoyaltyCard from "@/components/crm/LoyaltyCard";
import CustomerHealthScore from "@/components/crm/CustomerHealthScore";
import FavoriteMetrics from "@/components/crm/FavoriteMetrics";
import RecentOrdersSearch from "@/components/crm/RecentOrdersSearch";
import CustomerTimeline from "@/components/crm/CustomerTimeline";
import WalletBalance from "@/components/crm/WalletBalance";
import CustomerNotes from "@/components/crm/CustomerNotes";
import CustomerReminders from "@/components/crm/CustomerReminders";

import { ArrowLeft, Coins, Download, Printer } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function CustomerProfilePage({ params }: PageProps) {
  const router = useRouter();
  const { id: customerId } = use(params);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [crmProfile, setCrmProfile] = useState<LoyaltyProfile | null>(null);
  const [activities, setActivities] = useState<ActivityEvent[]>([]);

  // Action modals states
  const [activeTab, setActiveTab] = useState<"overview" | "orders" | "rewards" | "timeline" | "wallet" | "notes" | "reminders">("overview");
  const [showBonusModal, setShowBonusModal] = useState(false);
  const [bonusPoints, setBonusPoints] = useState<number>(50);
  const [bonusReason, setBonusReason] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const productsMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const loadProfileData = async () => {
    try {
      const custData = await getCustomerById(customerId);
      setCustomer(custData);

      const ordersData = await fetchOrders();
      setOrders(ordersData);

      const productsData = await fetchProducts();
      setProducts(productsData);

      // Auto update loyalty tier based on LTV
      evaluateLoyaltyTier(customerId, ordersData);

      const crmProfileData = getCRMProfile(customerId);
      setCrmProfile(crmProfileData);

      const actData = getActivities(customerId);
      setActivities(actData);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch customer profile or transaction records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfileData();
  }, [customerId]);

  const handleBonusPointsSubmit = () => {
    if (bonusPoints <= 0) {
      alert("Please enter positive points.");
      return;
    }
    if (!bonusReason.trim()) {
      alert("Please enter a reason.");
      return;
    }

    setIsProcessing(true);
    try {
      addBonusPoints(customerId, bonusPoints, bonusReason);
      setShowBonusModal(false);
      setBonusReason("");
      loadProfileData();
      alert(`Awarded ${bonusPoints} bonus points!`);
    } catch (e) {
      alert("Failed to award points.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportProfile = () => {
    if (!customer || !crmProfile) return;

    const exportData = {
      customer,
      loyaltyProfile: crmProfile,
      activities,
      orders: orders.filter((o) => o.customer_id === customerId),
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `storeready_crm_profile_${customer.name.replace(/\s+/g, "_")}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrintStatement = () => {
    window.print();
  };

  const ltv = useMemo(() => {
    return orders
      .filter((o) => o.customer_id === customerId && ["completed", "delivered"].includes(o.status.toLowerCase()))
      .reduce((s, o) => s + Number(o.total_amount || 0), 0);
  }, [orders, customerId]);

  const clv = useMemo((): CustomerCLV => {
    const customerOrders = orders.filter((o) => o.customer_id === customerId);
    const completedOrders = customerOrders.filter((o) => ["completed", "delivered"].includes(o.status.toLowerCase()));
    const totalOrders = completedOrders.length;
    const averageOrderValue = totalOrders > 0 ? ltv / totalOrders : 0;
    return {
      customerId,
      totalRevenue: ltv,
      totalOrders,
      averageOrderValue,
      healthScore: 80,
      recencyDays: 5,
      frequencyScore: 5,
      monetaryScore: 5,
    };
  }, [orders, customerId, ltv]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <LoadingSpinner size="lg" />
        <p className="text-sm text-zinc-500 font-medium">Assembling Customer 360° Profile...</p>
      </div>
    );
  }

  if (error || !customer || !crmProfile) {
    return (
      <div className="p-6 border border-rose-150 rounded-2xl bg-rose-50/50 text-rose-800 flex flex-col items-center text-center gap-4">
        <AlertLeft className="w-10 h-10" />
        <div>
          <h4 className="font-extrabold text-sm uppercase">Crm Record Error</h4>
          <p className="text-xs mt-1">{error || "Customer record not found."}</p>
        </div>
        <button
          onClick={() => router.push("/customers")}
          className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold"
        >
          Return to Customer Directory
        </button>
      </div>
    );
  }

  const tier = LOYALTY_LEVELS.find((l) => l.level === crmProfile.level) || LOYALTY_LEVELS[0];
  const activeRemindersCount = crmProfile.reminders?.filter((r) => !r.completed).length || 0;

  return (
    <div className="space-y-6">
      {/* Navigation Toolbar row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <button
          onClick={() => router.push("/customers")}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-500 hover:text-zinc-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Directory
        </button>

        {/* CRM Quick Actions panel */}
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <button
            onClick={() => setShowBonusModal(true)}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/10 flex items-center gap-1.5 transition-all"
          >
            <Coins className="w-4 h-4" /> Award Bonus Points
          </button>
          <button
            onClick={handlePrintStatement}
            className="px-3.5 py-2 rounded-xl border hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-650 dark:text-zinc-300 flex items-center gap-1.5 transition-all"
          >
            <Printer className="w-4 h-4" /> Print Statement
          </button>
          <button
            onClick={handleExportProfile}
            className="px-3.5 py-2 rounded-xl border hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-650 dark:text-zinc-300 flex items-center gap-1.5 transition-all"
          >
            <Download className="w-4 h-4" /> Export CRM Profile
          </button>
        </div>
      </div>

      {/* Customer 360 Header segment */}
      <CustomerHeader
        customer={customer}
        tier={tier}
        points={crmProfile.points}
        walletBalance={crmProfile.walletBalance}
        ltv={ltv}
        gstNumber={crmProfile.gstNumber}
        activeRemindersCount={activeRemindersCount}
      />

      {/* Split tab controls */}
      <div className="flex border-b border-zinc-200 dark:border-zinc-800 gap-4 text-sm font-bold overflow-x-auto">
        {[
          { key: "overview", label: "Overview" },
          { key: "orders", label: `Orders (${orders.filter((o) => o.customer_id === customerId).length})` },
          { key: "timeline", label: "Timeline Log" },
          { key: "wallet", label: "Wallet & Ledgers" },
          { key: "notes", label: "Notes & Tags" },
          { key: "reminders", label: `Follow-ups (${activeRemindersCount})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as typeof activeTab)}
            className={`pb-2.5 border-b-2 transition-all whitespace-nowrap ${
              activeTab === tab.key
                ? "border-[#8CC0EB] text-zinc-950 dark:text-zinc-50"
                : "border-transparent text-zinc-400 hover:text-zinc-605"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Render selected tabs content */}
      <div className="min-h-[300px]">
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <LoyaltyCard points={crmProfile.points} clv={clv} />
            <CustomerHealthScore customerId={customerId} orders={orders} />
            <div className="lg:col-span-2 pt-2">
              <FavoriteMetrics customerId={customerId} orders={orders} productsMap={productsMap} />
            </div>
          </div>
        )}

        {activeTab === "orders" && (
          <RecentOrdersSearch
            customerId={customerId}
            orders={orders}
            customer={customer}
            productsMap={productsMap}
          />
        )}

        {activeTab === "timeline" && (
          <div className="p-6 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs">
            <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider mb-6">
              Activity History Stream
            </h4>
            <CustomerTimeline activities={activities} />
          </div>
        )}

        {activeTab === "wallet" && (
          <WalletBalance profile={crmProfile} onUpdate={loadProfileData} />
        )}

        {activeTab === "notes" && (
          <CustomerNotes profile={crmProfile} onUpdate={loadProfileData} />
        )}

        {activeTab === "reminders" && (
          <CustomerReminders profile={crmProfile} onUpdate={loadProfileData} />
        )}
      </div>

      {/* Bonus points modal */}
      {showBonusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs">
          <div className="relative w-full max-w-sm rounded-2xl border bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex gap-2.5 items-center border-b pb-3">
              <Coins className="w-5 h-5 text-indigo-500" />
              <h4 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">
                Award Loyalty points
              </h4>
            </div>

            <div className="space-y-3.5 text-xs font-semibold">
              <div>
                <label className="block text-[10px] uppercase font-black text-zinc-400 mb-1">Points Count</label>
                <input
                  type="number"
                  value={bonusPoints}
                  onChange={(e) => setBonusPoints(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2 border rounded-xl bg-zinc-50 dark:bg-zinc-950/20 text-xs font-bold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-black text-zinc-400 mb-1">Reason / Campaign</label>
                <input
                  type="text"
                  placeholder="Referral bonus, Festival promo..."
                  value={bonusReason}
                  onChange={(e) => setBonusReason(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl bg-zinc-50 dark:bg-zinc-950/20 text-xs font-bold focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 text-xs font-bold pt-2">
              <button
                onClick={() => setShowBonusModal(false)}
                disabled={isProcessing}
                className="px-3.5 py-2 rounded-xl border hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-650 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                onClick={handleBonusPointsSubmit}
                disabled={isProcessing}
                className="px-4.5 py-2 rounded-xl text-white bg-indigo-600 hover:bg-indigo-700"
              >
                {isProcessing ? "Processing..." : "Award Points"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AlertLeft(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}
