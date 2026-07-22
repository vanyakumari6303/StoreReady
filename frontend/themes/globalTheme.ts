/**
 * StoreReady Global Brand Theme
 * Canonical source of truth for all brand color tokens.
 *
 * Rules:
 * - These values are used as CSS custom property defaults in globals.css
 * - All components consume var(--sr-*) rather than hardcoded hex values
 * - Category themes override specific tokens at runtime via ThemeProvider
 * - Dark-mode variants are handled separately by the dark: Tailwind classes
 */

export const globalTheme = {
  // ─── Brand Core ──────────────────────────────────────────────────────────
  primary:   "#2B6CB0",   // StoreReady signature blue (WCAG AA on white)
  secondary: "#2B6CB0",   // Darker sky blue accent for text

  // ─── Surfaces ────────────────────────────────────────────────────────────
  background:    "#FFF9D2",  // Warm cream canvas
  backgroundAlt: "#FFEBCC",  // Peach-warm alternate canvas (hero sections)
  surface:       "#FFFFFF",  // Card & modal surface
  surfaceHover:  "#F8FAFF",  // Hover tint on cards

  // ─── Typography ──────────────────────────────────────────────────────────
  textPrimary:   "#2D3748",  // Charcoal — body text (WCAG AAA on cream)
  textSecondary: "#4A5568",  // Muted slate — secondary labels (WCAG AA on white)
  textMuted:     "#5A6A78",  // Ultra-muted captions (WCAG AA on white)

  // ─── Semantic States ──────────────────────────────────────────────────────
  success: "#9AB17A",  // Grocery green
  successSoft: "#E4EFD4",
  warning: "#ECC94B",
  warningSoft: "#FEFCBF",
  error: "#FC8181",
  errorSoft: "#FFF5F5",
  info: "#2B6CB0",
  infoSoft: "#EBF4FF",

  // ─── Borders ──────────────────────────────────────────────────────────────
  borderDefault: "#BFDDF0",  // Soft blue-tinted border
  borderSubtle:  "#E2EDF5",  // Near-invisible structural border

  // ─── Storefront Foundation ────────────────────────────────────────────────
  heroFrom:      "#FFF9D2",
  heroTo:        "#FFEBCC",
  highlight:     "#2B6CB0",
  highlightSoft: "#2B6CB0",
} as const;

export type GlobalTheme = typeof globalTheme;
