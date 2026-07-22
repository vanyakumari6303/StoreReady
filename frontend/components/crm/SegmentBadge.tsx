"use client";

import React from "react";

interface Props {
  segment: string;
}

export default function SegmentBadge({ segment }: Props) {
  let colors = { bg: "#f3f4f6", text: "#374151" }; // gray default

  const s = segment.toLowerCase();
  if (s.includes("vip")) {
    colors = { bg: "#fef3c7", text: "#d97706" }; // amber / gold
  } else if (s.includes("high value") || s.includes("frequent")) {
    colors = { bg: "#e0e7ff", text: "#4f46e5" }; // indigo
  } else if (s.includes("dormant") || s.includes("at risk")) {
    colors = { bg: "#fee2e2", text: "#dc2626" }; // red
  } else if (s.includes("new")) {
    colors = { bg: "#dcfce7", text: "#16a34a" }; // green
  } else if (s.includes("active")) {
    colors = { bg: "#ecfdf5", text: "#059669" }; // emerald
  }

  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap uppercase tracking-wider"
      style={{ backgroundColor: colors.bg, color: colors.text }}
    >
      {segment}
    </span>
  );
}
// Alias for SegmentBadge to avoid duplicated exports and interface warnings
export { SegmentBadge as TagBadge };
