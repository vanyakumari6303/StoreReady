"use client";

import React, { useMemo } from "react";
import { SalesOrder, Product } from "@/types/api";
import { Award, ShoppingBag, FolderHeart } from "lucide-react";

interface Props {
  customerId: string;
  orders: SalesOrder[];
  productsMap: Map<string, Product>;
}

export default function FavoriteMetrics({ customerId, orders, productsMap }: Props) {
  const completed = useMemo(() => {
    return orders.filter(
      (o) => o.customer_id === customerId && ["completed", "delivered"].includes(o.status.toLowerCase())
    );
  }, [orders, customerId]);

  const favorites = useMemo(() => {
    const categoryCounts: Record<string, number> = {};
    const productCounts: Record<string, { name: string; quantity: number }> = {};

    completed.forEach((o) => {
      o.items?.forEach((item) => {
        const prod = productsMap.get(item.product_id);
        const cat = prod?.category || "General Catalog";
        const prodName = prod?.name || "Product SKU Lookup";

        categoryCounts[cat] = (categoryCounts[cat] ?? 0) + item.quantity;
        
        if (productCounts[item.product_id]) {
          productCounts[item.product_id].quantity += item.quantity;
        } else {
          productCounts[item.product_id] = { name: prodName, quantity: item.quantity };
        }
      });
    });

    const sortedCategories = Object.entries(categoryCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    const sortedProducts = Object.values(productCounts)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    return {
      categories: sortedCategories,
      products: sortedProducts,
    };
  }, [completed, productsMap]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-semibold text-zinc-650 dark:text-zinc-350 leading-relaxed">
      {/* Top Categories Card */}
      <div className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
        <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
          <FolderHeart className="w-4 h-4 text-indigo-500" /> Favorite Shopping Categories
        </h4>
        <p className="text-[10px] text-zinc-400 font-bold">
          Distribution of items purchased across different inventory categories.
        </p>

        {favorites.categories.length === 0 ? (
          <div className="text-center py-6 text-zinc-400">
            <p className="text-[10px] uppercase font-black italic">No category metrics available</p>
          </div>
        ) : (
          <div className="space-y-3">
            {favorites.categories.map((c) => (
              <div key={c.name} className="space-y-1">
                <div className="flex justify-between font-bold">
                  <span className="capitalize">{c.name}</span>
                  <span className="text-indigo-600 dark:text-indigo-400">{c.count} units</span>
                </div>
                <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{
                      width: `${Math.min(
                        (c.count / (favorites.categories[0]?.count || 1)) * 100,
                        100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Top Products Card */}
      <div className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
        <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
          <Award className="w-4 h-4 text-[#8CC0EB]" /> Frequently Purchased Products
        </h4>
        <p className="text-[10px] text-zinc-400 font-bold">
          List of individual products purchased in highest quantities.
        </p>

        {favorites.products.length === 0 ? (
          <div className="text-center py-6 text-zinc-400">
            <p className="text-[10px] uppercase font-black italic">No product metrics available</p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {favorites.products.map((p, index) => (
              <div key={index} className="py-2.5 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded bg-indigo-50 dark:bg-indigo-950/20 text-[#8CC0EB] flex items-center justify-center text-[10px] font-black">
                    #{index + 1}
                  </span>
                  <span className="font-extrabold text-zinc-850 dark:text-zinc-250 truncate max-w-[200px]">
                    {p.name}
                  </span>
                </div>
                <span className="font-black text-zinc-950 dark:text-zinc-50">{p.quantity} units</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
