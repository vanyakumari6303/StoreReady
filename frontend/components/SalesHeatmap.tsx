"use client";

import React, { useMemo, useState } from "react";
import { SalesOrder } from "@/types/api";
import { COMPLETED_STATUSES } from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils/currency";

interface Props {
  orders: SalesOrder[];
}

export default function SalesHeatmap({ orders }: Props) {
  const [hoveredDay, setHoveredDay] = useState<{ date: string; dayLabel: string; revenue: number; count: number } | null>(null);

  const heatmapGrid = useMemo(() => {
    const completed = orders.filter((o) => COMPLETED_STATUSES.has(o.status.toLowerCase()));
    
    // Day maps
    const dayStats = new Map<string, { revenue: number; count: number }>();
    completed.forEach((o) => {
      const dayKey = o.created_at.slice(0, 10);
      const existing = dayStats.get(dayKey) ?? { revenue: 0, count: 0 };
      existing.revenue += Number(o.total_amount || 0);
      existing.count += 1;
      dayStats.set(dayKey, existing);
    });

    // Generate grid for the last 14 weeks (98 days) leading up to today
    const weeks: { days: { date: string; dayLabel: string; revenue: number; count: number }[] }[] = [];
    const today = new Date();
    
    // Find the Monday 14 weeks ago
    const startOffset = new Date(today);
    startOffset.setDate(today.getDate() - 97); // 14 weeks (98 days)
    const dayOfWeek = startOffset.getDay();
    const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startOffset.setDate(startOffset.getDate() - mondayOffset); // align to Monday

    let currentWeek: typeof weeks[0] = { days: [] };
    
    for (let i = 0; i < 98; i++) {
      const cursor = new Date(startOffset);
      cursor.setDate(startOffset.getDate() + i);
      const key = cursor.toISOString().slice(0, 10);
      const stats = dayStats.get(key) ?? { revenue: 0, count: 0 };
      
      const dayLabel = cursor.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });

      currentWeek.days.push({
        date: key,
        dayLabel,
        revenue: stats.revenue,
        count: stats.count,
      });

      if (currentWeek.days.length === 7) {
        weeks.push(currentWeek);
        currentWeek = { days: [] };
      }
    }

    return weeks;
  }, [orders]);

  const getColorLevel = (revenue: number) => {
    if (revenue === 0) return "bg-zinc-100 dark:bg-zinc-800";
    if (revenue < 1000) return "bg-sky-100 dark:bg-sky-950/40 text-sky-800 border-sky-200 dark:border-sky-900";
    if (revenue < 5000) return "bg-[#BFDDF0] dark:bg-[#BFDDF0]/20 text-[#8CC0EB] border-[#BFDDF0]/40";
    if (revenue < 15000) return "bg-[#8CC0EB] dark:bg-[#8CC0EB]/60 text-white border-sky-400";
    return "bg-indigo-600 dark:bg-indigo-700 text-white border-indigo-500 shadow-sm";
  };

  const dayNames = ["Mon", "", "Wed", "", "Fri", "", "Sun"];

  return (
    <div className="space-y-4">
      {/* Calendar Grid Container */}
      <div className="overflow-x-auto pb-2 scrollbar-thin">
        <div className="flex gap-2 min-w-[480px]">
          {/* Weekday Labels Column */}
          <div className="flex flex-col justify-between py-1 text-[10px] font-bold text-zinc-400 w-8">
            {dayNames.map((name, idx) => (
              <span key={idx} className="h-4 flex items-center">{name}</span>
            ))}
          </div>

          {/* Grid Columns */}
          <div className="flex-1 flex gap-1.5 justify-between">
            {heatmapGrid.map((week, weekIdx) => (
              <div key={weekIdx} className="flex flex-col gap-1.5 flex-1">
                {week.days.map((day) => (
                  <div
                    key={day.date}
                    onMouseEnter={() => setHoveredDay(day)}
                    onMouseLeave={() => setHoveredDay(null)}
                    className={`h-4.5 rounded-sm border border-transparent transition-all cursor-pointer hover:scale-110 ${getColorLevel(day.revenue)}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Grid Legend & Status tooltip */}
      <div className="flex items-center justify-between text-xs border-t border-zinc-100 dark:border-zinc-800 pt-3">
        {/* Dynamic Tooltip detail */}
        <div className="text-zinc-500 dark:text-zinc-400 font-bold min-h-5">
          {hoveredDay ? (
            <span>
              {hoveredDay.dayLabel}: <span className="text-zinc-950 dark:text-zinc-50">{hoveredDay.count} orders</span> (
              <span className="text-[#8CC0EB]">{formatCurrency(hoveredDay.revenue)}</span>)
            </span>
          ) : (
            <span className="text-zinc-400 font-medium">Hover over grids to explore day metrics</span>
          )}
        </div>

        {/* Legend Scale */}
        <div className="flex items-center gap-1.5 font-semibold text-zinc-400">
          <span>Less</span>
          <div className="w-3.5 h-3.5 rounded-xs bg-zinc-100 dark:bg-zinc-800" />
          <div className="w-3.5 h-3.5 rounded-xs bg-sky-100 dark:bg-sky-950/40" />
          <div className="w-3.5 h-3.5 rounded-xs bg-[#BFDDF0] dark:bg-[#BFDDF0]/20" />
          <div className="w-3.5 h-3.5 rounded-xs bg-[#8CC0EB] dark:bg-[#8CC0EB]/60" />
          <div className="w-3.5 h-3.5 rounded-xs bg-indigo-600" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
