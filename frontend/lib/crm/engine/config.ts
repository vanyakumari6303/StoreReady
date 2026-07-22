// ─────────────────────────────────────────────────────────────
// CRM Loyalty & Tiers Configurations
// Conversion values, thresholds, welcome rewards
// ─────────────────────────────────────────────────────────────

export const CrmEngineConfig = {
  // Conversion factors
  spendToPointsRatio: 100,      // ₹100 = 1 point
  pointsToWalletRatio: 1,        // 1 point = ₹1 cashback credit
  welcomeBonusPoints: 50,        // Welcome gift

  // Tier requirements (Points milestones)
  tiers: {
    bronze: 0,
    silver: 200,
    gold: 500,
    platinum: 1000,
    diamond: 2500,
  },

  // Segment RFM scoring cutoffs
  segments: {
    highValueLtvCutoff: 25000,
    highFrequencyOrderCount: 5,
    lowSpendCutoff: 2000,
    dormantDaysLimit: 90,
  },
};
