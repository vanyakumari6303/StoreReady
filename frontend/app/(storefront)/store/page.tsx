"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { 
  ChevronRight, 
  ShoppingBag, 
  Heart,
  TrendingUp, 
  Sparkles
} from "lucide-react";
import { 
  fetchStorefrontProducts, 
  fetchStorefrontCategories,
  addToWishlist 
} from "@/lib/api/storefront";
import { getProductImage } from "@/lib/catalog/product-images";
import { StorefrontProductOut } from "@/types/api";
import { getStoredCustomerToken } from "@/lib/auth/auth";

export default function StorefrontHomePage() {
  const [categories, setCategories] = useState<string[]>([]);
  const [featured, setFeatured] = useState<StorefrontProductOut[]>([]);
  const [bestsellers, setBestsellers] = useState<StorefrontProductOut[]>([]);

  useEffect(() => {
    Promise.allSettled([
      fetchStorefrontCategories(),
      fetchStorefrontProducts({ limit: 4 }),
      fetchStorefrontProducts({ sort_by: "price_desc", limit: 4 }),
    ]).then(([catsResult, featResult, bestResult]) => {
      if (catsResult.status === "fulfilled") setCategories(catsResult.value.slice(0, 8));
      if (featResult.status === "fulfilled") setFeatured((featResult.value as any).items ?? []);
      if (bestResult.status === "fulfilled") setBestsellers((bestResult.value as any).items ?? []);
    });
  }, []);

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

  return (
    <div className="space-y-12">
      {/* ── HERO BANNER ────────────────────────────────────────────────────── */}
      <div className="relative rounded-3xl bg-[#182A17] overflow-hidden h-[300px] sm:h-[400px] flex items-center justify-start p-8 sm:p-16 shadow-lg border border-[#A7F0DD]/20">
        <div className="absolute inset-0 bg-gradient-to-r from-[#182A17] via-[#345C32]/90 to-transparent z-10"></div>
        <div className="relative z-20 max-w-md space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-[#EBFBF6] text-[#345C32] border border-[#A7F0DD] font-extrabold text-[10px] uppercase tracking-widest rounded-full shadow-sm">
            <Sparkles className="w-3 h-3 text-[#9CAC54]" /> Special Launch Offers
          </span>
          <h2 className="text-3xl sm:text-5xl font-black text-white leading-tight">
            Curated Quality For Your Lifestyle
          </h2>
          <p className="text-emerald-100/90 text-sm sm:text-base leading-relaxed">
            Discover catalog items sourced with care, offering instant shipping, local validation, and COD support.
          </p>
          <div>
            <Link 
              href="/store/products" 
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#345C32] hover:bg-[#284926] text-white font-bold rounded-xl text-sm shadow-md transition-all border border-[#A7F0DD]/30 cursor-pointer"
            >
              Shop Catalog <ChevronRight className="w-4 h-4 text-[#A7F0DD]" />
            </Link>
          </div>
        </div>
      </div>

      {/* ── CATEGORIES index ────────────────────────────────────────────────── */}
      {categories.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold tracking-tight text-zinc-900">Featured Categories</h3>
            <Link href="/store/products" className="text-xs font-bold text-primary flex items-center gap-1">
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-4">
            {categories.map((cat) => (
              <Link 
                key={cat} 
                href={`/store/products?category=${encodeURIComponent(cat)}`}
                className="flex flex-col items-center justify-center p-4 bg-white border border-zinc-150 hover:border-primary rounded-2xl shadow-sm text-center transition-all group"
              >
                <div className="text-sm font-bold text-zinc-700 group-hover:text-primary leading-snug">
                  {cat}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── FEATURED PRODUCTS ──────────────────────────────────────────────── */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#9CAC54]" />
            <h3 className="text-xl font-bold tracking-tight text-zinc-900">Featured Products</h3>
          </div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map((prod) => {
            const rawImg = prod.image_url;
            const isReliable = rawImg && !rawImg.includes("wikimedia.org") && !rawImg.includes("loremflickr.com");
            const img = isReliable ? rawImg : getProductImage(prod.name, prod.category);
            const prodSlug = `${prod.name.toLowerCase().replace(/ /g, "-")}-${prod.id}`;
            return (
              <div key={prod.id} className="group bg-white border border-zinc-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <Link href={`/store/products/${prodSlug}`} className="block relative h-48 w-full bg-zinc-50 overflow-hidden">
                  <Image 
                    src={img} 
                    alt={prod.name} 
                    fill 
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                    sizes="(max-w-768px) 100vw, 25vw"
                    priority
                  />
                  {prod.compare_at_price && (
                    <span className="absolute top-3 left-3 bg-rose-500 text-white font-extrabold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full">
                      Sale
                    </span>
                  )}
                </Link>

                <div className="p-5 space-y-4 flex-grow flex flex-col justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">
                      {prod.category || "General"}
                    </span>
                    <Link href={`/store/products/${prodSlug}`} className="font-bold text-zinc-900 group-hover:text-primary transition-colors line-clamp-1 block">
                      {prod.name}
                    </Link>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2">
                    <div>
                      <span className="text-base font-extrabold text-zinc-900">
                        ₹{Number(prod.price).toFixed(2)}
                      </span>
                      {prod.compare_at_price && (
                        <span className="text-xs text-zinc-400 line-through ml-1.5 font-medium">
                          ₹{Number(prod.compare_at_price).toFixed(2)}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => handleAddWishlist(prod.id)}
                        className="p-2 text-zinc-400 hover:text-rose-500 border border-zinc-150 hover:border-rose-100 rounded-xl transition-all"
                        title="Add to Wishlist"
                      >
                        <Heart className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleAddCart(prod)}
                        className="p-2 bg-primary hover:opacity-90 text-white rounded-xl transition-all shadow-sm"
                        title="Add to Cart"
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
      </section>

      {/* ── BEST SELLERS ───────────────────────────────────────────────────── */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-[#345C32]" />
          <h3 className="text-xl font-bold tracking-tight text-zinc-900">Best Sellers</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bestsellers.map((prod) => {
            const rawImg = prod.image_url;
            const isReliable = rawImg && !rawImg.includes("wikimedia.org") && !rawImg.includes("loremflickr.com");
            const img = isReliable ? rawImg : getProductImage(prod.name, prod.category);
            const prodSlug = `${prod.name.toLowerCase().replace(/ /g, "-")}-${prod.id}`;
            return (
              <div key={prod.id} className="group bg-white border border-zinc-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <Link href={`/store/products/${prodSlug}`} className="block relative h-48 w-full bg-zinc-50 overflow-hidden">
                  <Image 
                    src={img} 
                    alt={prod.name} 
                    fill 
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                    sizes="(max-w-768px) 100vw, 25vw"
                  />
                </Link>

                <div className="p-5 space-y-4 flex-grow flex flex-col justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">
                      {prod.category || "General"}
                    </span>
                    <Link href={`/store/products/${prodSlug}`} className="font-bold text-zinc-900 group-hover:text-primary transition-colors line-clamp-1 block">
                      {prod.name}
                    </Link>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2">
                    <div>
                      <span className="text-base font-extrabold text-zinc-900">
                        ₹{Number(prod.price).toFixed(2)}
                      </span>
                    </div>
                    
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
      </section>
    </div>
  );
}
