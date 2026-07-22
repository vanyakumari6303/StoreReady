"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Search,
  Filter,
  Download,
  ShoppingCart,
  Plus,
  ArrowRight,
  ClipboardList,
} from "lucide-react";
import {
  fetchOrders,
  updateOrderStatus,
  cancelOrder,
  deleteOrder,
  updateOrder,
} from "@/lib/api/orders";
import { fetchCustomers } from "@/lib/api/customers";
import { fetchProducts } from "@/lib/api/inventory";
import { SalesOrder, Customer, Product } from "@/types/api";
import { formatCurrency } from "@/lib/utils/currency";
import {
  PageHeader,
  StatCard,
  ErrorPanel,
  EmptyState,
  StatusBadge,
  TableSkeleton,
  useToast,
} from "@/components/ui";

// Components
import CreateOrderModal from "@/components/orders/CreateOrderModal";
import OrderDetailsDrawer from "@/components/orders/OrderDetailsDrawer";
import FulfillmentQueue from "@/components/orders/FulfillmentQueue";
import BulkOperationsBar from "@/components/orders/BulkOperationsBar";

export default function OrdersPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  // View state: "all" or "queue"
  const [activeTab, setActiveTab] = useState<"all" | "queue">("all");

  // Filters State
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");

  // Selection & Selection Details
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<SalesOrder | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const { toast } = useToast();

  const productsMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const customersMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const ordersData = await fetchOrders();
      setOrders(ordersData);

      const custData = await fetchCustomers();
      setCustomers(custData);

      const prodData = await fetchProducts();
      setProducts(prodData);
    } catch (err) {
      console.error(err);
      setError("Failed to synchronize checkout transactions or customer records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateStatus = async (orderId: string, nextStatus: string) => {
    try {
      await updateOrderStatus(orderId, nextStatus);
      toast(`Order status updated to ${nextStatus}`, "success");
      loadData();
    } catch (err) {
      console.error(err);
      toast("Failed to update status on backend database.", "error");
    }
  };

  const handleDuplicate = async (original: SalesOrder) => {
    // Duplicate not fully supported by backend mutation without raw parameters, alert
    toast("Manual order duplication is simulated for reference.", "warning");
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await cancelOrder(orderId);
      toast("Order cancelled successfully.", "success");
      loadData();
    } catch (err) {
      console.error(err);
      toast("Failed to cancel order.", "error");
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteOrder(orderId);
      toast("Order deleted successfully.", "success");
      loadData();
    } catch (err) {
      console.error(err);
      toast("Failed to delete order from backend database.", "error");
    }
  };

  // ─── Analytics calculations ───────────────────────────────────────────────
  const kpis = useMemo(() => {
    const totalCount = orders.length;
    const pendingCount = orders.filter((o) =>
      ["pending", "pending_payment"].includes(o.status.toLowerCase())
    ).length;
    const processingCount = orders.filter((o) => o.status.toLowerCase() === "processing").length;
    const deliveredCount = orders.filter((o) =>
      ["completed", "delivered"].includes(o.status.toLowerCase())
    ).length;
    const cancelledCount = orders.filter((o) =>
      ["cancelled", "refunded"].includes(o.status.toLowerCase())
    ).length;

    // Filter today's sales
    const todayStr = new Date().toDateString();
    const todayOrders = orders.filter((o) => new Date(o.created_at).toDateString() === todayStr);
    const todayRevenue = todayOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

    const totalRevenue = orders
      .filter((o) => ["completed", "delivered"].includes(o.status.toLowerCase()))
      .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
    const completedOrders = orders.filter((o) =>
      ["completed", "delivered"].includes(o.status.toLowerCase())
    );
    const aov = completedOrders.length > 0 ? totalRevenue / completedOrders.length : 0;

    return {
      totalCount,
      pendingCount,
      processingCount,
      deliveredCount,
      cancelledCount,
      todayOrdersCount: todayOrders.length,
      todayRevenue,
      aov,
    };
  }, [orders]);

  // ─── Advanced Filtering Layer ─────────────────────────────────────────────
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      // 1. Text Search matches ID, Customer, Phone, or Product name
      const cust = customersMap.get(order.customer_id);
      const oNum = (order.order_number || "").toLowerCase();
      const cName = (cust?.name || "").toLowerCase();
      const cPhone = (cust?.phone || "").toLowerCase();
      const matchesSearch =
        oNum.includes(searchTerm.toLowerCase()) ||
        cName.includes(searchTerm.toLowerCase()) ||
        cPhone.includes(searchTerm.toLowerCase()) ||
        order.items?.some((item) => {
          const prod = productsMap.get(item.product_id);
          return (prod?.name || "").toLowerCase().includes(searchTerm.toLowerCase());
        });

      if (!matchesSearch) return false;

      // 2. Status dropdown
      if (statusFilter !== "all") {
        if (statusFilter === "pending") {
          if (!["pending", "pending_payment"].includes(order.status.toLowerCase())) return false;
        } else if (order.status.toLowerCase() !== statusFilter) {
          return false;
        }
      }

      // 3. Payment dropdown: paid is completed status/delivered, unpaid is pending
      if (paymentFilter !== "all") {
        const isPaid = !["pending", "pending_payment"].includes(order.status.toLowerCase());
        if (paymentFilter === "paid" && !isPaid) return false;
        if (paymentFilter === "unpaid" && isPaid) return false;
      }

      // 4. Date ranges
      if (dateFilter !== "all") {
        const oDate = new Date(order.created_at);
        const now = new Date();
        if (dateFilter === "today") {
          const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          if (oDate < today) return false;
        } else if (dateFilter === "7d") {
          const limit = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          if (oDate < limit) return false;
        } else if (dateFilter === "30d") {
          const limit = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          if (oDate < limit) return false;
        } else if (dateFilter === "thisMonth") {
          const start = new Date(now.getFullYear(), now.getMonth(), 1);
          if (oDate < start) return false;
        }
      }

      return true;
    });
  }, [orders, searchTerm, statusFilter, paymentFilter, dateFilter, customersMap, productsMap]);

  // ─── Export utilities ─────────────────────────────────────────────────────
  const handleExport = (format: "csv" | "json", target: "selected" | "filtered" | "all") => {
    const listToExport =
      target === "selected"
        ? orders.filter((o) => selectedIds.includes(o.id))
        : target === "filtered"
        ? filteredOrders
        : orders;

    if (listToExport.length === 0) {
      toast("No data to export.", "warning");
      return;
    }

    if (format === "json") {
      const blob = new Blob([JSON.stringify(listToExport, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `storeready_orders_${target}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else {
      // CSV format
      const headers = ["Order No", "Customer", "Status", "Items Count", "Subtotal", "Tax", "Discount", "Total Due", "Date"];
      const rows = listToExport.map((o) => {
        const cust = customersMap.get(o.customer_id);
        const itemsSummary = o.items?.map((i) => i.quantity).reduce((s, q) => s + q, 0) ?? 0;
        return [
          o.order_number,
          cust?.name || "Guest Checkout",
          o.status,
          itemsSummary,
          o.subtotal_amount,
          o.tax_amount,
          o.discount_amount,
          o.total_amount,
          o.created_at,
        ];
      });

      const csvContent = [headers.join(","), ...rows.map((r) => r.map((cell) => `"${cell}"`).join(","))].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `storeready_orders_${target}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredOrders.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredOrders.map((o) => o.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Order Management"
          subtitle="Process checkouts, manage fulfillment lifecycles, and compile store invoices."
        />
        <div className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <TableSkeleton rows={6} cols={5} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Order Management"
          subtitle="Process checkouts, manage fulfillment lifecycles, and compile store invoices."
        />
        <ErrorPanel message={error} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title block */}
      <PageHeader
        title="Order Management"
        subtitle="Process checkouts, manage fulfillment lifecycles, and compile store invoices."
        actions={
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-950 dark:bg-zinc-800 border border-zinc-900 dark:border-zinc-750 text-white text-xs font-bold shadow-lg hover:bg-zinc-900 transition-all"
          >
            <Plus className="w-4 h-4" /> Create Manual Order
          </button>
        }
      />

      {/* KPI stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-8 gap-3">
        <StatCard label="Total Orders" value={kpis.totalCount} sub="Lifetime checkout volume" />
        <StatCard label="Pending" value={kpis.pendingCount} sub="Unpaid / Unconfirmed" />
        <StatCard label="Processing" value={kpis.processingCount} sub="Fulfillment queue" color="var(--sr-primary)" />
        <StatCard label="Delivered" value={kpis.deliveredCount} sub="Completed checkout" color="var(--sr-success)" />
        <StatCard label="Cancelled" value={kpis.cancelledCount} sub="Refunded / Cancelled" color="var(--sr-error)" />
        <StatCard label="Today's Orders" value={kpis.todayOrdersCount} sub="Placed today" />
        <StatCard label="Today's Revenue" value={formatCurrency(kpis.todayRevenue)} sub="Prepaid sales" color="var(--sr-success)" />
        <StatCard label="Average AOV" value={formatCurrency(kpis.aov)} sub="Completed order mean" />
      </div>

      {/* Tab Navigation (All Orders vs Queue) */}
      <div className="flex border-b border-zinc-200 dark:border-zinc-800 gap-6 text-xs font-bold">
        <button
          onClick={() => setActiveTab("all")}
          className={`pb-3 border-b-2 px-1 transition-all ${
            activeTab === "all"
              ? "border-zinc-950 dark:border-zinc-100 text-zinc-950 dark:text-zinc-50"
              : "border-transparent text-zinc-450 hover:text-zinc-600"
          }`}
        >
          All Orders ({filteredOrders.length})
        </button>
        <button
          onClick={() => setActiveTab("queue")}
          className={`pb-3 border-b-2 px-1 transition-all flex items-center gap-1.5 ${
            activeTab === "queue"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-zinc-450 hover:text-zinc-650"
          }`}
        >
          <ClipboardList className="w-4 h-4" /> Fulfillment Queue ({kpis.processingCount})
        </button>
      </div>

      {activeTab === "queue" ? (
        <FulfillmentQueue
          orders={orders}
          customersMap={customersMap}
          productsMap={productsMap}
          onOperationComplete={loadData}
          onViewDetails={(o: SalesOrder) => setSelectedOrder(o)}
        />
      ) : (
        <>
          {/* Control Actions Bar */}
          <div
            className="flex flex-col sm:flex-row gap-4 justify-between items-center p-4 rounded-xl border"
            style={{
              backgroundColor: "var(--sr-surface)",
              borderColor: "var(--sr-border)",
            }}
          >
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <input
                type="text"
                placeholder="Search orders, clients, products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending / Unpaid</option>
                <option value="processing">Processing</option>
                <option value="packed">Packed</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
                <option value="refunded">Refunded</option>
              </select>

              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
              >
                <option value="all">All Dates</option>
                <option value="today">Today</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="thisMonth">This Month</option>
              </select>

              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
              >
                <option value="all">Payment Status</option>
                <option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleExport("csv", "filtered")}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-bold hover:bg-zinc-50 dark:hover:bg-zinc-850"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
          </div>

          {/* Orders Listing Grid */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-900 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-semibold">
                <thead>
                  <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/20 text-zinc-450 text-[10px] uppercase tracking-wider">
                    <th className="p-4 w-12 text-center">
                      <input
                        type="checkbox"
                        checked={filteredOrders.length > 0 && selectedIds.length === filteredOrders.length}
                        onChange={toggleSelectAll}
                        className="rounded"
                      />
                    </th>
                    <th className="p-4">Order Code</th>
                    <th className="p-4">Customer Details</th>
                    <th className="p-4">Status Badge</th>
                    <th className="p-4 text-center">Purchased Items</th>
                    <th className="p-4 text-right">Total Due</th>
                    <th className="p-4">Date Placed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-zinc-750 dark:text-zinc-350">
                  {filteredOrders.length > 0 ? (
                    filteredOrders.map((order) => {
                      const cust = customersMap.get(order.customer_id);
                      const isSelected = selectedIds.includes(order.id);
                      const itemsCount = order.items?.reduce((s, i) => s + i.quantity, 0) ?? 0;

                      return (
                        <tr
                          key={order.id}
                          className={`hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30 transition-colors cursor-pointer ${
                            isSelected ? "bg-indigo-50/10" : ""
                          }`}
                          onClick={() => setSelectedOrder(order)}
                        >
                          <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectRow(order.id)}
                              className="rounded"
                            />
                          </td>
                          <td className="p-4 font-extrabold text-zinc-950 dark:text-zinc-50">
                            {order.order_number}
                          </td>
                          <td className="p-4">
                            <div className="font-extrabold text-zinc-950 dark:text-zinc-50">
                              {cust?.name || "Guest Checkout"}
                            </div>
                            {cust?.phone && <div className="text-[10px] text-zinc-400 mt-0.5">{cust.phone}</div>}
                          </td>
                          <td className="p-4">
                            <StatusBadge status={order.status} />
                          </td>
                          <td className="p-4 text-center font-extrabold">{itemsCount} items</td>
                          <td className="p-4 text-right font-extrabold text-zinc-950 dark:text-zinc-50">
                            {formatCurrency(order.total_amount)}
                          </td>
                          <td className="p-4 text-zinc-450 font-bold">
                            {new Date(order.created_at).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} className="p-0">
                        <EmptyState
                          title="No Orders Found"
                          description="No matching transaction orders found in store fulfillment database."
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Manual creation modal */}
      <CreateOrderModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={(msg) => {
          toast(msg || "Order created successfully!", "success");
          loadData();
        }}
      />

      {/* Order details Drawer view */}
      {selectedOrder && (
        <OrderDetailsDrawer
          isOpen={selectedOrder !== null}
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          customer={customersMap.get(selectedOrder.customer_id)}
          productsMap={productsMap}
          onOperationComplete={loadData}
          onDuplicate={handleDuplicate}
        />
      )}

      {/* Bulk Operations Toolbar overlay */}
      {selectedIds.length > 0 && (
        <BulkOperationsBar
          selectedIds={selectedIds}
          onClearSelection={() => setSelectedIds([])}
          onOperationComplete={() => {
            setSelectedIds([]);
            loadData();
          }}
          onExport={handleExport}
        />
      )}
    </div>
  );
}
