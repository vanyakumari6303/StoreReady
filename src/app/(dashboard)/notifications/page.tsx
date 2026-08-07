"use client";

import React, { useState, useEffect } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info, RefreshCw } from "lucide-react";
import { fetchNotifications } from "@/lib/api/notifications";
import { Notification } from "@/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function NotificationsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNotifications();
      setNotifications(data);
    } catch (err: unknown) {
      console.error(err);
      const e = err as { response?: { data?: { detail?: string } }; message?: string };
      setError(
        e.response?.data?.detail ||
        e.message ||
        "Failed to load notifications from the backend API."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getIcon = (status: string, type: string) => {
    if (status.toLowerCase() === "failed") {
      return <XCircle className="w-5 h-5 text-rose-650 dark:text-rose-400" />;
    }
    
    switch (type.toLowerCase()) {
      case "low_stock":
      case "out_of_stock":
        return <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
      case "order_cancelled":
      case "payment_failed":
        return <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
      case "payment_completed":
      case "purchase_order_received":
      case "order_delivered":
        return <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
      default:
        return <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />;
    }
  };

  const getTypeStyles = (status: string, type: string) => {
    if (status.toLowerCase() === "failed") {
      return "bg-rose-50/50 dark:bg-rose-950/10 border-rose-100 dark:border-rose-950/20";
    }

    switch (type.toLowerCase()) {
      case "payment_completed":
      case "purchase_order_received":
      case "order_delivered":
        return "bg-emerald-50/50 dark:bg-emerald-950/10 border-emerald-100 dark:border-emerald-950/20";
      case "low_stock":
      case "out_of_stock":
        return "bg-amber-50/50 dark:bg-amber-950/10 border-amber-100 dark:border-amber-950/20";
      case "order_cancelled":
      case "payment_failed":
        return "bg-rose-50/50 dark:bg-rose-950/10 border-rose-100 dark:border-rose-950/20";
      default:
        return "bg-blue-50/50 dark:bg-blue-950/10 border-blue-100 dark:border-blue-950/20";
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <LoadingSpinner size="lg" />
        <p className="text-sm text-zinc-500 font-medium">Loading notifications from backend database...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 rounded-2xl border border-rose-100 dark:border-rose-950/20 bg-rose-50/30 dark:bg-rose-950/5 max-w-2xl mx-auto space-y-6 text-center">
        <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-sm">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-bold text-zinc-900 dark:text-white">API Connection Failure</h3>
          <p className="text-sm text-zinc-650 dark:text-zinc-400 leading-relaxed">
            {error}
          </p>
          <p className="text-xs text-zinc-400 dark:text-zinc-500">
            Please check your credentials in the header connection panel.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 rounded-xl text-sm font-semibold transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            System Notifications
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium">
            Monitor real-time system logs, checkout webhooks, and stock warning notifications.
          </p>
        </div>
      </div>

      {/* Notifications list */}
      <div className="space-y-4">
        {notifications.length > 0 ? (
          notifications.map((notif) => (
            <div
              key={notif.id}
              className={`flex items-start gap-4 p-5 rounded-2xl border transition-all duration-300 ${getTypeStyles(
                notif.status,
                notif.notification_type
              )}`}
            >
              <div className="p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/40 dark:border-zinc-850 shadow-sm flex-shrink-0">
                {getIcon(notif.status, notif.notification_type)}
              </div>

              <div className="flex-1 space-y-1.5 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h3 className="font-bold text-zinc-900 dark:text-white flex items-center gap-2 min-w-0">
                    <span className="truncate">
                      {notif.subject || notif.notification_type.replace(/_/g, " ").toUpperCase()}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-xxs font-extrabold tracking-wider ${
                      notif.status.toLowerCase() === "sent"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400"
                        : notif.status.toLowerCase() === "pending"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/20 dark:text-amber-400"
                        : "bg-rose-100 text-rose-800 dark:bg-rose-950/20 dark:text-rose-400"
                    }`}>
                      {notif.status.toUpperCase()}
                    </span>
                  </h3>
                  <span className="text-xs text-zinc-400 dark:text-zinc-500 font-medium flex-shrink-0">
                    {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (
                    {new Date(notif.created_at).toLocaleDateString()})
                  </span>
                </div>
                <p className="text-sm text-zinc-650 dark:text-zinc-400 font-medium leading-relaxed">
                  {notif.message}
                </p>
                <div className="text-xxs text-zinc-400 dark:text-zinc-500 font-semibold uppercase tracking-wider flex items-center gap-3 pt-1">
                  <span>Channel: {notif.channel}</span>
                  {notif.recipient && <span>Recipient: {notif.recipient}</span>}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="p-12 text-center text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl">
            No notifications registered in the database.
          </div>
        )}
      </div>
    </div>
  );
}
