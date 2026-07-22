/**
 * StoreReady Storefront Foundation Tokens
 *
 * Pure TypeScript configuration — no React, no components.
 * Import from this file when building future storefront templates.
 *
 * Storefront pages are not yet implemented (Sprint 3.5 scope).
 * This file establishes the design contract for Sprint 4+ storefront work.
 */

export const storefrontTokens = {
  /** Hero section gradient background */
  hero: {
    backgroundFrom: "#FFF9D2",  // Warm cream start
    backgroundTo:   "#FFEBCC",  // Peach-warm end
  },

  /** Primary highlight colors for CTAs and featured elements */
  highlight: {
    primary: "#8CC0EB",   // Brand blue
    soft:    "#BFDDF0",   // Sky soft
  },

  /** Featured category card styling */
  featured: {
    cardBg:       "#FFFFFF",
    borderColor:  "#BFDDF0",
    hoverBorder:  "#8CC0EB",
  },

  /** Promotional banner tokens */
  promo: {
    backgroundFrom: "#8CC0EB",
    backgroundTo:   "#BFDDF0",
    textColor:      "#2D3748",
  },

  /** Trending product section */
  trending: {
    tagBg:    "#FFF9D2",
    tagText:  "#2D3748",
    badgeBg:  "#8CC0EB",
  },
} as const;

export type StorefrontTokens = typeof storefrontTokens;
