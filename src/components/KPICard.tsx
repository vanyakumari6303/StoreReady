import React from "react";
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";

interface KPICardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  subtext?: string;
  variant?: "default" | "success" | "warning" | "error" | "info";
}

/**
 * KPICard — themed via CSS custom properties only.
 * Variant determines the icon accent color using brand semantic tokens.
 * All backgrounds, borders, and text use var(--sr-*) tokens.
 */
export default function KPICard({
  title,
  value,
  icon: Icon,
  trend,
  subtext = "vs last month",
  variant = "default",
}: KPICardProps) {
  // Map variant → semantic CSS token names
  const variantIconToken: Record<string, string> = {
    default: "var(--sr-primary)",
    success: "var(--sr-success)",
    warning: "var(--sr-warning)",
    error:   "var(--sr-error)",
    info:    "var(--sr-info)",
  };

  const variantIconSoftToken: Record<string, string> = {
    default: "var(--sr-info-soft)",
    success: "var(--sr-success-soft)",
    warning: "var(--sr-warning-soft)",
    error:   "var(--sr-error-soft)",
    info:    "var(--sr-info-soft)",
  };

  const iconColor     = variantIconToken[variant]     || variantIconToken.default;
  const iconBgColor   = variantIconSoftToken[variant] || variantIconSoftToken.default;

  return (
    <div
      className="relative overflow-hidden p-6 rounded-2xl border group cursor-default no-color-transition"
      style={{
        backgroundColor: "var(--sr-surface)",
        borderColor: "var(--sr-border)",
        transition:
          "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.2s ease",
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.transform = "translateY(-4px)";
        el.style.boxShadow = "0 16px 32px -8px rgba(140, 192, 235, 0.18), 0 4px 8px -2px rgba(140, 192, 235, 0.10)";
        el.style.borderColor = "var(--sr-primary)";
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.transform = "translateY(0)";
        el.style.boxShadow = "none";
        el.style.borderColor = "var(--sr-border)";
      }}
    >
      {/* Subtle background glow orb */}
      <div
        className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full blur-2xl opacity-20 group-hover:opacity-40 transition-opacity duration-500"
        style={{ backgroundColor: iconColor }}
        aria-hidden="true"
      />

      {/* Top row: label + icon */}
      <div className="flex items-start justify-between">
        <div className="space-y-2 min-w-0 flex-1 mr-4">
          <p
            className="text-xs font-bold uppercase tracking-widest truncate"
            style={{ color: "var(--sr-text-muted)" }}
          >
            {title}
          </p>
          <h3
            className="text-3xl font-black tracking-tight leading-none"
            style={{ color: "var(--sr-text-primary)" }}
          >
            {value}
          </h3>
        </div>

        {/* Icon badge */}
        <div
          className="p-3 rounded-2xl flex-shrink-0 transition-transform duration-300 group-hover:scale-110"
          style={{
            backgroundColor: iconBgColor,
            color: iconColor,
          }}
          aria-hidden="true"
        >
          <Icon className="w-6 h-6" />
        </div>
      </div>

      {/* Bottom row: trend + subtext */}
      {(trend || subtext) && (
        <div className="mt-4 flex items-center gap-2 text-sm">
          {trend && (
            <span
              className="inline-flex items-center gap-1 font-bold px-2.5 py-1 rounded-full text-xs"
              style={
                trend.isPositive
                  ? {
                      backgroundColor: "var(--sr-success-soft)",
                      color: "var(--sr-success)",
                    }
                  : {
                      backgroundColor: "var(--sr-error-soft)",
                      color: "var(--sr-error)",
                    }
              }
            >
              {trend.isPositive ? (
                <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span aria-label={`${trend.isPositive ? "Up" : "Down"} ${trend.value}%`}>
                {trend.isPositive ? "+" : ""}{trend.value}%
              </span>
            </span>
          )}
          {subtext && (
            <span
              className="text-xs font-medium"
              style={{ color: "var(--sr-text-muted)" }}
            >
              {subtext}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
