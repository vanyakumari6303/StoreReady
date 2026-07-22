"use client";

import React, { useState } from "react";
import { Promotion } from "@/lib/promotions/types";
import { ChevronLeft, ChevronRight, HelpCircle } from "lucide-react";
import PromotionStatusBadge from "./PromotionStatusBadge";

interface Props {
  promotions: Promotion[];
}

export default function PromotionCalendar({ promotions }: Props) {
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  // Get total days in currently selected month
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();

  // Find active promotions that fall in this day
  const getPromotionsForDay = (day: number) => {
    const targetDate = new Date(currentYear, currentMonth, day);
    targetDate.setHours(12, 0, 0, 0); // normalize timezone checks

    return promotions.filter((p) => {
      const start = new Date(p.schedule.startDate);
      const end = new Date(p.schedule.endDate);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      return targetDate >= start && targetDate <= end;
    });
  };

  const getCalendarPillStyle = (promo: Promotion) => {
    const val = promo.status;
    if (val === "running") {
      return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/30";
    }
    if (val === "scheduled") {
      return "bg-blue-50 text-blue-700 dark:bg-blue-950/20 border-blue-100 dark:border-blue-900/30";
    }
    if (val === "paused") {
      return "bg-amber-50 text-amber-700 dark:bg-amber-950/20 border-amber-100 dark:border-amber-900/30";
    }
    return "bg-zinc-50 text-zinc-500 border-zinc-200";
  };

  return (
    <div
      className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4"
    >
      {/* Header Selector */}
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider">
          Campaign Timing Timeline
        </h3>

        <div className="flex items-center gap-3">
          <button
            onClick={handlePrevMonth}
            className="p-1 border rounded-lg hover:bg-zinc-50"
          >
            <ChevronLeft className="w-4 h-4 text-zinc-500" />
          </button>
          <span className="text-xs font-extrabold text-zinc-850 dark:text-zinc-150">
            {monthNames[currentMonth]} {currentYear}
          </span>
          <button
            onClick={handleNextMonth}
            className="p-1 border rounded-lg hover:bg-zinc-50"
          >
            <ChevronRight className="w-4 h-4 text-zinc-500" />
          </button>
        </div>
      </div>

      {/* Weekday Titles */}
      <div className="grid grid-cols-7 gap-1 text-center font-black text-[9px] uppercase tracking-wider text-zinc-400">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1">
        {/* Fill Empty Indices */}
        {Array.from({ length: firstDayIndex }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className="aspect-square border border-zinc-100/50 dark:border-zinc-850/50 bg-zinc-50/10 rounded-xl"
          />
        ))}

        {/* Calendar Days */}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const dayPromos = getPromotionsForDay(day);

          return (
            <div
              key={`day-${day}`}
              className="aspect-square border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 rounded-xl p-1.5 flex flex-col justify-between hover:border-zinc-300 transition-colors"
            >
              <span className="text-[10px] font-black text-zinc-400 dark:text-zinc-500">
                {day}
              </span>
              <div className="flex flex-col gap-0.5 max-h-[80%] overflow-y-auto">
                {dayPromos.slice(0, 3).map((p) => (
                  <div
                    key={p.id}
                    className={`text-[8px] font-extrabold truncate px-1 rounded border leading-none py-0.5 ${getCalendarPillStyle(
                      p
                    )}`}
                    title={`${p.name} - ${p.status}`}
                  >
                    {p.name}
                  </div>
                ))}
                {dayPromos.length > 3 && (
                  <div className="text-[7px] font-bold text-zinc-400 text-center">
                    +{dayPromos.length - 3} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Color Code Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[9px] font-bold text-zinc-400 uppercase tracking-wider pt-2 border-t">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded bg-emerald-500" />
          <span>Running</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded bg-blue-500" />
          <span>Scheduled</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded bg-amber-500" />
          <span>Paused</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded bg-zinc-350" />
          <span>Expired</span>
        </div>
      </div>
    </div>
  );
}
