"use client";

import React, { useState, useEffect } from "react";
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
  Menu,
  X,
  ArrowUp,
  ChevronDown,
  HelpCircle,
  Users,
  Package,
  Globe,
  Clock
} from "lucide-react";

export default function LandingPortalPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 400) {
        setShowBackToTop(true);
      } else {
        setShowBackToTop(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const faqData = [
    {
      q: "How fast can I launch an online store with StoreReady?",
      a: "You can launch in under 10 minutes! Our automated setup wizard allows you to pick from 50+ pre-configured retail store templates and auto-populates 50-120 realistic products with prices, stock counts, and auto-resolved images instantly."
    },
    {
      q: "What are the subscription or transaction fees?",
      a: "StoreReady has ZERO monthly subscription fees or setup costs. We operate on a success-based model charging a small 2-3% platform commission only when you make a sale."
    },
    {
      q: "Are payment gateways and logistics included out of the box?",
      a: "Yes! StoreReady comes integrated with Razorpay for card, UPI, and netbanking payments, as well as Shiprocket for automated logistics and dispatch tracking."
    },
    {
      q: "How are merchant and customer sessions kept separate?",
      a: "StoreReady uses strict version-tagged browser storage isolation (STOREREADY_ADMIN_* vs STOREREADY_CUSTOMER_*) and decoupled JWT auth tokens so merchant administration and shopper cart sessions never collide."
    },
    {
      q: "Can I customize my store catalog after launching?",
      a: "Absolutely. You can add, update, or remove products, edit prices, adjust stock levels, organize categories, create promotional discount codes, and track executive analytics anytime from your Merchant Dashboard."
    }
  ];

  return (
    <div id="top" className="min-h-screen bg-[#F7F9F7] text-[#1E1E1E] font-sans flex flex-col justify-between selection:bg-[#A7F0DD] selection:text-[#345C32]">
      
      {/* ── TOP HEADER ────────────────────────────────────────────────────────── */}
      <header className="border-b border-[#E4E8E3] bg-white/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#345C32] text-white shadow-sm">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight text-[#1E1E1E] block leading-none">
                StoreReady
              </span>
              <span className="text-[10px] font-bold tracking-widest text-[#4D5B10] uppercase">
                Enterprise SaaS
              </span>
            </div>
          </div>

          {/* Desktop Navigation Anchors */}
          <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-6 text-sm font-semibold text-[#5F6368]">
            <a href="#features" className="hover:text-[#345C32] transition-colors py-2">Features</a>
            <a href="#statistics" className="hover:text-[#345C32] transition-colors py-2">Statistics</a>
            <a href="#how-it-works" className="hover:text-[#345C32] transition-colors py-2">How It Works</a>
            <a href="#pricing" className="hover:text-[#345C32] transition-colors py-2">Pricing</a>
            <a href="#testimonials" className="hover:text-[#345C32] transition-colors py-2">Testimonials</a>
            <a href="#faq" className="hover:text-[#345C32] transition-colors py-2">FAQ</a>
          </nav>

          {/* Action CTAs */}
          <div className="hidden sm:flex items-center gap-3">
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

          {/* Mobile Hamburger Button */}
          <button
            data-testid="hamburger-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="sm:hidden p-2.5 rounded-xl border border-[#E4E8E3] bg-white text-[#1E1E1E] hover:bg-[#F7F9F7] transition-all"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation Dropdown — always in DOM, toggled via CSS class */}
        <div
          data-testid="mobile-menu"
          className={`border-t border-[#E4E8E3] bg-white px-4 py-6 space-y-4 shadow-lg ${
            mobileMenuOpen ? 'block' : 'hidden'
          }`}
          aria-hidden={!mobileMenuOpen}
        >
          <nav aria-label="Mobile Navigation" className="flex flex-col space-y-3 font-semibold text-sm text-[#1E1E1E]">
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#345C32]">Features</a>
            <a href="#statistics" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#345C32]">Statistics</a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#345C32]">How It Works</a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#345C32]">Pricing</a>
            <a href="#testimonials" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#345C32]">Testimonials</a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-[#345C32]">FAQ</a>
          </nav>
          <div className="pt-4 border-t border-[#E4E8E3] flex flex-col gap-2.5">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center py-3 rounded-xl border border-[#345C32] text-[#345C32] font-semibold text-sm bg-white"
            >
              Merchant Login
            </Link>
            <Link
              href="/register-business"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center py-3 rounded-xl bg-[#345C32] text-white font-bold text-sm"
            >
              Create Business
            </Link>
          </div>
        </div>
      </header>

      {/* ── MAIN CONTENT ────────────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 space-y-24 flex-grow">
        
        {/* HERO HEADER */}
        <section id="hero" className="relative text-center max-w-4xl mx-auto space-y-6 pt-4">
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
        </section>

        {/* ── TWO DESTINATION CARDS ───────────────────────────────────────────── */}
        <section id="portals" className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          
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
                <span className="px-3.5 py-1 rounded-full bg-[#F7F9F7] border border-[#E4E8E3] text-[#4D5B10] text-xs font-bold uppercase tracking-wider">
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
                  <UserPlus className="w-3.5 h-3.5" /> Customer Register
                </Link>
              </div>
            </div>
          </div>

        </section>

        {/* ── STATISTICS SECTION ──────────────────────────────────────────────── */}
        <section id="statistics" className="pt-8 space-y-8 scroll-mt-24">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-3xl font-extrabold text-[#1E1E1E] tracking-tight">
              Platform Performance &amp; Scale
            </h2>
            <p className="text-[#5F6368] text-base font-normal">
              Trusted infrastructure built for rapid expansion and continuous uptime.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="bg-white p-6 sm:p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm text-center space-y-2 hover:border-[#345C32] transition-colors">
              <div className="w-10 h-10 mx-auto rounded-xl bg-[#EBFBF6] text-[#345C32] flex items-center justify-center">
                <Store className="w-5 h-5" />
              </div>
              <p className="text-3xl sm:text-4xl font-extrabold text-[#1E1E1E]">50+</p>
              <p className="text-xs sm:text-sm font-semibold text-[#5F6368]">Store Templates</p>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm text-center space-y-2 hover:border-[#345C32] transition-colors">
              <div className="w-10 h-10 mx-auto rounded-xl bg-[#EBFBF6] text-[#345C32] flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <p className="text-3xl sm:text-4xl font-extrabold text-[#345C32]">&lt;10 Min</p>
              <p className="text-xs sm:text-sm font-semibold text-[#5F6368]">Avg. Store Setup</p>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm text-center space-y-2 hover:border-[#345C32] transition-colors">
              <div className="w-10 h-10 mx-auto rounded-xl bg-[#EBFBF6] text-[#345C32] flex items-center justify-center">
                <Globe className="w-5 h-5" />
              </div>
              <p className="text-3xl sm:text-4xl font-extrabold text-[#1E1E1E]">99.9%</p>
              <p className="text-xs sm:text-sm font-semibold text-[#5F6368]">Platform Uptime</p>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm text-center space-y-2 hover:border-[#345C32] transition-colors">
              <div className="w-10 h-10 mx-auto rounded-xl bg-[#EBFBF6] text-[#345C32] flex items-center justify-center">
                <Package className="w-5 h-5" />
              </div>
              <p className="text-3xl sm:text-4xl font-extrabold text-[#345C32]">100k+</p>
              <p className="text-xs sm:text-sm font-semibold text-[#5F6368]">Products Processed</p>
            </div>
          </div>
        </section>

        {/* ── THREE-COLUMN FEATURE CARDS ───────────────────────────────────────── */}
        <section id="features" className="pt-8 space-y-8 scroll-mt-24">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-3xl font-extrabold text-[#1E1E1E] tracking-tight">
              Designed for Modern eCommerce
            </h2>
            <p className="text-[#5F6368] text-base font-normal">
              Enterprise-grade tools built for reliability, speed, and clean multi-tenant isolation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm space-y-4 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#EBFBF6] text-[#345C32] flex items-center justify-center">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#1E1E1E]">10-Minute Launch</h3>
              <p className="text-[#5F6368] text-sm leading-relaxed">
                Choose from 50+ pre-built retail templates and automatically populate realistic product libraries in seconds.
              </p>
            </div>

            <div className="bg-white p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm space-y-4 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#EBFBF6] text-[#345C32] flex items-center justify-center">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#1E1E1E]">Session &amp; Tenant Isolation</h3>
              <p className="text-[#5F6368] text-sm leading-relaxed">
                Merchant and customer sessions remain strictly separated in browser storage with isolated API auth tokens.
              </p>
            </div>

            <div className="bg-[#FFFFFF] p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm space-y-4 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#EBFBF6] text-[#345C32] flex items-center justify-center">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#1E1E1E]">Executive Analytics</h3>
              <p className="text-[#5F6368] text-sm leading-relaxed">
                Track revenue, stock velocity, order conversions, customer lifetime value, and promotional campaigns in real-time.
              </p>
            </div>
          </div>
        </section>

        {/* ── HOW IT WORKS SECTION ────────────────────────────────────────────── */}
        <section id="how-it-works" className="pt-8 space-y-10 scroll-mt-24">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBFBF6] border border-[#A7F0DD] text-[#345C32] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-[#9CAC54]" /> Simple 3-Step Process
            </div>
            <h2 className="text-3xl font-extrabold text-[#1E1E1E] tracking-tight">
              How StoreReady Works
            </h2>
            <p className="text-[#5F6368] text-base font-normal">
              Go from zero to a fully operational retail storefront in three quick steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            <div className="bg-white p-8 rounded-[24px] border border-[#E4E8E3] shadow-sm space-y-4 relative">
              <span className="w-10 h-10 rounded-xl bg-[#345C32] text-white font-extrabold text-lg flex items-center justify-center">
                1
              </span>
              <h3 className="text-xl font-bold text-[#1E1E1E]">Pick Your Store Template</h3>
              <p className="text-[#5F6368] text-sm leading-relaxed">
                Select from over 50 industry-specific templates including Fashion, Electronics, Grocery, Beauty, and Home Goods.
              </p>
            </div>

            <div className="bg-white p-8 rounded-[24px] border border-[#E4E8E3] shadow-sm space-y-4 relative">
              <span className="w-10 h-10 rounded-xl bg-[#345C32] text-white font-extrabold text-lg flex items-center justify-center">
                2
              </span>
              <h3 className="text-xl font-bold text-[#1E1E1E]">Auto-Populate Catalog</h3>
              <p className="text-[#5F6368] text-sm leading-relaxed">
                Our dataset generator automatically creates 50-120 items with realistic names, prices, categories, stock, and resolved image URLs.
              </p>
            </div>

            <div className="bg-white p-8 rounded-[24px] border border-[#E4E8E3] shadow-sm space-y-4 relative">
              <span className="w-10 h-10 rounded-xl bg-[#345C32] text-white font-extrabold text-lg flex items-center justify-center">
                3
              </span>
              <h3 className="text-xl font-bold text-[#1E1E1E]">Go Live &amp; Accept Orders</h3>
              <p className="text-[#5F6368] text-sm leading-relaxed">
                Share your store link with customers, accept Razorpay payments, handle orders on your merchant dashboard, and track logistics.
              </p>
            </div>
          </div>
        </section>

        {/* ── PRICING / BUSINESS MODEL SECTION ─────────────────────────────── */}
        <section id="pricing" className="pt-8 space-y-10 scroll-mt-24">
          {/* Section Header */}
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBFBF6] border border-[#A7F0DD] text-[#345C32] text-xs font-bold uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5 text-[#9CAC54]" /> Zero Subscription Fees
            </div>
            <h2 className="text-3xl font-extrabold text-[#1E1E1E] tracking-tight">
              Free to Launch. We Grow When You Grow.
            </h2>
            <p className="text-[#5F6368] text-base font-normal">
              No monthly fees, no hidden charges, no lock-in contracts. StoreReady earns a small commission only when you make a sale.
            </p>
          </div>

          {/* Hero Stat Card */}
          <div className="relative bg-[#345C32] rounded-[24px] p-10 sm:p-14 text-center text-white overflow-hidden shadow-xl shadow-green-900/20">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-48 bg-[#A7F0DD]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 space-y-4">
              <p className="text-[#A7F0DD] text-sm font-bold uppercase tracking-widest">Platform Commission</p>
              <div className="flex items-baseline justify-center gap-2">
                <span className="text-7xl sm:text-8xl font-black text-white leading-none">2–3</span>
                <span className="text-4xl font-extrabold text-[#A7F0DD]">%</span>
              </div>
              <p className="text-white/80 text-base sm:text-lg font-medium max-w-md mx-auto">
                per successful transaction — that&apos;s all we ever charge.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-xs text-white/85 font-medium">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#A7F0DD]" /> No monthly subscription</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#A7F0DD]" /> No setup fee</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#A7F0DD]" /> No hidden charges</span>
              </div>
            </div>
          </div>

          {/* 3-Column Model Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm space-y-4 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#EBFBF6] text-[#345C32] flex items-center justify-center">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#1E1E1E]">Launch for Free</h3>
              <p className="text-[#5F6368] text-sm leading-relaxed">
                Create your store, configure your catalog, set up payments, and go live — all at zero upfront cost. Pay nothing until your first order comes in.
              </p>
            </div>

            <div className="bg-white p-8 rounded-[20px] border-2 border-[#345C32] shadow-md space-y-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-[#345C32] text-white text-[10px] font-extrabold px-3 py-1 rounded-bl-xl uppercase tracking-wider">
                Our Model
              </div>
              <div className="w-12 h-12 rounded-2xl bg-[#EBFBF6] text-[#345C32] flex items-center justify-center">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#1E1E1E]">2–3% Per Transaction</h3>
              <p className="text-[#5F6368] text-sm leading-relaxed">
                We earn a small 2–3% commission only when you complete a sale. Our revenue is directly tied to your success — we grow when you grow.
              </p>
            </div>

            <div className="bg-white p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm space-y-4 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#EBFBF6] text-[#345C32] flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#1E1E1E]">Everything Included</h3>
              <p className="text-[#5F6368] text-sm leading-relaxed">
                Full access to inventory management, CRM, promotions, analytics, payment integration, and logistics — all included from day one.
              </p>
            </div>
          </div>

          {/* What You Get */}
          <div className="bg-[#F7F9F7] rounded-[20px] border border-[#E4E8E3] p-8 sm:p-10">
            <h3 className="text-lg font-extrabold text-[#1E1E1E] mb-6 text-center">Everything You Get — At No Monthly Cost</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-3 text-sm text-[#1E1E1E] font-medium">
              {[
                "50+ Pre-built store templates",
                "Auto-populated product catalog",
                "Razorpay payment integration",
                "Multi-tenant inventory management",
                "Built-in CRM & customer portal",
                "Promotions & discount engine",
                "Shiprocket logistics integration",
                "Executive analytics dashboard",
                "WhatsApp order management",
                "Mobile-first PWA storefront",
                "Category-specific storefronts",
                "Priority 24/7 merchant support",
              ].map((item) => (
                <div key={item} className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#345C32] flex-shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
            <div className="mt-8 text-center">
              <Link
                href="/register-business"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-[#345C32] hover:bg-[#284926] text-white font-bold text-sm shadow-sm transition-all active:scale-[0.99]"
              >
                Launch Your Store — Free <ArrowRight className="w-4 h-4" />
              </Link>
              <p className="mt-3 text-xs text-[#5F6368]">No credit card required. No monthly fees. Ever.</p>
            </div>
          </div>
        </section>

        {/* ── TESTIMONIALS SECTION ────────────────────────────────────────────── */}
        <section id="testimonials" className="pt-8 space-y-8 scroll-mt-24">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-3xl font-extrabold text-[#1E1E1E] tracking-tight">
              Trusted by Merchants Worldwide
            </h2>
            <p className="text-[#5F6368] text-base font-normal">
              See how business owners{" "}
              <Link href="/store" className="text-[#345C32] font-semibold hover:underline">launch</Link>{" "}and{" "}
              <Link href="/register-business" className="text-[#345C32] font-semibold hover:underline">scale</Link>{" "}with StoreReady.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm space-y-4 hover:shadow-md transition-all">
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

            <div className="bg-white p-8 rounded-[20px] border border-[#E4E8E3] shadow-sm space-y-4 hover:shadow-md transition-all">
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
        </section>

        {/* ── FAQ SECTION ─────────────────────────────────────────────────────── */}
        <section id="faq" className="pt-8 space-y-8 scroll-mt-24">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBFBF6] border border-[#A7F0DD] text-[#345C32] text-xs font-bold uppercase tracking-wider">
              <HelpCircle className="w-3.5 h-3.5 text-[#9CAC54]" /> Got Questions?
            </div>
            <h2 className="text-3xl font-extrabold text-[#1E1E1E] tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-[#5F6368] text-base font-normal">
              Everything you need to know about setting up and running your StoreReady store.
            </p>
          </div>

          <div className="max-w-3xl mx-auto space-y-4">
            {faqData.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <div
                  key={index}
                  className="bg-white rounded-[16px] border border-[#E4E8E3] overflow-hidden transition-all shadow-sm"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between font-bold text-base text-[#1E1E1E] hover:text-[#345C32] transition-colors focus:outline-none focus:ring-2 focus:ring-[#345C32] focus:ring-offset-2"
                    aria-expanded={isOpen}
                    aria-controls={`faq-answer-${index}`}
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`w-5 h-5 text-[#5F6368] transition-transform duration-200 ${isOpen ? "rotate-180 text-[#345C32]" : ""}`} />
                  </button>
                  {isOpen && (
                    <div
                      id={`faq-answer-${index}`}
                      className="px-6 pb-5 text-sm text-[#5F6368] leading-relaxed border-t border-[#F0F3EF] pt-3 animate-fade-in"
                    >
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

      </main>

      {/* ── FLOATING BACK TO TOP BUTTON ───────────────────────────────────────── */}
      {showBackToTop && (
        <button
          data-testid="back-to-top"
          onClick={scrollToTop}
          className="fixed bottom-6 right-6 z-50 p-3.5 rounded-full bg-[#345C32] text-white shadow-lg hover:bg-[#284926] transition-all transform hover:scale-110 active:scale-95 border border-[#A7F0DD]/30"
          aria-label="Back to Top"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}

      {/* ── FOOTER (Dark Green #345C32) ─────────────────────────────────────── */}
      <footer id="footer" className="bg-[#345C32] text-white pt-16 pb-10 border-t border-[#284926] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">

          {/* ── 4-Column Link Grid ── */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pb-12 border-b border-[#437241]">

            {/* Brand Column */}
            <div className="col-span-2 md:col-span-1 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-white/10 text-white">
                  <Store className="w-5 h-5" />
                </div>
                <span className="font-extrabold text-xl tracking-tight text-white">StoreReady</span>
              </div>
              <p className="text-white/70 text-sm leading-relaxed max-w-[200px] font-normal">
                Build professional online stores in minutes with enterprise-grade tools.
              </p>
            </div>

            {/* Product Column */}
            <div className="space-y-4">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#A7F0DD]">Product</h4>
              <ul className="space-y-2.5 text-sm text-white/75 font-medium">
                <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="#pricing" className="hover:text-white transition-colors">Pricing</a></li>
                <li><Link href="/setup-store" className="hover:text-white transition-colors">Store Setup</Link></li>
                <li><Link href="/store" className="hover:text-white transition-colors">Browse Catalog</Link></li>
              </ul>
            </div>

            {/* Merchants Column */}
            <div className="space-y-4">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#A7F0DD]">Merchants</h4>
              <ul className="space-y-2.5 text-sm text-white/75 font-medium">
                <li><Link href="/register-business" className="hover:text-white transition-colors">Create Business</Link></li>
                <li><Link href="/login" className="hover:text-white transition-colors">Merchant Login</Link></li>
                <li><Link href="/dashboard" className="hover:text-white transition-colors">Dashboard</Link></li>
                <li><Link href="/dashboard/analytics" className="hover:text-white transition-colors">Analytics</Link></li>
              </ul>
            </div>

            {/* Customers Column */}
            <div className="space-y-4">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#A7F0DD]">Customers</h4>
              <ul className="space-y-2.5 text-sm text-white/75 font-medium">
                <li><Link href="/store" className="hover:text-white transition-colors">Customer Storefront</Link></li>
                <li><Link href="/store/login" className="hover:text-white transition-colors">Customer Login</Link></li>
                <li><Link href="/store/register" className="hover:text-white transition-colors">Customer Register</Link></li>
                <li><Link href="/store/account" className="hover:text-white transition-colors">My Account</Link></li>
              </ul>
            </div>

          </div>

          {/* ── Bottom Row ── */}
          <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-white/85 font-normal gap-4">
            <p>&copy; {new Date().getFullYear()} StoreReady Inc. All rights reserved.</p>
            <p>Built with Next.js, TypeScript &amp; Multi-Tenant Architecture.</p>
          </div>

        </div>
      </footer>
    </div>
  );
}
