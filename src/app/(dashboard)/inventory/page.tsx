"use client";

import React, { useState, useEffect } from "react";
import { Search, Filter, Plus, Package, ArrowUpDown, AlertTriangle, RefreshCw } from "lucide-react";
import { fetchProducts } from "@/lib/api/inventory";
import { Product } from "@/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import { formatCurrency } from "@/lib/utils/currency";

export default function InventoryPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProducts();
      setProducts(data);
    } catch (err) {
      console.error(err);
      const error = err as { response?: { data?: { detail?: string } }; message?: string };
      setError(
        error.response?.data?.detail ||
        error.message ||
        "Failed to load products from the backend API."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.id || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.category || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <LoadingSpinner size="lg" />
        <p className="text-sm text-zinc-500 font-medium">Loading products from backend database...</p>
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

  const getProductStatus = (stock: number) => {
    if (stock === 0) return { label: "Out of Stock", style: "bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400" };
    if (stock <= 10) return { label: "Low Stock", style: "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400" };
    return { label: "In Stock", style: "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400" };
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Inventory Management
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium">
            Monitor stock levels, manage products, and control your catalog.
          </p>
        </div>
        <button className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-lg shadow-indigo-600/10 transition-colors">
          <Plus className="w-4 h-4" /> Add New Product
        </button>
      </div>

      {/* Control Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center p-4 rounded-xl border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-900">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 dark:text-zinc-500" />
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20 text-sm"
          />
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
            <Filter className="w-4 h-4" /> Filter
          </button>
          <button className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
            <ArrowUpDown className="w-4 h-4" /> Sort
          </button>
        </div>
      </div>

      {/* Products Table Card */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/20 text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
                <th className="py-3 px-6">Product</th>
                <th className="py-3 px-6">SKU / ID</th>
                <th className="py-3 px-6">Category</th>
                <th className="py-3 px-6">Price</th>
                <th className="py-3 px-6">Stock</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {filteredProducts.length > 0 ? (
                filteredProducts.map((product) => {
                  const status = getProductStatus(product.stock_quantity);
                  const priceFormatted = formatCurrency(product.price);
                  
                  return (
                    <tr key={product.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-850 text-zinc-600 dark:text-zinc-400">
                            <Package className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="font-semibold text-zinc-900 dark:text-white block">{product.name}</span>
                            {product.description && (
                              <span className="text-xs text-zinc-400 font-medium block truncate max-w-[200px]">{product.description}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-zinc-500 dark:text-zinc-400 font-mono text-xs max-w-[120px] truncate" title={product.id}>
                        {product.id.substring(0, 8)}...
                      </td>
                      <td className="py-4 px-6">{product.category || "General"}</td>
                      <td className="py-4 px-6 font-semibold">{priceFormatted}</td>
                      <td className="py-4 px-6">
                        <div className="space-y-1">
                          <span>{product.stock_quantity} units</span>
                          <div className="w-24 h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                            <div
                              className={`h-full ${
                                product.stock_quantity === 0
                                  ? "bg-rose-500"
                                  : product.stock_quantity <= 10
                                  ? "bg-amber-500"
                                  : "bg-indigo-600"
                              }`}
                              style={{ width: `${Math.min(100, (product.stock_quantity / 120) * 100)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${status.style}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800">
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-zinc-500 dark:text-zinc-400">
                    No products found in live backend.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
