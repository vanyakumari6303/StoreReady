"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  Store,
  HeartPulse,
  Laptop,
  Smartphone,
  Shirt,
  Footprints,
  UtensilsCrossed,
  Cake,
  Coffee,
  PenTool,
  BookOpen,
  Armchair,
  Wrench,
  Dog,
  Gamepad2,
  Trophy,
  Sparkles,
  Gem,
  Gift,
  Leaf,
  Fish,
  Flame,
  GlassWater,
  IceCream,
  CupSoda,
  Pizza,
  Soup,
  Tv,
  Volume2,
  Gamepad,
  Camera,
  Car,
  Bike,
  Baby,
  FlameKindling,
  Briefcase,
  Clock,
  Palette,
  Music,
  Printer,
  Flower2,
  Bed,
  Lightbulb,
  Flower,
  Stethoscope,
  Dumbbell,
  ShieldPlus,
  Sparkle,
  Construction,
  ChefHat,
  Hammer,
  Search,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  ChevronsRight,
  Sparkle as SparkleIcon,
  Play,
  Eye,
  Info,
  Check,
  Landmark
} from "lucide-react";
import { STORE_TEMPLATES, StoreTemplate } from "@/lib/store-templates/templates";
import { generateProductsForTemplate, CatalogProduct } from "@/lib/store-templates/products";
import { getCategoryImage } from "@/lib/store-templates/category-images";
import { createProduct, fetchProducts } from "@/lib/api/inventory";
import LoadingSpinner from "@/components/LoadingSpinner";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { STORAGE_KEYS } from "@/lib/storage-keys";
import { APP_ROUTES } from "@/lib/constants/routes";

// Map icon string name to Lucide components
const IconMap: Record<string, React.ComponentType<any>> = {
  ShoppingBag, Store, HeartPulse, Laptop, Smartphone, Shirt, Footprints,
  UtensilsCrossed, Cake, Coffee, PenTool, BookOpen, Armchair, Wrench, Dog,
  Gamepad2, Trophy, Sparkles, Gem, Gift, Leaf, Fish, Flame, GlassWater,
  IceCream, CupSoda, Pizza, Soup, Tv, Volume2, Gamepad, Camera, Car, Bike,
  Baby, FlameKindling, Briefcase, Clock, Palette, Music, Printer, Flower2,
  Bed, Lightbulb, Flower, Stethoscope, Dumbbell, ShieldPlus, Sparkle,
  Construction, ChefHat, Hammer
};

// Maps onboard_category key to matching template IDs (Phase 3)
const RECOMMENDATION_MAP: Record<string, string[]> = {
  food: ["grocery-store", "supermarket", "bakery", "cafe", "restaurant", "organic-foods-store", "seafood-market", "meat-butcher-shop", "wine-liquor-store", "ice-cream-parlor", "smoothie-juice-bar", "pizza-pasta-shop", "fast-food-joint", "gourmet-foods-spices-store"],
  electronics: ["mobile-shop", "electronics-store", "gaming-center-shop", "audio-sound-shop", "camera-photo-store", "home-appliances-store"],
  fashion: ["fashion-store", "footwear-store", "jewelry-store", "watches-timepieces-store", "activewear-shop", "baby-kids-clothing-store", "leather-goods-luggage-store"],
  beauty: ["cosmetics-store", "pharmacy", "health-wellness-shop", "medical-equipment-supply-shop"],
  home: ["furniture-store", "home-decor-gifts-store", "home-appliances-store", "lighting-lamps-shop", "office-furniture-store", "gardening-plant-nursery", "mattress-bedding-store"],
  sports: ["sports-store", "fitness-gym-gear-store", "bike-bicycle-shop", "activewear-shop"]
};

interface ToastMessage {
  id: number;
  text: string;
  type: "success" | "info" | "error";
}

export default function SetupStorePage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Wizard Steps: "select" | "categories" | "preview" | "bank" | "importing" | "success"
  const [step, setStep] = useState<"select" | "categories" | "preview" | "bank" | "importing" | "success">("select");

  // Bank Setup States - use useLocalStorage for persistence
  const [bankName, setBankName] = useLocalStorage<string>(STORAGE_KEYS.wizardBankDetails + "_bankName", "");
  const [accountNumber, setAccountNumber] = useLocalStorage<string>(STORAGE_KEYS.wizardBankDetails + "_accountNumber", "");
  const [ifscCode, setIfscCode] = useLocalStorage<string>(STORAGE_KEYS.wizardBankDetails + "_ifscCode", "");
  const [accountHolder, setAccountHolder] = useLocalStorage<string>(STORAGE_KEYS.wizardBankDetails + "_accountHolder", "");

  // Selection States
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<StoreTemplate | null>(null);
  const [onboardCategory, setOnboardCategory] = useLocalStorage<string | null>(STORAGE_KEYS.onboardCategory, null);

  // Category Configuration (Phase 5)
  const [categoryStates, setCategoryStates] = useState<Record<string, boolean>>({});

  // Products to Import & Pricing States
  const [productsToImport, setProductsToImport] = useState<CatalogProduct[]>([]);
  const [estValuation, setEstValuation] = useState(0);

  // Importing & KPI Counters
  const [progress, setProgress] = useState(0);
  const [currentItemName, setCurrentItemName] = useState("");
  const [importedCount, setImportedCount] = useState(0);
  const [createdCount, setCreatedCount] = useState(0);
  const [skippedCount, setSkippedCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [importedCategoriesCount, setImportedCategoriesCount] = useState(0);
  const [timeTaken, setTimeTaken] = useState(0); // in seconds
  
  // Custom simple toast list
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const handleProceedToBank = () => {
    setStep("bank");
  };

  const handleSaveBankAndImport = () => {
    // Bank details are already persisted via useLocalStorage
    handleImportCatalog();
  };

  const addToast = (text: string, type: "success" | "info" | "error" = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // Client-side template filtering
  const filteredTemplates = STORE_TEMPLATES.filter(
    (t) =>
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Smart suggestions grouping
  const recommendedIds = onboardCategory ? (RECOMMENDATION_MAP[onboardCategory] || []) : [];
  const recommendedTemplates = filteredTemplates.filter((t) => recommendedIds.includes(t.id));
  const otherTemplates = filteredTemplates.filter((t) => !recommendedIds.includes(t.id));

  // Handle template selection
  const handleSelectTemplate = (template: StoreTemplate) => {
    setSelectedTemplate(template);
    
    // Initialize all categories as checked/enabled by default
    const initialStates: Record<string, boolean> = {};
    template.categories.forEach((cat) => {
      initialStates[cat] = true;
    });
    setCategoryStates(initialStates);
    setStep("categories");
  };

  // Transition from category toggle selection to preview
  const handleProceedToPreview = () => {
    if (!selectedTemplate) return;

    // Generate products for the selected template
    const allProducts = generateProductsForTemplate(selectedTemplate.id);
    
    // Filter to only include products belonging to selected categories (Phase 5)
    const filteredProducts = allProducts.filter((p) => categoryStates[p.category] === true);
    
    const totalValuation = filteredProducts.reduce((acc, curr) => acc + curr.price * curr.stock_quantity, 0);

    setProductsToImport(filteredProducts);
    setEstValuation(totalValuation);
    setStep("preview");
    addToast("Selected categories configured. Catalog preview loaded.", "info");
  };

  // Perform Catalog Import (Batch processing + duplicate checks)
  const handleImportCatalog = async () => {
    if (!selectedTemplate || productsToImport.length === 0) return;

    setStep("importing");
    setProgress(0);
    setImportedCount(0);
    setCreatedCount(0);
    setSkippedCount(0);
    setFailedCount(0);

    const startTime = Date.now();

    // 1. Fetch current inventory to perform duplicate checking
    let existingProductNames = new Set<string>();
    try {
      addToast("Scanning current inventory to prevent duplicate entries...", "info");
      const currentProducts = await fetchProducts();
      existingProductNames = new Set(
        currentProducts.map((p) => p.name.trim().toLowerCase())
      );
    } catch (err) {
      console.error("Failed to query existing products:", err);
    }

    // 2. Setup batch runner (5-10 concurrent requests)
    const batchSize = 6;
    const uniqueImportedCategories = new Set<string>();
    const cacheImportsList: { name: string; category: string; price: number }[] = [];
    let tempCreated = 0;
    let tempSkipped = 0;
    let tempFailed = 0;

    for (let i = 0; i < productsToImport.length; i += batchSize) {
      const batchItems = productsToImport.slice(i, i + batchSize);

      const promises = batchItems.map(async (product) => {
        // Duplicate checking
        if (existingProductNames.has(product.name.trim().toLowerCase())) {
          tempSkipped++;
          setSkippedCount(tempSkipped);
          
          // Track skipped products in success listing too
          cacheImportsList.push({
            name: product.name,
            category: product.category,
            price: product.price
          });
          return;
        }

        try {
          setCurrentItemName(product.name);
          
          // Do NOT send image_url parameter in API payload (Phase 8 Constraint)
          await createProduct({
            name: product.name,
            description: product.description,
            price: product.price,
            stock_quantity: product.stock_quantity,
            category: product.category,
          });

          tempCreated++;
          setCreatedCount(tempCreated);
          if (product.category) {
            uniqueImportedCategories.add(product.category);
          }

          // Cache imported products list
          cacheImportsList.push({
            name: product.name,
            category: product.category,
            price: product.price
          });
        } catch (err) {
          console.error(`Error importing ${product.name}:`, err);
          tempFailed++;
          setFailedCount(tempFailed);
        }
      });

      // Execute current batch concurrently
      await Promise.all(promises);

      // Update total processed count & progress percentage
      const processedSoFar = Math.min(i + batchSize, productsToImport.length);
      setImportedCount(processedSoFar);
      setProgress(Math.round((processedSoFar / productsToImport.length) * 100));
    }

    // Phase 6 — Import Cache (Do not store image_url)
    try {
      localStorage.setItem(STORAGE_KEYS.wizardRecentImports, JSON.stringify(cacheImportsList.slice(0, 8)));
    } catch (e) {
      console.error("Failed to write recent imports cache:", e);
    }

    const duration = Math.round((Date.now() - startTime) / 1000);
    setTimeTaken(duration || 1);
    setImportedCategoriesCount(uniqueImportedCategories.size);
    setStep("success");
    addToast("Store setup catalog import completed!", "success");
  };

  const handleSkip = () => {
    addToast("Bypassing setup wizard. Redirecting to dashboard...", "info");
    startTransition(() => {
      router.push("/dashboard");
    });
  };

  // Toggle category on/off (Phase 5)
  const toggleCategory = (cat: string) => {
    setCategoryStates((prev) => ({
      ...prev,
      [cat]: !prev[cat]
    }));
  };

  return (
    <div className="space-y-8 min-h-[500px]">
      
      {/* Toast Notification Container */}
      <div className="fixed top-6 right-6 z-50 flex flex-col gap-2.5 max-w-sm w-full">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`p-4 rounded-2xl border shadow-xl flex items-start gap-3 animate-in slide-in-from-right duration-250 ${
              toast.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-emerald-950/20 dark:border-emerald-800"
                : toast.type === "error"
                ? "bg-rose-50 border-rose-200 text-rose-950 dark:bg-rose-950/20 dark:border-rose-800"
                : "bg-amber-50 border-amber-200 text-amber-950 dark:bg-amber-950/20 dark:border-amber-800"
            }`}
          >
            {toast.type === "success" && <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />}
            {toast.type === "error" && <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600 dark:text-rose-400" />}
            {toast.type === "info" && <Info className="w-5 h-5 flex-shrink-0 text-amber-600 dark:text-amber-400" />}
            <span className="text-xs font-bold leading-normal">{toast.text}</span>
          </div>
        ))}
      </div>

      {/* Step Header */}
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h2 className="text-3xl font-black tracking-tight text-zinc-900 dark:text-white">
          Launch Your Store
        </h2>
        <p className="text-sm font-semibold text-zinc-500 dark:text-zinc-400">
          Guided 10-Minute Setup Wizard. Select a pre-configured template to kickstart your inventory.
        </p>
      </div>

      {/* STEP 1: Select Template (Phase 3) */}
      {step === "select" && (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between p-4 rounded-2xl border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-900">
            {/* Search Input */}
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 dark:text-zinc-500" />
              <input
                type="text"
                placeholder="Search templates (e.g. Cafe, Bakery)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20 text-sm font-semibold"
              />
            </div>
            
            {/* Skip Button */}
            <button
              onClick={handleSkip}
              disabled={isPending}
              className="w-full sm:w-auto px-5 py-2 rounded-xl text-sm font-bold border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-650 dark:text-zinc-350 transition-colors"
            >
              Skip Setup Wizard &rarr;
            </button>
          </div>

          {/* Recommended Section (Phase 3) */}
          {onboardCategory && recommendedTemplates.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-ping" />
                <h3 className="text-lg font-black text-zinc-900 dark:text-white">Recommended For Your Business</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {recommendedTemplates.map((template) => {
                  const IconComponent = IconMap[template.icon] || ShoppingBag;
                  const generated = generateProductsForTemplate(template.id);
                  return (
                    <div
                      key={template.id}
                      onClick={() => handleSelectTemplate(template)}
                      className="group relative p-6 rounded-3xl border border-zinc-200 dark:border-zinc-850 hover:border-emerald-500 dark:hover:border-emerald-500/50 bg-white dark:bg-zinc-900 shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-4"
                      style={{ borderLeftWidth: "4px", borderLeftColor: "#8CC0EB" }} // StoreReady color accent
                    >
                      <div className="space-y-3">
                        <div className="p-3 rounded-2xl w-fit text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 transition-transform group-hover:scale-110 duration-300">
                          <IconComponent className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="text-lg font-black text-zinc-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                            {template.name}
                          </h4>
                          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 leading-relaxed">
                            {template.description}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800 text-xs font-bold text-zinc-500 uppercase tracking-wider">
                        <span className="flex flex-col gap-0.5">
                          <span>{template.categories.length} Categories</span>
                          <span className="text-[10px] text-zinc-400 font-medium">{generated.length} Products</span>
                        </span>
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-black">
                          Select <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* All Templates Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-black text-zinc-900 dark:text-white">
              {onboardCategory && recommendedTemplates.length > 0 ? "All Templates" : "Select Store Template"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {(onboardCategory && recommendedTemplates.length > 0 ? otherTemplates : filteredTemplates).map((template) => {
                const IconComponent = IconMap[template.icon] || ShoppingBag;
                const generated = generateProductsForTemplate(template.id);
                return (
                  <div
                    key={template.id}
                    onClick={() => handleSelectTemplate(template)}
                    className="group relative p-6 rounded-3xl border border-zinc-200 dark:border-zinc-850 hover:border-indigo-500 dark:hover:border-indigo-500/50 bg-white dark:bg-zinc-900 shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div 
                        className="p-3 rounded-2xl w-fit text-indigo-600 dark:text-indigo-400 transition-transform group-hover:scale-110 duration-300"
                        style={{ backgroundColor: "#BFDDF0" }}
                      >
                        <IconComponent className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-lg font-black text-zinc-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {template.name}
                        </h4>
                        <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 leading-relaxed">
                          {template.description}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800 text-xs font-bold text-zinc-500 uppercase tracking-wider">
                      <span className="flex flex-col gap-0.5">
                        <span>{template.categories.length} Categories</span>
                        <span className="text-[10px] text-zinc-400 font-medium">{generated.length} Products</span>
                      </span>
                      <span className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-black">
                        Select <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Select Categories (Phase 5) */}
      {step === "categories" && selectedTemplate && (
        <div className="max-w-xl mx-auto rounded-3xl border border-zinc-200 dark:border-zinc-850 bg-white dark:bg-zinc-900 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="p-6 md:p-8 space-y-6">
            <div className="flex items-center gap-4">
              <div 
                className="p-4 rounded-2xl text-indigo-600 dark:text-indigo-400"
                style={{ backgroundColor: "#BFDDF0" }}
              >
                {React.createElement(IconMap[selectedTemplate.icon] || ShoppingBag, { className: "w-8 h-8" })}
              </div>
              <div>
                <span className="text-xs font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Step 2: Customize</span>
                <h3 className="text-2xl font-black text-zinc-900 dark:text-white">Select Categories</h3>
              </div>
            </div>

            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              Choose which categories to import into your store. Uncheck categories to exclude them and limit product creation.
            </p>

            {/* Category Toggle List */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[250px] overflow-y-auto p-1.5 rounded-2xl border border-zinc-150 dark:border-zinc-800 bg-zinc-50/20 dark:bg-zinc-950/20 scrollbar-thin">
              {selectedTemplate.categories.map((cat) => (
                <div
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer select-none transition-all duration-200 ${
                    categoryStates[cat]
                      ? "border-indigo-500/40 bg-indigo-50/25 dark:bg-indigo-950/10 text-indigo-950 dark:text-indigo-300 font-extrabold"
                      : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 font-semibold"
                  }`}
                >
                  <span className="text-xs">{cat}</span>
                  <div className={`w-5 h-5 rounded-lg flex items-center justify-center border transition-all duration-200 ${
                    categoryStates[cat]
                      ? "bg-indigo-600 border-indigo-600 text-white"
                      : "border-zinc-300 dark:border-zinc-700"
                  }`}>
                    {categoryStates[cat] && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </div>
              ))}
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-3 pt-6 border-t border-zinc-150 dark:border-zinc-800">
              <button
                onClick={() => setStep("select")}
                className="px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-850 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-700 dark:text-zinc-300 text-sm font-semibold transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              
              <button
                onClick={handleSkip}
                className="px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-850 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-500 dark:text-zinc-400 text-sm font-semibold transition-colors"
              >
                Skip
              </button>

              <button
                onClick={handleProceedToPreview}
                disabled={!Object.values(categoryStates).some(Boolean)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-lg shadow-indigo-600/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Proceed to Preview <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: Catalog Preview (Phase 4 Visual Product Cards) */}
      {step === "preview" && selectedTemplate && (
        <div className="max-w-3xl mx-auto rounded-3xl border border-zinc-200 dark:border-zinc-850 bg-white dark:bg-zinc-900 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="p-6 md:p-8 space-y-6">
            
            {/* Template Header */}
            <div className="flex items-center gap-4">
              <div 
                className="p-4 rounded-2xl text-indigo-600 dark:text-indigo-400"
                style={{ backgroundColor: "#BFDDF0" }}
              >
                {React.createElement(IconMap[selectedTemplate.icon] || ShoppingBag, { className: "w-8 h-8" })}
              </div>
              <div>
                <span className="text-xs font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Step 3: Preview</span>
                <h3 className="text-2xl font-black text-zinc-900 dark:text-white">{selectedTemplate.name}</h3>
              </div>
            </div>

            {/* Catalog Metrics */}
            <div 
              className="grid grid-cols-3 gap-4 p-4 rounded-2xl border text-center"
              style={{ backgroundColor: "#FFF9D2", borderColor: "#FFEBCC" }}
            >
              <div>
                <span className="block text-[10px] font-bold text-zinc-650 uppercase tracking-wider">Categories</span>
                <span className="text-lg font-black text-zinc-900">
                  {Object.values(categoryStates).filter(Boolean).length}
                </span>
              </div>
              <div className="border-x border-zinc-200/50">
                <span className="block text-[10px] font-bold text-zinc-650 uppercase tracking-wider">Products Selected</span>
                <span className="text-lg font-black text-zinc-900">{productsToImport.length}</span>
              </div>
              <div>
                <span className="block text-[10px] font-bold text-zinc-650 uppercase tracking-wider">Est. Value</span>
                <span className="text-lg font-black text-emerald-700 font-mono">₹{estValuation.toLocaleString()}</span>
              </div>
            </div>

            {/* Visual Product Preview Cards Grid (Phase 4) */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider block">Starter Catalog Preview</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 max-h-[320px] overflow-y-auto p-1.5 rounded-2xl border border-zinc-150 dark:border-zinc-800 bg-zinc-50/20 dark:bg-zinc-950/20 scrollbar-thin">
                {productsToImport.map((prod, idx) => (
                  <div 
                    key={idx} 
                    className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm flex flex-col justify-between space-y-3 hover:shadow transition-shadow"
                  >
                    {/* Derived category image dynamically */}
                    <div className="h-24 w-full rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center border border-zinc-150 dark:border-zinc-750">
                      <img 
                        src={getCategoryImage(prod.category)} 
                        alt={prod.category} 
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="space-y-1">
                      <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide bg-indigo-50 dark:bg-indigo-950/20 text-indigo-650 dark:text-indigo-400">
                        {prod.category}
                      </span>
                      <h4 className="text-xs font-black text-zinc-900 dark:text-white line-clamp-1">{prod.name}</h4>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-850 text-xs font-semibold text-zinc-500">
                      <span className="font-extrabold text-zinc-850 dark:text-zinc-200 font-mono">₹{prod.price}</span>
                      <span>Stock: {prod.stock_quantity}</span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[10px] font-medium text-zinc-400 text-center">Displaying {productsToImport.length} products to be imported.</p>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-6 border-t border-zinc-150 dark:border-zinc-850">
              <div className="flex w-full sm:w-auto gap-3">
                <button
                  onClick={() => setStep("categories")}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-850 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-700 dark:text-zinc-300 text-sm font-semibold transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                
                <button
                  onClick={handleSkip}
                  className="flex-1 sm:flex-none px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-850 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-500 dark:text-zinc-400 text-sm font-semibold transition-colors"
                >
                  Skip Wizard
                </button>
              </div>

              <button
                onClick={handleProceedToBank}
                className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-650 hover:bg-indigo-700 text-white text-sm font-bold shadow-lg shadow-indigo-600/10 transition-colors"
              >
                Configure Payouts &amp; Continue <ChevronsRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      )}

      {/* STEP 3.5: Bank Payout Setup */}
      {step === "bank" && (
        <div className="max-w-md mx-auto rounded-3xl border border-zinc-200 dark:border-zinc-850 bg-white dark:bg-zinc-900 shadow-xl p-8 space-y-6 animate-in fade-in zoom-in-95 duration-200">
          <div className="space-y-1 text-center">
            <div className="p-3 rounded-2xl w-fit bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 mx-auto">
              <Landmark className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-black text-zinc-900 dark:text-white">Configure Payout Bank Account</h3>
            <p className="text-xs font-semibold text-zinc-450 dark:text-zinc-500">
              Set up your bank details for automated Razorpay instant settlements.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Account Holder Name</label>
              <input
                type="text"
                placeholder="e.g. John Doe"
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-650 text-sm font-semibold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Bank Name</label>
              <input
                type="text"
                placeholder="e.g. HDFC Bank"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-650 text-sm font-semibold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Account Number</label>
              <input
                type="text"
                placeholder="e.g. 50100234567890"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-650 text-sm font-semibold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">IFSC Code</label>
              <input
                type="text"
                placeholder="e.g. HDFC0000123"
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-650 text-sm font-semibold"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-zinc-150 dark:border-zinc-850">
            <button
              onClick={() => setStep("preview")}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-850 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-750 dark:text-zinc-200 text-sm font-semibold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>

            <button
              onClick={handleSaveBankAndImport}
              disabled={!accountHolder || !bankName || !accountNumber || !ifscCode}
              className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-650 hover:bg-indigo-750 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold shadow-lg shadow-indigo-600/10 transition-colors"
            >
              Save &amp; Go Live! <Play className="w-4 h-4 fill-current" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: Importing Catalog (Progress Page) */}
      {step === "importing" && selectedTemplate && (
        <div className="max-w-md mx-auto rounded-3xl border border-zinc-200 dark:border-zinc-850 bg-white dark:bg-zinc-900 shadow-xl p-8 space-y-6 text-center animate-in fade-in zoom-in-95 duration-200">
          <LoadingSpinner size="lg" className="mx-auto" />
          
          <div className="space-y-1">
            <h3 className="text-xl font-black text-zinc-900 dark:text-white">Importing products...</h3>
            <p className="text-xs font-semibold text-zinc-400 dark:text-zinc-500">Creating catalog libraries & custom product lines in parallel batches...</p>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold text-zinc-500 uppercase tracking-wider">
              <span>{importedCount} / {productsToImport.length} Processed</span>
              <span>{progress}%</span>
            </div>
            
            {/* Visual Bar */}
            <div className="h-2.5 w-full bg-zinc-100 dark:bg-zinc-950 rounded-full overflow-hidden border border-zinc-200/50 dark:border-zinc-800/30">
              <div 
                className="h-full bg-indigo-650 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Incremental Stats */}
          <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/20 border border-zinc-150 dark:border-zinc-850 text-center text-xs font-semibold">
            <div>
              <span className="block text-[10px] text-zinc-400 uppercase">Created</span>
              <span className="font-extrabold text-emerald-650">{createdCount}</span>
            </div>
            <div className="border-x border-zinc-200 dark:border-zinc-850">
              <span className="block text-[10px] text-zinc-400 uppercase">Skipped</span>
              <span className="font-extrabold text-amber-650">{skippedCount}</span>
            </div>
            <div>
              <span className="block text-[10px] text-zinc-400 uppercase">Failed</span>
              <span className="font-extrabold text-rose-650">{failedCount}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-150 dark:border-zinc-850 text-xs font-semibold text-zinc-500 truncate">
            Current: <span className="font-bold text-zinc-800 dark:text-zinc-200">{currentItemName || "Starting..."}</span>
          </div>
        </div>
      )}

      {/* STEP 5: Success Summary Screen */}
      {step === "success" && selectedTemplate && (
        <div className="max-w-md mx-auto rounded-3xl border border-zinc-200 dark:border-zinc-850 bg-white dark:bg-zinc-900 shadow-xl p-8 text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
          
          <div 
            className="w-16 h-16 rounded-full text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto border border-emerald-250 dark:border-emerald-900/30 shadow-md animate-bounce"
            style={{ backgroundColor: "#BFDDF0" }}
          >
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div className="space-y-1">
            <h3 className="text-2xl font-black text-zinc-900 dark:text-white">Store Ready!</h3>
            <p className="text-xs font-semibold text-zinc-400 dark:text-zinc-500">Your store setup has completed in record time.</p>
          </div>

          {/* Detailed metrics summary */}
          <div className="grid grid-cols-2 gap-3.5 text-left text-xs">
            <div className="p-3 rounded-xl border border-zinc-150 dark:border-zinc-850 bg-zinc-50/50 dark:bg-zinc-950/10">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-0.5">Imported Products</span>
              <span className="text-base font-extrabold text-zinc-900 dark:text-white">{createdCount}</span>
            </div>
            
            <div className="p-3 rounded-xl border border-zinc-150 dark:border-zinc-850 bg-zinc-50/50 dark:bg-zinc-950/10">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-0.5">Imported Categories</span>
              <span className="text-base font-extrabold text-zinc-900 dark:text-white">{importedCategoriesCount}</span>
            </div>

            <div className="p-3 rounded-xl border border-zinc-150 dark:border-zinc-850 bg-zinc-50/50 dark:bg-zinc-950/10">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-0.5">Failed Products</span>
              <span className="text-base font-extrabold text-rose-600">{failedCount}</span>
            </div>

            <div className="p-3 rounded-xl border border-zinc-150 dark:border-zinc-850 bg-zinc-50/50 dark:bg-zinc-950/10">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-0.5">Skipped Products</span>
              <span className="text-base font-extrabold text-amber-600">{skippedCount}</span>
            </div>

            <div className="p-3 rounded-xl border border-zinc-150 dark:border-zinc-850 bg-zinc-50/50 dark:bg-zinc-950/10">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-0.5">Success Rate</span>
              <span className="text-base font-extrabold text-zinc-900 dark:text-white">
                {Math.round(((createdCount + skippedCount) / (productsToImport.length || 1)) * 100)}%
              </span>
            </div>

            <div className="p-3 rounded-xl border border-zinc-150 dark:border-zinc-850 bg-zinc-50/50 dark:bg-zinc-950/10">
              <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-0.5">Est. Time Saved</span>
              <span className="text-base font-extrabold text-zinc-900 dark:text-white">
                {Math.round((createdCount * 45) / 60)} min
              </span>
            </div>
          </div>

          <div 
            className="text-xs font-semibold text-zinc-800 p-4 rounded-2xl border flex items-center justify-center gap-2"
            style={{ backgroundColor: "#FFEBCC", borderColor: "#FFD29D" }}
          >
            <SparkleIcon className="w-4 h-4 text-indigo-500 animate-spin" />
            <span>Successfully configured starter catalog templates!</span>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => router.push("/inventory")}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-700 dark:text-zinc-350 text-sm font-semibold transition-colors"
            >
              <Eye className="w-4 h-4" /> View Inventory
            </button>

            <button
              onClick={() => router.push("/dashboard")}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-indigo-650 hover:bg-indigo-750 text-white text-sm font-bold shadow-lg shadow-indigo-600/10 transition-colors"
            >
              Go To Dashboard <Play className="w-4 h-4 fill-current" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
