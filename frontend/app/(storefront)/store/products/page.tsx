"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { 
  Heart, 
  ShoppingBag, 
  Filter, 
  Grid, 
  List, 
  ChevronRight,
  ChevronLeft
} from "lucide-react";
import { 
  fetchStorefrontProducts, 
  fetchStorefrontCategories,
  addToWishlist 
} from "@/lib/api/storefront";
import { getStoredCustomerToken } from "@/lib/auth/auth";
import { getProductImage } from "@/lib/catalog/product-images";
import { StorefrontProductOut } from "@/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";

function ProductsCatalogContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [products, setProducts] = useState<StorefrontProductOut[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  // Layout preference
  const [isGridView, setIsGridView] = useState(true);

  // Active filters
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") || "");
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(5000);
  const [sortBy, setSortBy] = useState("created_at_desc");

  useEffect(() => {
    // Update local filter state if URL changes
    setSearch(searchParams.get("search") || "");
    setSelectedCategory(searchParams.get("category") || "");
  }, [searchParams]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const cats = await fetchStorefrontCategories();
        setCategories(cats);
      } catch (err) {
        console.error("Categories load failed:", err);
      }
    };
    loadCategories();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const data = await fetchStorefrontProducts({
        search: search || undefined,
        category: selectedCategory || undefined,
        min_price: minPrice || undefined,
        max_price: maxPrice || undefined,
        sort_by: sortBy,
        page,
        limit: 12
      });
      setProducts(data.items);
      setTotal(data.total);
      setPages(data.pages);
    } catch (err) {
      console.error("Failed to load products catalog:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [search, selectedCategory, minPrice, maxPrice, sortBy, page]);

  const handleAddWishlist = async (id: string) => {
    const isLoggedIn = !!getStoredCustomerToken();
    if (!isLoggedIn) {
      try {
        const current = JSON.parse(localStorage.getItem("storeready_storefront_wishlist_v1") || "[]");
        if (!current.includes(id)) {
          current.push(id);
          localStorage.setItem("storeready_storefront_wishlist_v1", JSON.stringify(current));
          window.dispatchEvent(new Event("storage"));
        }
        alert("Product added to your guest wishlist!");
      } catch (e) {}
    } else {
      try {
        await addToWishlist(id);
        alert("Product added to your wishlist!");
      } catch (e) {
        alert("Failed to add to wishlist.");
      }
    }
  };

  const handleAddCart = (prod: StorefrontProductOut) => {
    try {
      const current = JSON.parse(localStorage.getItem("storeready_storefront_cart_v1") || "[]");
      const existing = current.find((i: any) => i.productId === prod.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        current.push({
          productId: prod.id,
          name: prod.name,
          price: Number(prod.price),
          image_url: prod.image_url,
          quantity: 1
        });
      }
      localStorage.setItem("storeready_storefront_cart_v1", JSON.stringify(current));
      window.dispatchEvent(new Event("storage"));
      alert("Product added to cart!");
    } catch (e) {}
  };

  const handleResetFilters = () => {
    setSearch("");
    setSelectedCategory("");
    setMinPrice(0);
    setMaxPrice(5000);
    setSortBy("created_at_desc");
    setPage(1);
    router.push("/store/products");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-zinc-950">Storefront Product Catalog</h2>
          <p className="text-zinc-500 text-xs font-bold mt-1 uppercase tracking-wider">
            {total} items matched your search criteria
          </p>
        </div>

        {/* Catalog Control Strip */}
        <div className="flex items-center gap-4 flex-wrap">
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-white border border-zinc-200 rounded-xl py-2 px-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
          >
            <option value="created_at_desc">Newest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A to Z</option>
            <option value="name_desc">Name: Z to A</option>
          </select>

          <div className="flex items-center border border-zinc-200 rounded-xl overflow-hidden">
            <button 
              onClick={() => setIsGridView(true)} 
              className={`p-2.5 transition-colors ${isGridView ? "bg-zinc-100 text-primary" : "bg-white text-zinc-500 hover:text-zinc-700"}`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setIsGridView(false)} 
              className={`p-2.5 transition-colors ${!isGridView ? "bg-zinc-100 text-primary" : "bg-white text-zinc-500 hover:text-zinc-700"}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* ── FILTERS SIDEBAR ──────────────────────────────────────────────── */}
        <div className="lg:col-span-1 bg-white border border-zinc-200 p-6 rounded-3xl space-y-6 self-start">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
            <h3 className="font-bold flex items-center gap-2 text-zinc-900">
              <Filter className="w-4 h-4 text-primary" /> Filter Options
            </h3>
            <button onClick={handleResetFilters} className="text-xs text-primary font-bold hover:underline">
              Clear All
            </button>
          </div>

          {/* Search */}
          <div className="space-y-2">
            <label className="text-xs text-zinc-450 font-black uppercase tracking-wider block">Search</label>
            <input 
              type="text" 
              placeholder="Keyword..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-4 text-sm focus:outline-none"
            />
          </div>

          {/* Categories */}
          <div className="space-y-2">
            <label className="text-xs text-zinc-450 font-black uppercase tracking-wider block">Category</label>
            <select 
              value={selectedCategory} 
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-white border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Price Range */}
          <div className="space-y-4">
            <label className="text-xs text-zinc-450 font-black uppercase tracking-wider block">Price Threshold (₹)</label>
            <div className="flex gap-2">
              <input 
                type="number" 
                placeholder="Min" 
                value={minPrice || ""}
                onChange={(e) => setMinPrice(Number(e.target.value))}
                className="w-1/2 bg-zinc-50 border border-zinc-200 rounded-xl py-1.5 px-3 text-sm text-center focus:outline-none"
              />
              <input 
                type="number" 
                placeholder="Max" 
                value={maxPrice || ""}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-1/2 bg-zinc-50 border border-zinc-200 rounded-xl py-1.5 px-3 text-sm text-center focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* ── PRODUCTS catalog GRID/LIST ────────────────────────────────────── */}
        <div className="lg:col-span-3 space-y-8">
          {loading ? (
            <div className="flex items-center justify-center min-h-[300px]">
              <LoadingSpinner size="lg" />
            </div>
          ) : products.length === 0 ? (
            <div className="p-16 border border-dashed border-zinc-200 rounded-3xl text-center space-y-4">
              <h4 className="font-extrabold text-zinc-700">No Products Matched</h4>
              <p className="text-zinc-500 text-sm">Try resetting filters or searching with a different keyword.</p>
              <button onClick={handleResetFilters} className="px-6 py-2 bg-primary text-white rounded-xl text-sm font-semibold">
                Reset Filters
              </button>
            </div>
          ) : isGridView ? (
            /* Grid Layout */
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {products.map((prod) => {
                const rawImg = prod.image_url;
                const isReliable = rawImg && !rawImg.includes("wikimedia.org") && !rawImg.includes("loremflickr.com");
                const img = isReliable ? rawImg : getProductImage(prod.name, prod.category);
                return (
                  <div key={prod.id} className="group bg-white border border-zinc-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                    <Link href={`/store/products/${prod.name.toLowerCase().replace(/ /g, "-")}-${prod.id}`} className="block relative h-48 w-full bg-zinc-50 overflow-hidden">
                      <Image 
                        src={img} 
                        alt={prod.name} 
                        fill 
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        sizes="(max-w-768px) 100vw, 30vw"
                      />
                    </Link>

                    <div className="p-5 space-y-4 flex-grow flex flex-col justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">
                          {prod.category || "General"}
                        </span>
                        <Link href={`/store/products/${prod.name.toLowerCase().replace(/ /g, "-")}-${prod.id}`} className="font-bold text-zinc-900 group-hover:text-primary transition-colors line-clamp-1 block">
                          {prod.name}
                        </Link>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2">
                        <span className="text-base font-extrabold text-zinc-900">
                          ₹{Number(prod.price).toFixed(2)}
                        </span>
                        
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => handleAddWishlist(prod.id)}
                            className="p-2 text-zinc-400 hover:text-rose-500 border border-zinc-150 hover:border-rose-100 rounded-xl transition-all"
                          >
                            <Heart className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleAddCart(prod)}
                            className="p-2 bg-primary hover:opacity-90 text-white rounded-xl transition-all shadow-sm"
                          >
                            <ShoppingBag className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* List Layout */
            <div className="space-y-4">
              {products.map((prod) => {
                const rawImg = prod.image_url;
                const isReliable = rawImg && !rawImg.includes("wikimedia.org") && !rawImg.includes("loremflickr.com");
                const img = isReliable ? rawImg : getProductImage(prod.name, prod.category);
                return (
                  <div key={prod.id} className="group bg-white border border-zinc-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all p-4 flex gap-6 items-center">
                    <Link href={`/store/products/${prod.name.toLowerCase().replace(/ /g, "-")}-${prod.id}`} className="block relative h-32 w-32 bg-zinc-50 rounded-2xl overflow-hidden flex-shrink-0">
                      <Image 
                        src={img} 
                        alt={prod.name} 
                        fill 
                        className="object-cover"
                        sizes="128px"
                      />
                    </Link>

                    <div className="flex-grow flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="space-y-1 max-w-md">
                        <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">
                          {prod.category || "General"}
                        </span>
                        <Link href={`/store/products/${prod.name.toLowerCase().replace(/ /g, "-")}-${prod.id}`} className="font-bold text-zinc-900 group-hover:text-primary transition-colors text-lg block">
                          {prod.name}
                        </Link>
                        <p className="text-zinc-500 text-xs line-clamp-2 leading-relaxed">{prod.description || "No description provided."}</p>
                      </div>

                      <div className="flex items-center gap-4 justify-between sm:justify-end flex-shrink-0">
                        <span className="text-lg font-black text-zinc-900">
                          ₹{Number(prod.price).toFixed(2)}
                        </span>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => handleAddWishlist(prod.id)}
                            className="p-2.5 text-zinc-400 hover:text-rose-500 border border-zinc-150 rounded-xl transition-all"
                          >
                            <Heart className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleAddCart(prod)}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-primary text-white font-bold rounded-xl text-xs transition-all shadow-sm"
                          >
                            <ShoppingBag className="w-4 h-4" /> Add
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── PAGINATION CONTROLS ────────────────────────────────────────── */}
          {pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-6">
              <button 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 bg-white border border-zinc-200 hover:border-zinc-300 rounded-xl transition-colors disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: pages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setPage(i + 1)}
                  className={`w-9 h-9 rounded-xl font-bold text-sm border transition-colors ${page === i + 1 ? "bg-primary border-primary text-white" : "bg-white border-zinc-200 hover:border-zinc-300 text-zinc-650"}`}
                >
                  {i + 1}
                </button>
              ))}
              <button 
                onClick={() => setPage(p => Math.min(pages, p + 1))}
                disabled={page === pages}
                className="p-2 bg-white border border-zinc-200 hover:border-zinc-300 rounded-xl transition-colors disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsCatalogPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[300px]">
        <LoadingSpinner size="lg" />
      </div>
    }>
      <ProductsCatalogContent />
    </Suspense>
  );
}
