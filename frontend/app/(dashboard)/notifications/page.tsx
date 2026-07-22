"use client";

import React, { useState, useEffect } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info } from "lucide-react";
import { fetchNotifications } from "@/lib/api/notifications";
import { Notification } from "@/types/api";
import { PageHeader, ErrorPanel, EmptyState, TableSkeleton } from "@/components/ui";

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
    } catch (err) {
      console.error(err);
      const error = err as { response?: { data?: { detail?: string } }; message?: string };
      setError(
        error.response?.data?.detail ||
        error.message ||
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
      return <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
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
      <div className="space-y-6">
        <PageHeader
          title="System Notifications"
          subtitle="Monitor real-time system logs, checkout webhooks, and stock warning notifications."
        />
        <div className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <TableSkeleton rows={4} cols={3} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="System Notifications"
          subtitle="Monitor real-time system logs, checkout webhooks, and stock warning notifications."
        />
        <ErrorPanel message={error} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Notifications"
        subtitle="Monitor real-time system logs, checkout webhooks, and stock warning notifications."
      />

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
              <div className="p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/40 dark:border-zinc-800 shadow-sm flex-shrink-0">
                {getIcon(notif.status, notif.notification_type)}
              </div>

              <div className="flex-1 space-y-1.5 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h3 className="font-bold text-zinc-900 dark:text-white flex items-center gap-2 min-w-0">
                    <span className="truncate">
                      {notif.subject || notif.notification_type.replace(/_/g, " ").toUpperCase()}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold tracking-wider ${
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
                <div className="text-[10px] text-zinc-400 dark:text-zinc-500 font-semibold uppercase tracking-wider flex items-center gap-3 pt-1">
                  <span>Channel: {notif.channel}</span>
                  {notif.recipient && <span>Recipient: {notif.recipient}</span>}
                </div>
              </div>
            </div>
          ))
        ) : (
          <EmptyState
            title="No Notifications Found"
            description="There are currently no webhook transaction logs or low stock alert messages registered."
          />
        )}
      </div>
    </div>
  );
}
