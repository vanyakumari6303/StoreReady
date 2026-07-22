/**
 * StoreReady CRM Intelligence & Calculations Helper
 */

import { SalesOrder, Customer, Product } from "@/types/api";
import { getCRMProfile } from "./client-storage";
import { LOYALTY_LEVELS } from "./loyalty-config";

export interface Customer360Summary {
  customerId: string;
  totalPurchases: number;
  lifetimeSpending: number;
  averageOrderValue: number;
  preferredCategory: string;
  favoriteProduct: string;
  lastPurchaseDate?: string;
  accountStatus: string;
  healthScore: number;
  points: number;
  walletBalance: number;
  levelLabel: string;
}

export function calculateCustomer360(
  customerId: string,
  orders: SalesOrder[]
): Customer360Summary {
  const profile = getCRMProfile(customerId);
  const completed = orders.filter(
    (o) => o.customer_id === customerId && ["completed", "delivered"].includes(o.status.toLowerCase())
  );

  const totalPurchases = completed.length;
  const lifetimeSpending = completed.reduce((s, o) => s + Number(o.total_amount || 0), 0);
  const averageOrderValue = totalPurchases > 0 ? lifetimeSpending / totalPurchases : 0;

  // Tally categories and products
  const categoryCounts: Record<string, number> = {};
  const productCounts: Record<string, number> = {};

  completed.forEach((o) => {
    o.items?.forEach((item) => {
      productCounts[item.product_id] = (productCounts[item.product_id] ?? 0) + item.quantity;
    });
  });

  // Simple sorting for preferred items
  const sortedProducts = Object.entries(productCounts).sort((a, b) => b[1] - a[1]);
  const favoriteProduct = sortedProducts[0]?.[0] || "None";

  // Last purchase date
  const sortedDates = completed
    .map((o) => o.created_at)
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  const lastPurchaseDate = sortedDates[0];

  // Map tier labels
  const tier = LOYALTY_LEVELS.find((l) => l.level === profile.level) || LOYALTY_LEVELS[0];

  const healthScore = calculateCustomerHealth(customerId, orders);

  return {
    customerId,
    totalPurchases,
    lifetimeSpending,
    averageOrderValue,
    preferredCategory: "General Catalog", // fallback
    favoriteProduct,
    lastPurchaseDate,
    accountStatus: "Active Member",
    healthScore,
    points: profile.points,
    walletBalance: profile.walletBalance,
    levelLabel: tier.label,
  };
}

export function calculateCustomerHealth(customerId: string, orders: SalesOrder[]): number {
  const customerOrders = orders.filter((o) => o.customer_id === customerId);
  if (customerOrders.length === 0) return 70; // baseline

  const completed = customerOrders.filter((o) => ["completed", "delivered"].includes(o.status.toLowerCase()));
  const refunds = customerOrders.filter((o) => o.status.toLowerCase() === "refunded").length;

  // 1. Recency Points (max 30)
  const sortedDates = completed
    .map((o) => new Date(o.created_at).getTime())
    .sort((a, b) => b - a);
  const lastTime = sortedDates[0] || 0;
  const daysSince = lastTime > 0 ? (Date.now() - lastTime) / (24 * 60 * 60 * 1000) : 999;

  let recencyPoints = 0;
  if (daysSince <= 30) recencyPoints = 30;
  else if (daysSince <= 60) recencyPoints = 20;
  else if (daysSince <= 90) recencyPoints = 10;

  // 2. Frequency Points (max 35)
  let freqPoints = 0;
  if (completed.length >= 5) freqPoints = 35;
  else if (completed.length >= 3) freqPoints = 25;
  else if (completed.length >= 1) freqPoints = 10;

  // 3. LTV Points (max 15)
  const ltv = completed.reduce((s, o) => s + Number(o.total_amount || 0), 0);
  let ltvPoints = 5;
  if (ltv >= 25000) ltvPoints = 15;
  else if (ltv >= 5000) ltvPoints = 10;

  // 4. Returns Deduction (max 20)
  const refundPenalty = Math.max(20 - refunds * 10, 0);

  return Math.min(Math.max(recencyPoints + freqPoints + ltvPoints + refundPenalty, 15), 100);
}

export function generateCrmInsights(orders: SalesOrder[], customers: Customer[]): string[] {
  const insights: string[] = [];
  if (customers.length === 0) return ["Acquire custom buyers to unlock intelligence insights."];

  const completed = orders.filter((o) => ["completed", "delivered"].includes(o.status.toLowerCase()));
  const totalRevenue = completed.reduce((s, o) => s + Number(o.total_amount), 0);

  // VIP share calculation
  const customerLtvMap: Record<string, number> = {};
  completed.forEach((o) => {
    customerLtvMap[o.customer_id] = (customerLtvMap[o.customer_id] ?? 0) + Number(o.total_amount);
  });

  const vipRevenue = Object.values(customerLtvMap)
    .filter((ltv) => ltv >= 25000)
    .reduce((s, l) => s + l, 0);

  if (totalRevenue > 0 && vipRevenue > 0) {
    const vipShare = Math.round((vipRevenue / totalRevenue) * 100);
    insights.push(`VIP customers (spend >= ₹25k) generated ${vipShare}% of your total revenue.`);
  }

  // Dormant customers count (no visit/order for 90 days)
  const now = Date.now();
  const ninetyDays = 90 * 24 * 60 * 60 * 1000;
  let dormantCount = 0;

  customers.forEach((c) => {
    const customerOrders = orders.filter((o) => o.customer_id === c.id);
    const sorted = customerOrders.map((o) => new Date(o.created_at).getTime()).sort((a, b) => b - a);
    const lastVisit = sorted[0] || new Date(c.created_at).getTime();
    if (now - lastVisit >= ninetyDays) {
      dormantCount += 1;
    }
  });

  if (dormantCount > 0) {
    insights.push(`${dormantCount} registered customers have not placed an order in the last 90 days.`);
  }

  // Tier spending difference
  let goldSpendSum = 0;
  let goldCount = 0;
  let otherSpendSum = 0;
  let otherCount = 0;

  customers.forEach((c) => {
    const profile = getCRMProfile(c.id);
    const spend = customerLtvMap[c.id] || 0;
    if (profile.level === "gold" || profile.level === "platinum" || profile.level === "diamond") {
      goldSpendSum += spend;
      goldCount += 1;
    } else {
      otherSpendSum += spend;
      otherCount += 1;
    }
  });

  const avgGold = goldCount > 0 ? goldSpendSum / goldCount : 0;
  const avgOther = otherCount > 0 ? otherSpendSum / otherCount : 0;

  if (avgGold > 0 && avgOther > 0) {
    const multiplier = (avgGold / avgOther).toFixed(1);
    insights.push(`Gold tier (and above) members spend average ${multiplier}× more than general shoppers.`);
  }

  return insights;
}

export function classifyCustomerSegments(
  customers: Customer[],
  orders: SalesOrder[]
): Record<string, string[]> {
  const segments: Record<string, string[]> = {
    highValue: [],
    highFrequency: [],
    lowSpend: [],
    dormant: [],
    newCustomers: [],
  };

  const ltvMap: Record<string, number> = {};
  const countMap: Record<string, number> = {};
  const lastDateMap: Record<string, number> = {};

  orders
    .filter((o) => ["completed", "delivered"].includes(o.status.toLowerCase()))
    .forEach((o) => {
      ltvMap[o.customer_id] = (ltvMap[o.customer_id] ?? 0) + Number(o.total_amount);
      countMap[o.customer_id] = (countMap[o.customer_id] ?? 0) + 1;
      const t = new Date(o.created_at).getTime();
      if (!lastDateMap[o.customer_id] || t > lastDateMap[o.customer_id]) {
        lastDateMap[o.customer_id] = t;
      }
    });

  const now = Date.now();
  const ninetyDays = 90 * 24 * 60 * 60 * 1000;

  customers.forEach((c) => {
    const ltv = ltvMap[c.id] || 0;
    const count = countMap[c.id] || 0;
    const lastVisit = lastDateMap[c.id] || new Date(c.created_at).getTime();

    if (ltv >= 25000) {
      segments.highValue.push(c.id);
    }
    if (count >= 5) {
      segments.highFrequency.push(c.id);
    }
    if (count > 0 && ltv < 2000) {
      segments.lowSpend.push(c.id);
    }
    if (now - lastVisit >= ninetyDays) {
      segments.dormant.push(c.id);
    }
    if (count === 0 || now - new Date(c.created_at).getTime() <= 15 * 24 * 60 * 60 * 1000) {
      segments.newCustomers.push(c.id);
    }
  });

  return segments;
}
