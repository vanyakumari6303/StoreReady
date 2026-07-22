"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  getCrmNotifications,
  getUnreadCount,
  markAllRead,
  markNotificationRead,
  clearAllNotifications,
} from "@/lib/crm/notifications";
import { CrmNotification } from "@/lib/crm/types";
import { Bell, X, CheckCheck, Trash2, ArrowRight } from "lucide-react";

export default function CrmNotificationBell() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<CrmNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const panelRef = useRef<HTMLDivElement>(null);

  // Update `now` every minute so relativeTime stays pure
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const refresh = () => {
    setNotifications(getCrmNotifications());
    setUnread(getUnreadCount());
  };

  useEffect(() => {
    refresh();
    // Poll every 30 seconds to catch birthday/reminder checks
    const interval = setInterval(refresh, 30_000);
    return () => clearInterval(interval);
  }, []);

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [isOpen]);

  const handleOpen = () => {
    setIsOpen((v) => !v);
    if (!isOpen) refresh();
  };

  const handleMarkAllRead = () => {
    markAllRead();
    refresh();
  };

  const handleClear = () => {
    clearAllNotifications();
    refresh();
  };

  const handleNotifClick = (n: CrmNotification) => {
    markNotificationRead(n.id);
    refresh();
    router.push(`/customers/${n.customerId}`);
    setIsOpen(false);
  };

  const relativeTime = (iso: string) => {
    const ms = now - new Date(iso).getTime();
    const mins = Math.round(ms / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.round(hrs / 24)}d ago`;
  };

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell Button */}
      <button
        id="crm-notification-bell"
        onClick={handleOpen}
        className="relative p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all"
        title="CRM Notifications"
      >
        <Bell className={`w-5 h-5 ${unread > 0 ? "text-indigo-500" : "text-zinc-500"}`} />
        {unread > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center leading-none">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {/* Notification Panel Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 rounded-2xl border bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-100 dark:border-zinc-800">
            <div>
              <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider">
                CRM Alerts
              </h4>
              <p className="text-[9px] text-zinc-400 font-semibold">
                {unread > 0 ? `${unread} unread` : "All caught up"}
              </p>
            </div>
            <div className="flex gap-1.5">
              {unread > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-indigo-500"
                  title="Mark all read"
                >
                  <CheckCheck className="w-4 h-4" />
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={handleClear}
                  className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-rose-500"
                  title="Clear all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Notification List */}
          <div className="max-h-[380px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-10 text-center">
                <Bell className="w-8 h-8 mx-auto mb-2 text-zinc-200 dark:text-zinc-700" />
                <p className="text-[10px] text-zinc-400 font-black uppercase tracking-wider">
                  No CRM alerts yet
                </p>
                <p className="text-[9px] text-zinc-300 dark:text-zinc-600 mt-0.5">
                  Tier upgrades, wallet credits & reminders will appear here
                </p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => handleNotifClick(n)}
                    className={`w-full text-left px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-850 transition-all flex gap-3 items-start ${
                      !n.read ? "bg-indigo-50/30 dark:bg-indigo-950/10" : ""
                    }`}
                  >
                    <span className="text-lg flex-shrink-0 leading-none mt-0.5">{n.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-xs leading-snug ${
                          n.read
                            ? "font-semibold text-zinc-600 dark:text-zinc-400"
                            : "font-extrabold text-zinc-900 dark:text-zinc-100"
                        }`}
                      >
                        {n.message}
                      </p>
                      <p className="text-[9px] text-zinc-400 font-bold mt-0.5">
                        {relativeTime(n.timestamp)}
                      </p>
                    </div>
                    {!n.read && (
                      <span className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0 mt-1" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-2.5 border-t border-zinc-100 dark:border-zinc-800">
              <button
                onClick={() => { router.push("/customers"); setIsOpen(false); }}
                className="text-[10px] font-black text-indigo-500 hover:text-indigo-700 uppercase tracking-wider flex items-center gap-1"
              >
                View All Customers <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
