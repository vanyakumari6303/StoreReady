/**
 * StoreReady Theme Registry
 *
 * The CategoryTheme type and registry map live here.
 * To add a new category: create its theme file and add one entry to themeRegistry.
 * Zero component modifications required.
 */

export type CategoryTheme = {
  /** Primary action color for buttons, active states, links */
  primary: string;
  /** Secondary accent for borders, chips, hover states */
  secondary: string;
  /** Deep accent for icons, badges, highlights */
  accent: string;
  /** Page/section background color */
  background: string;
  /** Card and modal surface background */
  cardBackground: string;
  /** Badge and pill background color */
  badgeColor: string;
};

// Import all category themes
import { groceryTheme }     from "./groceryTheme";
import { bakeryTheme }      from "./bakeryTheme";
import { electronicsTheme } from "./electronicsTheme";
import { fashionTheme }     from "./fashionTheme";
import { healthTheme }      from "./healthTheme";

/**
 * Registry map: category slug → CategoryTheme
 * Add future categories here with a single line.
 */
export const themeRegistry: Record<string, CategoryTheme> = {
  grocery:     groceryTheme,
  bakery:      bakeryTheme,
  electronics: electronicsTheme,
  fashion:     fashionTheme,
  health:      healthTheme,
};

export type CategorySlug = keyof typeof themeRegistry;
