"use client";

import React from "react";
import Link from "next/link";
import { 
  Store, 
  ShoppingBag, 
  Building2, 
  LogIn, 
  UserPlus, 
  ArrowRight, 
  Sparkles, 
  ShieldCheck, 
  Zap, 
  ChevronRight,
  TrendingUp,
  CheckCircle2,
  Star,
  BarChart3,
  Layers,
  Sparkle
} from "lucide-react";

export default function LandingPortalPage() {
  return (
    <div className="min-h-screen bg-[#F7F9F7] text-[#1E1E1E] font-sans flex flex-col justify-between selection:bg-[#A7F0DD] selection:text-[#345C32]">
      
      {/* ── TOP HEADER ────────────────────────────────────────────────────────── */}
      <header className="border-b border-[#E4E8E3] bg-white/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#345C32] text-white shadow-sm">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight text-[#1E1E1E] block leading-none">
                StoreReady
              </span>
              <span className="text-[10px] font-bold tracking-widest text-[#9CAC54] uppercase">
                Enterprise SaaS
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-semibold text-[#345C32] hover:bg-[#F7F9F7] px-4 py-2.5 rounded-xl border border-[#345C32] bg-white transition-all shadow-sm"
            >
              Merchant Login
            </Link>
            <Link
              href="/register-business"
              className="text-sm font-semibold text-white px-5 py-2.5 rounded-xl bg-[#345C32] hover:bg-[#284926] transition-all shadow-sm active:scale-[0.99]"
            >
              Create Business
            </Link>
          </div>
        </div>
      </header>

      {/* ── HERO & PORTAL SECTION ────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 space-y-20 flex-grow">
        
        {/* HERO HEADER */}
        <div className="relative text-center max-w-4xl mx-auto space-y-6 pt-4">
          {/* Subtle Mint Background Glow Shape */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#A7F0DD]/30 rounded-full blur-3xl -z-10 pointer-events-none" />

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EBFBF6] border border-[#A7F0DD] text-[#345C32] text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-[#9CAC54]" /> Modern AI-Powered eCommerce Engine
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-[#1E1E1E] leading-[1.15]">
            Build, Scale &amp; Manage Online Stores in <span className="text-[#345C32] underline decoration-[#A7F0DD] decoration-wavy underline-offset-8">Minutes</span>
          </h1>

          <p className="text-[#5F6368] text-base sm:text-xl leading-relaxed font-medium max-w-2xl mx-auto">
            Choose your portal below to launch your multi-tenant online store as a merchant or shop from verified storefronts as a customer.
          </p>
        </div>

        {/* ── TWO DESTINATION CARDS ───────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          
          {/* CARD 1: MERCHANT / STORE OWNER */}
          <div className="group bg-white border border-[#E4E8E3] rounded-[24px] p-8 sm:p-10 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#A7F0DD]/20 rounded-bl-[100px] pointer-events-none transition-transform group-hover:scale-110" />

            <div className="space-y-6 relative z-10">
              <div className="flex items-center justify-between">
                <div className="p-3.5 rounded-2xl bg-[#F7F9F7] text-[#345C32] border border-[#E4E8E3]">
                  <Building2 className="w-7 h-7" />
                </div>
                <span className="px-3.5 py-1 rounded-full bg-[#F7F9F7] border border-[#E4E8E3] text-[#345C32] text-xs font-bold uppercase tracking-wider">
                  For Merchants
                </span>
              </div>

              <div className="space-y-3">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E1E1E] tracking-tight">
                  Sell Online with StoreReady
                </h2>
                <p className="text-[#5F6368] text-sm sm:text-base leading-relaxed font-normal">
                  Launch your own online store in minutes. Manage products, inventory, orders, customers, analytics, and payments from one dashboard.
                </p>
              </div>

              <ul className="space-y-3 text-xs sm:text-sm text-[#1E1E1E] font-medium pt-2">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#345C32] flex-shrink-0" />
                  10-minute automated store setup wizard
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#345C32] flex-shrink-0" />
                  Multi-tenant inventory &amp; order management
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#345C32] flex-shrink-0" />
                  Built-in CRM, promotions &amp; executive analytics
                </li>
              </ul>
            </div>

            <div className="pt-8 space-y-3 relative z-10">
              <Link
                href="/register-business"
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#345C32] hover:bg-[#284926] text-white font-bold text-sm shadow-sm transition-all active:scale-[0.99]"
              >
                Create Your Business <ArrowRight className="w-4 h-4" />
              </Link>
              
              <Link
                href="/login"
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-[#F7F9F7] text-[#345C32] border border-[#345C32] font-semibold text-sm transition-all"
              >
                <LogIn className="w-4 h-4" /> Merchant Login
              </Link>
            </div>
          </div>

          {/* CARD 2: CUSTOMER / SHOPPER */}
          <div className="group bg-white border border-[#E4E8E3] rounded-[24px] p-8 sm:p-10 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#9CAC54]/15 rounded-bl-[100px] pointer-events-none transition-transform group-hover:scale-110" />

            <div className="space-y-6 relative z-10">
              <div className="flex items-center justify-between">
                <div className="p-3.5 rounded-2xl bg-[#F7F9F7] text-[#345C32] border border-[#E4E8E3]">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <span className="px-3.5 py-1 rounded-full bg-[#F7F9F7] border border-[#E4E8E3] text-[#9CAC54] text-xs font-bold uppercase tracking-wider">
                  For Shoppers
                </span>
              </div>

              <div className="space-y-3">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E1E1E] tracking-tight">
                  Shop Your Favourite Stores
                </h2>
                <p className="text-[#5F6368] text-sm sm:text-base leading-relaxed font-normal">
                  Browse products, save favourites, securely checkout, track deliveries, and manage your orders.
                </p>
              </div>

              <ul className="space-y-3 text-xs sm:text-sm text-[#1E1E1E] font-medium pt-2">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#9CAC54] flex-shrink-0" />
                  Instant catalog search &amp; category filters
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#9CAC54] flex-shrink-0" />
                  Secure shopping cart &amp; simulated payment checkout
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#9CAC54] flex-shrink-0" />
                  Customer account dashboard &amp; order tracking
                </li>
              </ul>
            </div>

            <div className="pt-8 space-y-3 relative z-10">
              <Link
                href="/store"
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#345C32] hover:bg-[#284926] text-white font-bold text-sm shadow-sm transition-all active:scale-[0.99]"
              >
                Browse Store <ChevronRight className="w-4 h-4" />
              </Link>
              
              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/store/login"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-white hover:bg-[#F7F9F7] text-[#345C32] border border-[#E4E8E3] font-semibold text-xs transition-all"
                >
                  <LogIn className="w-3.5 h-3.5" /> Customer Login
                </Link>

                <Link
                  href="/store/register"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-white hover:bg-[#F7F9F7] text-[#345C32] border border-[#E4E8E3] font-semibold text-xs transition-all"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Register
                </Link>
              </div>
            </div>
          </div>

        </div>

        {/* ── THREE-COLUMN FEATURE CARDS ───────────────────────────────────────── */}
        <div className="pt-12 space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-3xl font-extrabold text-[#1E1E1E] tracking-tight">
              Designed for Modern eCommerce
            </h2>
            <p className="text-[#5F6368] text-base font-normal">
              Enterprise-grade tools built for reliability, speed, and clean multi-tenant isolation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EBFBF6] text-[#345C32] flex items-center justify-center">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#1E1E1E]">10-Minute Launch</h3>
              <p className="text-[#5F6368] text-sm leading-relaxed">
                Choose from 50+ pre-built retail templates and automatically populate realistic product libraries in seconds.
              </p>
            </div>

            <div className="bg-white p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EBFBF6] text-[#345C32] flex items-center justify-center">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#1E1E1E]">Session &amp; Tenant Isolation</h3>
              <p className="text-[#5F6368] text-sm leading-relaxed">
                Merchant and customer sessions remain strictly separated in browser storage with isolated API auth tokens.
              </p>
            </div>

            <div className="bg-white p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EBFBF6] text-[#345C32] flex items-center justify-center">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#1E1E1E]">Executive Analytics</h3>
              <p className="text-[#5F6368] text-sm leading-relaxed">
                Track revenue, stock velocity, order conversions, customer lifetime value, and promotional campaigns in real-time.
              </p>
            </div>
          </div>
        </div>

        {/* ── PRICING SECTION ─────────────────────────────────────────────────── */}
        <div className="pt-12 space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-3xl font-extrabold text-[#1E1E1E] tracking-tight">
              Transparent SaaS Pricing
            </h2>
            <p className="text-[#5F6368] text-base font-normal">
              Scale your business seamlessly without hidden fees or complex migration.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {/* Starter Plan */}
            <div className="bg-white p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5F6368]">Starter</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-[#1E1E1E]">$29</span>
                  <span className="text-sm text-[#5F6368]">/ month</span>
                </div>
                <p className="text-xs text-[#5F6368]">Perfect for new merchants launching their first online shop.</p>
                <ul className="space-y-2.5 text-xs text-[#1E1E1E] pt-2">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#345C32]" /> 1 Online Store</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#345C32]" /> Up to 250 Products</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#345C32]" /> Standard Analytics</li>
                </ul>
              </div>
              <Link href="/register-business" className="w-full text-center py-3 rounded-xl border border-[#345C32] text-[#345C32] font-semibold text-xs hover:bg-[#F7F9F7]">
                Get Started
              </Link>
            </div>

            {/* Professional Plan (Highlighted) */}
            <div className="bg-white p-8 rounded-[20px] border-2 border-[#345C32] shadow-md flex flex-col justify-between space-y-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-[#345C32] text-white text-[10px] font-extrabold px-3 py-1 rounded-bl-xl uppercase tracking-wider">
                Most Popular
              </div>
              <div className="space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-[#345C32]">Professional</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-[#1E1E1E]">$79</span>
                  <span className="text-sm text-[#5F6368]">/ month</span>
                </div>
                <p className="text-xs text-[#5F6368]">Ideal for growing brands requiring advanced CRM &amp; analytics.</p>
                <ul className="space-y-2.5 text-xs text-[#1E1E1E] pt-2">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#345C32]" /> Unlimited Products</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#345C32]" /> Multi-Tenant Customer Portal</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#345C32]" /> Advanced Promotions Engine</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#345C32]" /> Priority 24/7 Support</li>
                </ul>
              </div>
              <Link href="/register-business" className="w-full text-center py-3 rounded-xl bg-[#345C32] text-white font-bold text-xs hover:bg-[#284926]">
                Start Free Trial
              </Link>
            </div>

            {/* Enterprise Plan */}
            <div className="bg-white p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5F6368]">Enterprise</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-[#1E1E1E]">$199</span>
                  <span className="text-sm text-[#5F6368]">/ month</span>
                </div>
                <p className="text-xs text-[#5F6368]">For high-volume multi-brand retailers and enterprise suites.</p>
                <ul className="space-y-2.5 text-xs text-[#1E1E1E] pt-2">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#345C32]" /> Custom Domain Mapping</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#345C32]" /> Dedicated Database Tenant</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#345C32]" /> Custom SLA &amp; Onboarding</li>
                </ul>
              </div>
              <Link href="/register-business" className="w-full text-center py-3 rounded-xl border border-[#345C32] text-[#345C32] font-semibold text-xs hover:bg-[#F7F9F7]">
                Contact Sales
              </Link>
            </div>
          </div>
        </div>

        {/* ── TESTIMONIALS SECTION ────────────────────────────────────────────── */}
        <div className="pt-12 space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-3xl font-extrabold text-[#1E1E1E] tracking-tight">
              Trusted by Merchants Worldwide
            </h2>
            <p className="text-[#5F6368] text-base font-normal">
              See how business owners launch and scale with StoreReady.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm space-y-4">
              <div className="flex text-amber-400 gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-current" />
                ))}
              </div>
              <p className="text-[#1E1E1E] text-sm leading-relaxed italic">
                "StoreReady made launching our apparel store insanely fast. The setup wizard generated over 80 products instantly, and our customers love the clean storefront layout."
              </p>
              <div>
                <span className="font-bold text-sm text-[#1E1E1E] block">Sarah Jenkins</span>
                <span className="text-xs text-[#5F6368]">Founder, Apex Fashion &amp; Apparel</span>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm space-y-4">
              <div className="flex text-amber-400 gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-current" />
                ))}
              </div>
              <p className="text-[#1E1E1E] text-sm leading-relaxed italic">
                "The session isolation between our merchant dashboard and customer storefront is rock solid. Managing multi-tenant inventory and promotions has never been smoother."
              </p>
              <div>
                <span className="font-bold text-sm text-[#1E1E1E] block">David Chen</span>
                <span className="text-xs text-[#5F6368]">Operations Director, TechGear Retail</span>
              </div>
            </div>
          </div>
        </div>

      </main>

      {/* ── FOOTER (Dark Green #345C32) ─────────────────────────────────────── */}
      <footer className="bg-[#345C32] text-white py-12 border-t border-[#284926]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-[#437241] pb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-white/10 text-white">
                <Store className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-xl tracking-tight text-white">
                StoreReady
              </span>
            </div>

            <div className="flex items-center gap-6 text-xs text-white/80 font-medium">
              <Link href="/store" className="hover:text-white transition-colors">Customer Storefront</Link>
              <Link href="/login" className="hover:text-white transition-colors">Merchant Login</Link>
              <Link href="/register-business" className="hover:text-white transition-colors">Create Business</Link>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-white/70 font-normal gap-4">
            <p>&copy; {new Date().getFullYear()} StoreReady Inc. All rights reserved.</p>
            <p>Built with Next.js 15, TypeScript &amp; Multi-Tenant Architecture.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
