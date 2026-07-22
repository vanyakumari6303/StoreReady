"use client";

import React, { useState, useEffect } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { fetchProducts, deleteProduct } from "@/lib/api/inventory";
import client from "@/lib/api/client";
import { Product } from "@/types/api";
import ProductCreateModal from "@/components/ProductCreateModal";
import ProductEditModal from "@/components/ProductEditModal";
import SocialShareModal from "@/components/SocialShareModal";
import { getCategoryImage } from "@/lib/store-templates/category-images";
import { getAllProductImages } from "@/lib/utils/product-images";
import {
  PageHeader,
  EmptyState,
  ErrorPanel,
  ConfirmDialog,
  TableSkeleton,
  useToast,
} from "@/components/ui";
import { formatCurrency } from "@/lib/utils/currency";

export default function InventoryPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customImages, setCustomImages] = useState<Record<string, string>>({});
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();

  // Modals & Actions State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [syncingChannel, setSyncingChannel] = useState<string | null>(null);

  const handleSyncChannel = async (channelPath: string, channelName: string) => {
    setSyncingChannel(channelName);
    try {
      const res = await client.post(`/channels/sync/${channelPath}`);
      toast(res.data.details || `Successfully synchronized catalog with ${channelName}!`, "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : `Failed to sync with ${channelName}.`;
      toast(msg, "error");
    } finally {
      setSyncingChannel(null);
    }
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProducts();
      setProducts(data);
      setCustomImages(getAllProductImages());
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

  const handleDeleteConfirm = async () => {
    if (!selectedProduct) return;
    setDeleting(true);
    try {
      await deleteProduct(selectedProduct.id);
      toast("Product deleted successfully!", "success");
      setIsDeleteConfirmOpen(false);
      setSelectedProduct(null);
      loadData();
    } catch (err) {
      console.error(err);
      const e = err as { response?: { data?: { detail?: string } }; message?: string };
      toast(e.response?.data?.detail || e.message || "Failed to delete product.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.id || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.category || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getProductStatus = (stock: number) => {
    if (stock === 0) return { label: "Out of Stock", style: "bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400" };
    if (stock <= 10) return { label: "Low Stock", style: "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400" };
    return { label: "In Stock", style: "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400" };
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Inventory Management"
          subtitle="Monitor stock levels, manage products, and control your catalog."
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
          title="Inventory Management"
          subtitle="Monitor stock levels, manage products, and control your catalog."
        />
        <ErrorPanel message={error} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <PageHeader
        title="Inventory Management"
        subtitle="Monitor stock levels, manage products, and control your catalog."
        actions={
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-950 dark:bg-zinc-800 border border-zinc-900 dark:border-zinc-750 text-white text-xs font-bold shadow-lg hover:bg-zinc-900 transition-all"
          >
            <Plus className="w-4 h-4" /> Add New Product
          </button>
        }
      />

      {/* Control Actions Bar */}
      <div
        className="flex flex-col sm:flex-row gap-4 justify-between items-center p-4 rounded-xl border"
        style={{
          backgroundColor: "var(--sr-surface)",
          borderColor: "var(--sr-border)",
        }}
      >
        <div className="relative w-full sm:max-w-xs">
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button
            disabled={syncingChannel !== null}
            onClick={() => handleSyncChannel("flavours-of-india", "FlavoursOfIndia")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold text-zinc-650 dark:text-zinc-350 hover:bg-zinc-50 dark:hover:bg-zinc-850 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingChannel === "FlavoursOfIndia" ? "animate-spin text-emerald-500" : ""}`} />
            Sync FlavoursOfIndia
          </button>
          <button
            disabled={syncingChannel !== null}
            onClick={() => handleSyncChannel("unity-kart", "UnityKart")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-bold text-zinc-650 dark:text-zinc-350 hover:bg-zinc-50 dark:hover:bg-zinc-850 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingChannel === "UnityKart" ? "animate-spin text-indigo-500" : ""}`} />
            Sync UnityKart
          </button>
        </div>
      </div>

      {/* Products Table Card */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-semibold">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/20 text-zinc-450 text-[10px] uppercase tracking-wider">
                <th className="py-3 px-6">Product</th>
                <th className="py-3 px-6">SKU / ID</th>
                <th className="py-3 px-6">Category</th>
                <th className="py-3 px-6">Price</th>
                <th className="py-3 px-6">Stock</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-zinc-750 dark:text-zinc-350">
              {filteredProducts.length > 0 ? (
                filteredProducts.map((product) => {
                  const status = getProductStatus(product.stock_quantity);
                  const priceFormatted = formatCurrency(product.price);
                  
                  return (
                    <tr key={product.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-850/30 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center border border-zinc-200 dark:border-zinc-700 flex-shrink-0">
                            <img
                              src={customImages[product.id] || getCategoryImage(product.category)}
                              alt={product.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = "/catalog-images/other.svg";
                              }}
                            />
                          </div>
                          <div>
                            <span className="font-extrabold text-zinc-950 dark:text-zinc-50 block">{product.name}</span>
                            {product.description && (
                              <span className="text-[10px] text-zinc-400 font-semibold block truncate max-w-[200px]">{product.description}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-zinc-500 dark:text-zinc-400 font-mono text-xs max-w-[120px] truncate" title={product.id}>
                        {product.id.substring(0, 8)}...
                      </td>
                      <td className="py-4 px-6 text-zinc-650 dark:text-zinc-400">{product.category || "General"}</td>
                      <td className="py-4 px-6 font-extrabold text-zinc-950 dark:text-zinc-50">{priceFormatted}</td>
                      <td className="py-4 px-6">
                        <div className="space-y-1">
                          <span className="font-extrabold">{product.stock_quantity} units</span>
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
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${status.style}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-3 font-bold">
                          <button
                            onClick={() => {
                              setSelectedProduct(product);
                              setIsShareOpen(true);
                            }}
                            className="text-emerald-600 hover:text-emerald-850 transition-colors"
                          >
                            Share
                          </button>
                          <button
                            onClick={() => {
                              setSelectedProduct(product);
                              setIsEditOpen(true);
                            }}
                            className="text-indigo-650 hover:text-indigo-805 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              setSelectedProduct(product);
                              setIsDeleteConfirmOpen(true);
                            }}
                            className="text-rose-600 hover:text-rose-805 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="p-0">
                    <EmptyState
                      title="No Products Found"
                      description="There are currently no items in your active catalog inventory matching filters."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals and Overlays */}
      <ProductCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={(msg) => {
          toast(msg, "success");
          loadData();
        }}
      />

      <ProductEditModal
        product={selectedProduct}
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setSelectedProduct(null);
        }}
        onSuccess={(msg) => {
          toast(msg, "success");
          loadData();
        }}
      />

      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        title="Delete Product"
        message={`Are you sure you want to delete "${selectedProduct?.name}"? This action is permanent and cannot be undone.`}
        confirmText="Yes, Delete Product"
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setIsDeleteConfirmOpen(false);
          setSelectedProduct(null);
        }}
        isDanger
        isLoading={deleting}
      />

      <SocialShareModal
        isOpen={isShareOpen}
        onClose={() => {
          setIsShareOpen(false);
          setSelectedProduct(null);
        }}
        product={selectedProduct}
        customImage={selectedProduct ? customImages[selectedProduct.id] : undefined}
      />
    </div>
  );
}
