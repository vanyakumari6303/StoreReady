/**
 * StoreReady CRM Loyalty Configuration Constants
 */

import { LoyaltyLevel } from "./types";

export interface LoyaltyTier {
  level: LoyaltyLevel;
  label: string;
  stars: number;   // 1-5 visual star count
  threshold: number; // LTV amount
  pointsMultiplier: number;
  benefits: string[];
  color: string;
}

export const LOYALTY_LEVELS: LoyaltyTier[] = [
  {
    level: "bronze",
    label: "Bronze Member",
    stars: 1,
    threshold: 0,
    pointsMultiplier: 1.0,
    benefits: ["Earns 1 point per \u20b9100 spent"],
    color: "#CD7F32",
  },
  {
    level: "silver",
    label: "Silver Member",
    stars: 2,
    threshold: 5000,
    pointsMultiplier: 1.2,
    benefits: ["Earns 1.2\u00d7 points", "Priority packing queue"],
    color: "#C0C0C0",
  },
  {
    level: "gold",
    label: "Gold Member",
    stars: 3,
    threshold: 25000,
    pointsMultiplier: 1.5,
    benefits: ["Earns 1.5\u00d7 points", "Priority packing", "Free local store delivery"],
    color: "#FFD700",
  },
  {
    level: "platinum",
    label: "Platinum Member",
    stars: 4,
    threshold: 75000,
    pointsMultiplier: 1.8,
    benefits: ["Earns 1.8\u00d7 points", "Priority packing", "Free delivery", "Dedicated support manager"],
    color: "#E5E4E2",
  },
  {
    level: "diamond",
    label: "Diamond VIP",
    stars: 5,
    threshold: 200000,
    pointsMultiplier: 2.0,
    benefits: ["Earns 2.0\u00d7 points", "Priority packing", "Free delivery", "Dedicated support manager", "Exclusive early catalog access"],
    color: "#B9F2FF",
  },
];

export const POINTS_TO_CREDIT_RATE = 1.0; // 1 point = ₹1 store credit
export const REDEMPTION_MIN_POINTS = 100;
