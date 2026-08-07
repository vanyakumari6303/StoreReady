"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { 
  ShoppingBag, 
  User, 
  Heart, 
  Search, 
  LogOut, 
  Menu, 
  X, 
  ChevronRight,
  Phone,
  Mail,
  MapPin
} from "lucide-react";
import { fetchStorefrontInfo } from "@/lib/api/storefront";
import { StorefrontInfo } from "@/types/api";
import { getStoredCustomerToken, clearCustomerSession } from "@/lib/auth/auth";
import { defaultStorageProvider } from "@/lib/core/storage/storage-provider";


export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [storeInfo, setStoreInfo] = useState<StorefrontInfo | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Local storage cart & wishlist indicators
  const [cartCount, setCartCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    // 1. Capture tenant_id from URL query if present
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlTenantId = params.get("tenant_id");
      if (urlTenantId) {
        defaultStorageProvider.set("STOREREADY_CUSTOMER_TENANT_ID", urlTenantId);
      }
    }

    // Load branding info in background — use a timeout so we never hang
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    fetchStorefrontInfo()
      .then((info) => {
        setStoreInfo(info);
        if (info.tenant_id) {
          defaultStorageProvider.set("STOREREADY_CUSTOMER_TENANT_ID", info.tenant_id);
        }
        // Inject colors dynamically
        if (typeof document !== "undefined") {
          const effectivePrimary = (!info.theme_primary_color || info.theme_primary_color === "#4f46e5" || info.theme_primary_color === "#4F46E5") ? "#345C32" : info.theme_primary_color;
          const effectiveSecondary = (!info.theme_secondary_color || info.theme_secondary_color === "#06b6d4" || info.theme_secondary_color === "#06B6D4") ? "#9CAC54" : info.theme_secondary_color;
          document.documentElement.style.setProperty("--sr-primary", effectivePrimary);
          document.documentElement.style.setProperty("--sr-secondary", effectiveSecondary);
        }
      })
      .catch(() => {
        // Branding failed silently — layout still renders with defaults
      })
      .finally(() => clearTimeout(timeout));

    // Verify session
    const token = getStoredCustomerToken();
    setIsLoggedIn(!!token);

    // Read cart and wishlist counts
    const updateCounts = () => {
      try {
        const cart = JSON.parse(localStorage.getItem("storeready_storefront_cart_v1") || "[]");
        setCartCount(cart.reduce((sum: number, item: any) => sum + item.quantity, 0));
        
        const wishlist = JSON.parse(localStorage.getItem("storeready_storefront_wishlist_v1") || "[]");
        setWishlistCount(wishlist.length);
      } catch (e) {}
    };

    updateCounts();
    window.addEventListener("storage", updateCounts);
    return () => window.removeEventListener("storage", updateCounts);
  }, [pathname]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/store/products?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleLogout = () => {
    clearCustomerSession();
    localStorage.removeItem("storeready_storefront_cart_v1");
    localStorage.removeItem("storeready_storefront_wishlist_v1");
    setIsLoggedIn(false);
    router.push("/store/login");
  };

  // NOTE: We intentionally do NOT block render on branding load.
  // The layout shows immediately with defaults; branding updates in background.

  const rawPrimary = storeInfo?.theme_primary_color;
  const primaryColor = (!rawPrimary || rawPrimary === "#4f46e5" || rawPrimary === "#4F46E5") ? "#345C32" : rawPrimary;

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50 text-zinc-900 font-sans">
      {/* Dynamic styles */}
      <style jsx global>{`
        :root {
          --sr-primary: ${primaryColor};
        }
        .bg-primary {
          background-color: ${primaryColor};
        }
        .text-primary {
          color: ${primaryColor};
        }
        .border-primary {
          border-color: ${primaryColor};
        }
      `}</style>

      {/* ── TOP HEADER NAV ────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white border-b border-zinc-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          
          {/* Logo / Title */}
          <Link href="/store" className="flex items-center gap-2 flex-shrink-0">
            {storeInfo?.logo_url ? (
              <img src={storeInfo.logo_url} alt={storeInfo.store_name} className="h-8 w-auto object-contain" />
            ) : (
              <span className="font-extrabold text-xl tracking-tight text-[#345C32]">
                {storeInfo?.store_name || "StoreReady"}
              </span>
            )}
          </Link>

          {/* Search bar (desktop) */}
          <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center flex-1 max-w-md relative">
            <input 
              type="text" 
              placeholder="Search products..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 pl-4 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32] transition-all"
            />
            <button type="submit" className="absolute right-3 text-zinc-400 hover:text-zinc-600">
              <Search className="w-4 h-4" />
            </button>
          </form>

          {/* Nav Icons */}
          <div className="flex items-center gap-4">
            <Link href="/store/products" className="hidden sm:inline text-sm font-semibold text-zinc-650 hover:text-primary transition-colors">
              Catalog
            </Link>
            
            <Link href="/store/cart" className="relative p-2 text-zinc-500 hover:text-primary transition-colors">
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-primary text-white text-[9px] font-black rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            {isLoggedIn ? (
              <div className="flex items-center gap-2">
                <Link href="/store/account" className="p-2 text-zinc-500 hover:text-primary transition-colors">
                  <User className="w-5 h-5" />
                </Link>
                <button onClick={handleLogout} className="p-2 text-zinc-500 hover:text-rose-600 transition-colors" title="Log Out">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <Link href="/store/login" className="px-4 py-2 bg-[#345C32] hover:bg-[#284926] text-white font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer">
                Login
              </Link>
            )}

            {/* Mobile menu toggle */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
              className="md:hidden p-2 text-zinc-500 hover:text-primary"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden bg-zinc-900/40 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}>
          <div className="fixed top-16 right-0 w-64 h-full bg-white shadow-xl flex flex-col p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleSearchSubmit} className="relative">
              <input 
                type="text" 
                placeholder="Search..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 pl-4 pr-10 text-sm focus:outline-none"
              />
              <button type="submit" className="absolute right-3 top-3 text-zinc-400">
                <Search className="w-4 h-4" />
              </button>
            </form>
            
            <Link href="/store" className="text-sm font-semibold text-zinc-700 hover:text-primary py-2 border-b border-zinc-100" onClick={() => setMobileMenuOpen(false)}>
              Home
            </Link>
            <Link href="/store/products" className="text-sm font-semibold text-zinc-700 hover:text-primary py-2 border-b border-zinc-100" onClick={() => setMobileMenuOpen(false)}>
              All Products
            </Link>
            <Link href="/store/cart" className="text-sm font-semibold text-zinc-700 hover:text-primary py-2 border-b border-zinc-100" onClick={() => setMobileMenuOpen(false)}>
              Cart ({cartCount})
            </Link>
            {isLoggedIn ? (
              <>
                <Link href="/store/account" className="text-sm font-semibold text-zinc-700 hover:text-primary py-2 border-b border-zinc-100" onClick={() => setMobileMenuOpen(false)}>
                  My Account
                </Link>
                <button onClick={() => { handleLogout(); setMobileMenuOpen(false); }} className="text-sm font-semibold text-rose-600 py-2 text-left">
                  Sign Out
                </button>
              </>
            ) : (
              <Link href="/store/login" className="text-sm font-semibold text-primary py-2" onClick={() => setMobileMenuOpen(false)}>
                Login / Register
              </Link>
            )}
          </div>
        </div>
      )}

      {/* ── MAIN CONTENT ──────────────────────────────────────────────────── */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* ── FOOTER ────────────────────────────────────────────────────────── */}
      <footer className="bg-white border-t border-zinc-100 py-12 text-zinc-500 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h4 className="font-extrabold text-zinc-900 mb-4">{storeInfo?.store_name || "StoreReady"}</h4>
            <p className="leading-relaxed">{storeInfo?.description || "High quality products curated specifically for you. Safe payments and nationwide delivery guaranteed."}</p>
          </div>
          <div>
            <h4 className="font-extrabold text-zinc-900 mb-4">Contact Info</h4>
            <ul className="space-y-2">
              {storeInfo?.whatsapp_number && (
                <li className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-zinc-400" /> WhatsApp: {storeInfo.whatsapp_number}
                </li>
              )}
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-zinc-400" /> Email: support@storeready.com
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-zinc-400" /> Location: Bangalore, India
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-extrabold text-zinc-900 mb-4">Quick Links</h4>
            <ul className="grid grid-cols-2 gap-2 font-semibold">
              <li><Link href="/store" className="hover:text-primary">Home</Link></li>
              <li><Link href="/store/products" className="hover:text-primary">Catalog</Link></li>
              <li><Link href="/store/cart" className="hover:text-primary">My Cart</Link></li>
              <li><Link href="/login" className="hover:text-primary text-zinc-400 font-medium text-xs">Merchant Login</Link></li>
              <li><Link href="/register-business" className="hover:text-primary text-zinc-400 font-medium text-xs">Create Store</Link></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-8 border-t border-zinc-100 text-center font-semibold text-xs tracking-wider">
          &copy; {new Date().getFullYear()} {storeInfo?.store_name || "StoreReady"}. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
