import { SalesOrder } from "@/types/api";
import { getCRMProfile, saveCRMProfile, appendActivity } from "./client-storage";
import { LOYALTY_LEVELS, POINTS_TO_CREDIT_RATE } from "./loyalty-config";
import { ActivityEventType, LoyaltyLevel, WalletTransaction } from "./types";
import {
  notifyTierUpgrade,
  notifyWalletCredited,
  notifyPointsConverted,
} from "./notifications";

/** Render star string for a given star count, e.g. 3 stars → "★★★☆☆" */
function renderStars(count: number, max = 5): string {
  return "★".repeat(count) + "☆".repeat(max - count);
}

export function evaluateLoyaltyTier(
  customerId: string,
  orders: SalesOrder[],
  customerName = "Customer"
): LoyaltyLevel {
  const profile = getCRMProfile(customerId);

  const completed = orders.filter(
    (o) => o.customer_id === customerId && ["completed", "delivered"].includes(o.status.toLowerCase())
  );
  const ltv = completed.reduce((s, o) => s + Number(o.total_amount || 0), 0);

  // Match tier threshold
  let matchedLevel: LoyaltyLevel = "bronze";
  for (const tier of LOYALTY_LEVELS) {
    if (ltv >= tier.threshold) {
      matchedLevel = tier.level;
    }
  }

  if (profile.level !== matchedLevel) {
    const prevLabel = LOYALTY_LEVELS.find((l) => l.level === profile.level)?.label || profile.level;
    const nextTierConfig = LOYALTY_LEVELS.find((l) => l.level === matchedLevel);
    const nextLabel = nextTierConfig?.label || matchedLevel;
    const stars = renderStars(nextTierConfig?.stars ?? 1);

    profile.level = matchedLevel;
    saveCRMProfile(customerId, profile);

    appendActivity(customerId, "TIER_UPGRADE", {
      field: "loyalty_tier",
      oldValue: prevLabel,
      newValue: nextLabel,
      stars,
      reason: `Lifetime spending reached ₹${ltv.toLocaleString("en-IN")}`,
    });

    // Fire CRM notification
    notifyTierUpgrade(customerId, customerName, nextLabel, stars);
  }

  return matchedLevel;
}

export function convertPointsToCredits(
  customerId: string,
  pointsToConvert: number,
  customerName = "Customer",
  reason = "Reward point redemption"
) {
  const profile = getCRMProfile(customerId);
  if (profile.points < pointsToConvert) {
    throw new Error("Insufficient reward points.");
  }

  const creditsEarned = pointsToConvert * POINTS_TO_CREDIT_RATE;

  // Deduct points
  profile.points -= pointsToConvert;
  // Increment wallet
  profile.walletBalance += creditsEarned;

  // Append Wallet Ledger Entry
  profile.ledger.push({
    id: `tx_${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
    type: "debit",
    amount: pointsToConvert,
    date: new Date().toISOString(),
    reason: `Redeemed ${pointsToConvert} points`,
  });
  profile.ledger.push({
    id: `tx_${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
    type: "credit",
    amount: creditsEarned,
    date: new Date().toISOString(),
    reason: `${reason} (+₹${creditsEarned} Store Credits)`,
  });

  saveCRMProfile(customerId, profile);

  appendActivity(customerId, "LOYALTY_REDEEMED", {
    pointsRedeemed: pointsToConvert,
    creditsCredited: creditsEarned,
  });

  appendActivity(customerId, "WALLET_CREDITED", {
    amount: creditsEarned,
    reason: "Points conversion",
  });

  // Fire CRM notification
  notifyPointsConverted(customerId, customerName, pointsToConvert, creditsEarned);
}

export function addBonusPoints(customerId: string, points: number, reason: string) {
  const profile = getCRMProfile(customerId);
  profile.points += points;

  // Append Points Ledger Entry
  profile.ledger.push({
    id: `tx_${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
    type: "credit",
    amount: points,
    date: new Date().toISOString(),
    reason: `Bonus: ${reason}`,
  });

  saveCRMProfile(customerId, profile);

  appendActivity(customerId, "LOYALTY_EARNED", {
    pointsEarned: points,
    reason,
  });
}

export function adjustWalletBalance(
  customerId: string,
  amount: number,
  type: "credit" | "debit" | "refund" | "cashback" | "promotional" | "expiry",
  reason: string,
  customerName = "Customer"
) {
  const profile = getCRMProfile(customerId);

  if (type === "credit" || type === "refund" || type === "promotional" || type === "cashback") {
    profile.walletBalance += amount;
    // Notify wallet credit
    notifyWalletCredited(customerId, customerName, amount);
    appendActivity(customerId, "WALLET_CREDITED", { amount, reason, type });
  } else if (type === "debit" || type === "expiry") {
    profile.walletBalance = Math.max(profile.walletBalance - amount, 0);
  } else {
    // Adjustment can be negative or positive
    profile.walletBalance = Math.max(profile.walletBalance + amount, 0);
    if (amount > 0) {
      notifyWalletCredited(customerId, customerName, amount);
      appendActivity(customerId, "WALLET_CREDITED", { amount, reason, type });
    }
  }

  profile.ledger.push({
    id: `tx_${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
    type: type as WalletTransaction["type"],
    amount,
    date: new Date().toISOString(),
    reason,
  });

  saveCRMProfile(customerId, profile);
}
