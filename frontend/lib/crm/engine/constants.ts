// ─────────────────────────────────────────────────────────────
// CRM Loyalty Levels Constants
// Level badges, multiplier factors, descriptions
// ─────────────────────────────────────────────────────────────

import { LoyaltyLevel } from "../types";

export const TIER_CONSTANTS: Record<
  LoyaltyLevel,
  { label: string; multiplier: number; color: string; description: string }
> = {
  bronze: {
    label: "Bronze Member",
    multiplier: 1.0,
    color: "#b45309", // Amber-700
    description: "Earn 1x point per ₹100 spent.",
  },
  silver: {
    label: "Silver Tier",
    multiplier: 1.1,
    color: "#6b7280", // Gray-500
    description: "Earn 1.1x points per ₹100 spent.",
  },
  gold: {
    label: "Gold Tier",
    multiplier: 1.2,
    color: "#d97706", // Gold-600
    description: "Earn 1.2x points per ₹100 spent + birthday surprises.",
  },
  platinum: {
    label: "Platinum Tier",
    multiplier: 1.5,
    color: "#3b82f6", // Blue-500
    description: "Earn 1.5x points per ₹100 spent + priority VIP support.",
  },
  diamond: {
    label: "Diamond Club",
    multiplier: 2.0,
    color: "#a855f7", // Purple-500
    description: "Earn 2.0x points per ₹100 spent + free delivery forever.",
  },
};
export const TIER_LEVELS = Object.keys(TIER_CONSTANTS) as LoyaltyLevel[];
export { TIER_LEVELS as LOYALTY_LEVELS };
