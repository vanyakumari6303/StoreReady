"use client";

import React, { useState, useEffect, useRef } from "react";
import { Product } from "@/types/api";

interface Props {
  onSelect: (product: Product) => void;
  productsList: Product[];
}

export default function ProductSearch({ onSelect, productsList }: Props) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleGlobalKeys(e: KeyboardEvent) {
      if (e.key === "F2") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    window.addEventListener("keydown", handleGlobalKeys);
    return () => window.removeEventListener("keydown", handleGlobalKeys);
  }, []);

  const results = query
    ? productsList.filter(
        (p) =>
          p.name.toLowerCase().includes(query.toLowerCase()) ||
          (p.category || "").toLowerCase().includes(query.toLowerCase())
      )
    : [];

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        placeholder="Search product name or category... (F2)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full px-4 py-2.5 pl-10 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 font-sans"
      />
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-400">🔍</span>

      {results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl z-30 max-h-60 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800 font-sans">
          {results.map((product) => (
            <button
              key={product.id}
              onClick={() => {
                onSelect(product);
                setQuery("");
              }}
              className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-zinc-50 dark:hover:bg-zinc-850/30 transition-all"
            >
              <div>
                <div className="font-semibold text-sm text-zinc-900 dark:text-zinc-50">{product.name}</div>
                <div className="text-xs text-zinc-400">{product.category || "General"}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-sm text-indigo-600 dark:text-indigo-400">₹{product.price.toLocaleString()}</div>
                <div className="text-xs text-zinc-400">Stock: {product.stock_quantity}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
