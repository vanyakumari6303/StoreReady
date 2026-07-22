"use client";

import React, { useState, useEffect } from "react";
import { 
  ShoppingBag, 
  User, 
  MapPin, 
  Phone, 
  Mail, 
  PackageCheck, 
  Truck, 
  Clock, 
  ChevronRight, 
  X, 
  AlertTriangle, 
  RefreshCw
} from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { fetchCustomerProfile, fetchCustomerDashboard, fetchCustomerOrders, fetchCustomerOrderDetails } from "@/lib/api/customer-portal";
import { CustomerProfile, CustomerDashboardSummary, SalesOrder } from "@/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import { formatCurrency } from "@/lib/utils/currency";

export default function CustomerPortalPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [dashboard, setDashboard] = useState<CustomerDashboardSummary | null>(null);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<SalesOrder | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [profData, dashData, ordersData] = await Promise.all([
        fetchCustomerProfile(),
        fetchCustomerDashboard(),
        fetchCustomerOrders()
      ]);
      setProfile(profData);
      setDashboard(dashData);
      setOrders(ordersData);
    } catch (err) {
      console.error(err);
      const error = err as { response?: { data?: { detail?: string } }; message?: string };
      setError(
        error.response?.data?.detail ||
        error.message ||
        "Failed to load customer portal data from the backend."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleViewOrderDetails = async (orderId: string) => {
    try {
      const data = await fetchCustomerOrderDetails(orderId);
      setSelectedOrder(data);
    } catch (err) {
      console.error(err);
      alert("Failed to load order details. Please try again.");
    }
  };

  const filteredOrders = orders.filter((order) =>
    (order.order_number || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusStyles = (status: string) => {
    switch (status.toLowerCase()) {
      case "delivered":
      case "completed":
        return "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400";
      case "shipped":
        return "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400";
      case "processing":
      case "packed":
        return "bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400";
      case "cancelled":
        return "bg-zinc-100 dark:bg-zinc-800 text-zinc-550 dark:text-zinc-400";
      default:
        return "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400";
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <LoadingSpinner size="lg" />
        <p className="text-sm text-zinc-550 dark:text-zinc-400 font-semibold">Retrieving portal access metrics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 rounded-2xl border border-rose-100 dark:border-rose-950/20 bg-rose-50/30 dark:bg-rose-950/5 max-w-2xl mx-auto space-y-6 text-center">
        <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-650 dark:text-rose-400 flex items-center justify-center mx-auto shadow-sm animate-bounce">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Customer Portal Offline</h3>
          <p className="text-sm text-zinc-655 dark:text-zinc-400 leading-relaxed">
            {error}
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-lg shadow-indigo-600/10"
          >
            <RefreshCw className="w-4 h-4" /> Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Profile Sidebar */}
      <div className="lg:col-span-1 space-y-6">
        <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-600/5 rounded-full blur-2xl -mr-6 -mt-6"></div>
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 rounded-2xl border border-indigo-100/50 dark:border-indigo-900/40">
              <User className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-zinc-900 dark:text-white leading-tight">
                {profile?.name || user?.full_name || "Valued Customer"}
              </h3>
              <p className="text-xs text-zinc-400 dark:text-zinc-500 font-bold uppercase tracking-wider mt-1">
                Active Client Profile
              </p>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-zinc-100 dark:border-zinc-800 space-y-4 text-sm font-medium">
            <div className="flex items-center gap-3 text-zinc-655 dark:text-zinc-400">
              <Mail className="w-4 h-4 flex-shrink-0 text-zinc-400" />
              <span className="truncate">{profile?.email || user?.email || "No Email"}</span>
            </div>
            {profile?.phone && (
              <div className="flex items-center gap-3 text-zinc-655 dark:text-zinc-400">
                <Phone className="w-4 h-4 flex-shrink-0 text-zinc-400" />
                <span>{profile.phone}</span>
              </div>
            )}
            {profile?.address && (
              <div className="flex items-start gap-3 text-zinc-655 dark:text-zinc-400">
                <MapPin className="w-4 h-4 flex-shrink-0 text-zinc-400 mt-0.5" />
                <span className="leading-relaxed">{profile.address}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Stats and Orders Section */}
      <div className="lg:col-span-3 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm space-y-1">
            <div className="text-xs text-zinc-450 dark:text-zinc-500 font-bold uppercase tracking-wider">Total Spend</div>
            <div className="text-lg font-extrabold text-zinc-900 dark:text-white">
              {formatCurrency(dashboard?.total_spend || 0)}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm space-y-1">
            <div className="text-xs text-zinc-450 dark:text-zinc-500 font-bold uppercase tracking-wider">Total Orders</div>
            <div className="text-lg font-extrabold text-zinc-900 dark:text-white">
              {dashboard?.total_orders || 0}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm space-y-1">
            <div className="text-xs text-zinc-450 dark:text-zinc-500 font-bold uppercase tracking-wider">Pending</div>
            <div className="text-lg font-extrabold text-zinc-900 dark:text-white flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-500" />
              {dashboard?.pending_orders || 0}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm space-y-1">
            <div className="text-xs text-zinc-450 dark:text-zinc-500 font-bold uppercase tracking-wider">Shipped</div>
            <div className="text-lg font-extrabold text-zinc-900 dark:text-white flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-blue-500" />
              {dashboard?.shipped_orders || 0}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm space-y-1">
            <div className="text-xs text-zinc-450 dark:text-zinc-500 font-bold uppercase tracking-wider">Delivered</div>
            <div className="text-lg font-extrabold text-zinc-900 dark:text-white flex items-center gap-1.5">
              <PackageCheck className="w-4 h-4 text-emerald-500" />
              {dashboard?.delivered_orders || 0}
            </div>
          </div>
        </div>

        {/* Orders Table */}
        <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="font-extrabold text-lg text-zinc-900 dark:text-white">Your Orders</h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Track and review your transaction purchase history.</p>
            </div>
            <div className="relative w-full sm:max-w-xs">
              <input
                type="text"
                placeholder="Search orders..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3.5 py-1.5 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-zinc-150 dark:border-zinc-850">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-150 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/20 text-zinc-500 dark:text-zinc-400 text-xs font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Order Number</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4">Total Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {filteredOrders.length > 0 ? (
                  filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-indigo-600 dark:text-indigo-400">
                        {order.order_number}
                      </td>
                      <td className="py-3.5 px-4 text-zinc-550 dark:text-zinc-400">
                        {new Date(order.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 font-extrabold">
                        {formatCurrency(order.total_amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusStyles(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleViewOrderDetails(order.id)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-855 dark:hover:text-indigo-300"
                        >
                          Details <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-zinc-450 dark:text-zinc-500">
                      No matching purchases found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-2xl p-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="space-y-1">
                <h3 className="text-lg font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  Order {selectedOrder.order_number} Details
                </h3>
                <p className="text-xs text-zinc-400 font-medium">ID: {selectedOrder.id}</p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1 rounded-lg hover:bg-zinc-150 dark:hover:bg-zinc-800 text-zinc-450 hover:text-zinc-650"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Lifecycle Progress Bar */}
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-150 dark:border-zinc-850/50 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-450 flex items-center gap-1">
                <Truck className="w-4 h-4 text-indigo-500" /> Shipment status tracking timeline
              </h4>
              <div className="relative flex items-center justify-between">
                {/* Background Line */}
                <div className="absolute left-0 right-0 h-1 bg-zinc-200 dark:bg-zinc-800 z-0 top-1/2 -translate-y-1/2 rounded-full"></div>
                
                {/* Lifecycle Milestones */}
                {[
                  { label: "Ordered", date: selectedOrder.created_at, color: "text-amber-500 bg-amber-500" },
                  { label: "Processing", date: selectedOrder.processing_at, color: "text-indigo-500 bg-indigo-500" },
                  { label: "Packed", date: selectedOrder.packed_at, color: "text-indigo-650 bg-indigo-600" },
                  { label: "Shipped", date: selectedOrder.shipped_at, color: "text-blue-500 bg-blue-500" },
                  { label: "Delivered", date: selectedOrder.delivered_at, color: "text-emerald-500 bg-emerald-500" }
                ].map((step, idx) => {
                  const isActive = !!step.date;
                  return (
                    <div key={idx} className="flex flex-col items-center z-10 space-y-1.5 relative">
                      <div className={`w-4 h-4 rounded-full border-4 border-white dark:border-zinc-900 ${
                        isActive ? step.color : "bg-zinc-350 dark:bg-zinc-700 text-zinc-400"
                      } transition-all duration-300`}></div>
                      <div className="text-[10px] font-bold text-center">
                        <span className={`block ${isActive ? "text-zinc-900 dark:text-zinc-150" : "text-zinc-400 dark:text-zinc-600"}`}>
                          {step.label}
                        </span>
                        {step.date ? (
                          <span className="text-[8px] text-zinc-400 font-normal">
                            {new Date(step.date).toLocaleDateString()}
                          </span>
                        ) : (
                          <span className="text-[8px] text-zinc-400 font-normal dark:text-zinc-650">Pending</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Items Summary Table */}
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-250">Line Items</h4>
              <div className="border border-zinc-150 dark:border-zinc-800 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-150 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/20 font-semibold text-zinc-550">
                      <th className="py-2 px-3">Product ID</th>
                      <th className="py-2 px-3 text-right">Quantity</th>
                      <th className="py-2 px-3 text-right">Unit Price</th>
                      <th className="py-2 px-3 text-right">Total Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOrder.items && selectedOrder.items.length > 0 ? (
                      selectedOrder.items.map((item) => (
                        <tr key={item.id} className="border-b border-zinc-100 dark:border-zinc-850">
                          <td className="py-2 px-3 font-mono text-xxs text-zinc-450 truncate max-w-[120px]">{item.product_id}</td>
                          <td className="py-2 px-3 text-right font-medium">{item.quantity} units</td>
                          <td className="py-2 px-3 text-right font-medium">{formatCurrency(item.unit_price)}</td>
                          <td className="py-2 px-3 text-right font-bold">{formatCurrency(item.quantity * item.unit_price)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="py-4 text-center text-zinc-500">No items found in this order.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial summary breakdown */}
            <div className="flex justify-end pt-2">
              <div className="w-full sm:max-w-xs text-xs space-y-2 font-medium text-zinc-655 dark:text-zinc-400">
                <div className="flex justify-between">
                  <span>Subtotal Amount:</span>
                  <span>{formatCurrency(selectedOrder.subtotal_amount)}</span>
                </div>
                {selectedOrder.tax_amount > 0 && (
                  <div className="flex justify-between">
                    <span>Estimated Tax:</span>
                    <span>+{formatCurrency(selectedOrder.tax_amount)}</span>
                  </div>
                )}
                {selectedOrder.discount_amount > 0 && (
                  <div className="flex justify-between text-emerald-650 dark:text-emerald-400">
                    <span>Discount Deduction:</span>
                    <span>-{formatCurrency(selectedOrder.discount_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-extrabold text-zinc-900 dark:text-white pt-2 border-t border-zinc-150 dark:border-zinc-800">
                  <span>Grand Total:</span>
                  <span>{formatCurrency(selectedOrder.total_amount)}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-850 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 rounded-xl font-bold text-xs transition-colors"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
