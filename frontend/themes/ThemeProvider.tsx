"use client";

/**
 * StoreReady ThemeProvider
 *
 * Responsibilities:
 * 1. Apply globalTheme CSS custom properties to :root on mount (light mode defaults)
 * 2. Allow dynamic category theme switching via setCategory()
 * 3. Expose useTheme() hook for consuming active theme and setCategory
 *
 * Architecture:
 * - Uses React context (no external lib, ~zero bundle impact)
 * - Writes CSS custom properties to document.documentElement at runtime
 * - Components only consume var(--sr-*) — never read from this context directly
 *   unless they need to respond to theme changes programmatically
 * - Dark mode is handled by Tailwind dark: classes — this provider is light-mode only
 */

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { globalTheme } from "./globalTheme";
import { themeRegistry, CategoryTheme, CategorySlug } from "./themeRegistry";

// ─── Context Types ─────────────────────────────────────────────────────────────

interface ThemeContextValue {
  /** Current active category slug, or null for global brand theme */
  activeCategory: CategorySlug | null;
  /** Current resolved category theme (or null if using global) */
  activeTheme: CategoryTheme | null;
  /** Switch to a category theme by slug */
  setCategory: (slug: CategorySlug | null) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

// ─── CSS Property Mapper ───────────────────────────────────────────────────────

/**
 * Writes the globalTheme brand tokens to :root as CSS custom properties.
 * These become the static defaults that all components reference via var(--sr-*).
 */
function applyGlobalTokens(): void {
  const root = document.documentElement;
  const t = globalTheme;
  root.style.setProperty("--sr-primary",          t.primary);
  root.style.setProperty("--sr-secondary",         t.secondary);
  root.style.setProperty("--sr-background",        t.background);
  root.style.setProperty("--sr-background-alt",    t.backgroundAlt);
  root.style.setProperty("--sr-surface",           t.surface);
  root.style.setProperty("--sr-surface-hover",     t.surfaceHover);
  root.style.setProperty("--sr-text-primary",      t.textPrimary);
  root.style.setProperty("--sr-text-secondary",    t.textSecondary);
  root.style.setProperty("--sr-text-muted",        t.textMuted);
  root.style.setProperty("--sr-success",           t.success);
  root.style.setProperty("--sr-success-soft",      t.successSoft);
  root.style.setProperty("--sr-warning",           t.warning);
  root.style.setProperty("--sr-warning-soft",      t.warningSoft);
  root.style.setProperty("--sr-error",             t.error);
  root.style.setProperty("--sr-error-soft",        t.errorSoft);
  root.style.setProperty("--sr-info",              t.info);
  root.style.setProperty("--sr-info-soft",         t.infoSoft);
  root.style.setProperty("--sr-border",            t.borderDefault);
  root.style.setProperty("--sr-border-subtle",     t.borderSubtle);
  root.style.setProperty("--sr-hero-from",         t.heroFrom);
  root.style.setProperty("--sr-hero-to",           t.heroTo);
  root.style.setProperty("--sr-highlight",         t.highlight);
  root.style.setProperty("--sr-highlight-soft",    t.highlightSoft);
}

/**
 * Overlays a category theme's accent tokens onto the existing global base.
 * Only the 6 category-specific properties are overridden — semantic tokens
 * (error, success, warning) always remain from the global brand.
 */
function applyCategoryTokens(theme: CategoryTheme): void {
  const root = document.documentElement;
  root.style.setProperty("--sr-primary",       theme.primary);
  root.style.setProperty("--sr-secondary",     theme.secondary);
  root.style.setProperty("--sr-accent",        theme.accent);
  root.style.setProperty("--sr-background",    theme.background);
  root.style.setProperty("--sr-surface",       theme.cardBackground);
  root.style.setProperty("--sr-badge",         theme.badgeColor);
}

// ─── Provider Component ────────────────────────────────────────────────────────

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [activeCategory, setActiveCategory] = useState<CategorySlug | null>(null);
  const [activeTheme, setActiveTheme] = useState<CategoryTheme | null>(null);

  // Apply global brand tokens on mount
  useEffect(() => {
    applyGlobalTokens();
  }, []);

  const setCategory = useCallback((slug: CategorySlug | null) => {
    if (!slug) {
      // Reset to global brand
      setActiveCategory(null);
      setActiveTheme(null);
      applyGlobalTokens();
      return;
    }

    const theme = themeRegistry[slug];
    if (!theme) {
      console.warn(`[ThemeProvider] Unknown category slug: "${slug}". Falling back to global theme.`);
      setActiveCategory(null);
      setActiveTheme(null);
      applyGlobalTokens();
      return;
    }

    setActiveCategory(slug);
    setActiveTheme(theme);
    // Apply global base first, then overlay category accents
    applyGlobalTokens();
    applyCategoryTokens(theme);
  }, []);

  return (
    <ThemeContext.Provider value={{ activeCategory, activeTheme, setCategory }}>
      {children}
    </ThemeContext.Provider>
  );
}

// ─── useTheme Hook ─────────────────────────────────────────────────────────────

/**
 * Access the active theme context.
 * Most components do NOT need this hook — they should use var(--sr-*) CSS vars.
 * Use this hook only when you need to respond to theme changes programmatically
 * (e.g., generating dynamic inline styles or conditional rendering).
 */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
