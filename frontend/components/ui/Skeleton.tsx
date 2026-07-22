"use client";

import React from "react";

interface SkeletonProps {
  className?: string;
  variant?: "text" | "rectangular" | "circular";
  width?: string | number;
  height?: string | number;
}

export default function Skeleton({
  className = "",
  variant = "rectangular",
  width,
  height,
}: SkeletonProps) {
  const shapeClass =
    variant === "circular"
      ? "rounded-full"
      : variant === "text"
      ? "rounded h-3 w-3/4 mb-2"
      : "rounded-xl";

  return (
    <div
      className={`animate-pulse bg-zinc-200 dark:bg-zinc-800 ${shapeClass} ${className}`}
      style={{
        width: width !== undefined ? width : undefined,
        height: height !== undefined ? height : undefined,
      }}
    />
  );
}

export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="w-full space-y-3.5 animate-pulse">
      {/* Header mock */}
      <div className="flex gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-6 flex-1 bg-zinc-200 dark:bg-zinc-850" />
        ))}
      </div>
      {/* Rows mock */}
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex gap-4 items-center py-2.5 border-b border-zinc-100 dark:border-zinc-850">
            {Array.from({ length: cols }).map((_, c) => (
              <Skeleton key={c} className="h-4 flex-1 bg-zinc-100/80 dark:bg-zinc-900/60" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function GridSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 animate-pulse">
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="p-3 border rounded-xl bg-white dark:bg-zinc-900 border-zinc-150 dark:border-zinc-850/80 space-y-2">
          <Skeleton className="h-3 w-1/2 bg-zinc-100 dark:bg-zinc-850" />
          <Skeleton className="h-6 w-3/4 bg-zinc-200 dark:bg-zinc-850" />
          <Skeleton className="h-3 w-2/3 bg-zinc-100 dark:bg-zinc-850" />
        </div>
      ))}
    </div>
  );
}
