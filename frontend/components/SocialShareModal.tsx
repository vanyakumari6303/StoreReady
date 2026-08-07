"use client";

import React, { useRef, useEffect, useState } from "react";
import { X, Download, Share2, MessageSquare, Camera, Copy, Check } from "lucide-react";
import { Product } from "@/types/api";
import { formatCurrency } from "@/lib/utils/currency";
import { getCategoryImage } from "@/lib/store-templates/category-images";
import { getProductImage } from "@/lib/catalog/product-images";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  customImage?: string;
}

export default function SocialShareModal({ isOpen, onClose, product, customImage }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    if (!isOpen || !product) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Draw Sleek Dark Card Background
    ctx.fillStyle = "#18181b"; // zinc-900
    ctx.fillRect(0, 0, 600, 600);

    // Draw Store Accent Top Border
    const gradient = ctx.createLinearGradient(0, 0, 600, 0);
    gradient.addColorStop(0, "#4f46e5"); // Indigo
    gradient.addColorStop(1, "#06b6d4"); // Cyan
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 600, 8);

    // Draw Store Accent Brand Label
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText("StoreReady Live Storefront", 40, 45);

    // Draw Title & Category
    ctx.fillStyle = "#a1a1aa"; // zinc-400
    ctx.font = "bold 12px sans-serif";
    ctx.fillText((product.category || "General").toUpperCase(), 40, 85);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(product.name, 40, 120);

    // Draw Price Tag Badge
    ctx.fillStyle = "#3f3f46"; // zinc-700
    ctx.beginPath();
    ctx.roundRect(40, 145, 140, 40, 8);
    ctx.fill();

    ctx.fillStyle = "#10b981"; // emerald-500
    ctx.font = "black 18px monospace";
    ctx.fillText(formatCurrency(product.price), 55, 171);

    // Draw Footer Accent Message
    ctx.fillStyle = "#a1a1aa";
    ctx.font = "500 12px sans-serif";
    ctx.fillText("Scan to buy or visit us at /store", 40, 550);

    ctx.fillStyle = "#3f3f46";
    ctx.fillRect(40, 510, 520, 1); // Divider line

    // Load Product Image
    const img = new Image();
    img.crossOrigin = "anonymous";
    
    const imageSrc = customImage || product.image_url || getProductImage(product.name, product.category);
    img.src = imageSrc;

    img.onload = () => {
      // Draw centered product image inside card
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(150, 210, 300, 260, 20);
      ctx.clip();
      ctx.drawImage(img, 150, 210, 300, 260);
      ctx.restore();
      
      // Cache data url
      setDataUrl(canvas.toDataURL("image/png"));
    };

    img.onerror = () => {
      // Draw a fallback clean visual if image load fails due to CORS or missing resources
      ctx.fillStyle = "#27272a"; // zinc-800
      ctx.beginPath();
      ctx.roundRect(150, 210, 300, 260, 20);
      ctx.fill();

      ctx.fillStyle = "#71717a";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("StoreReady Product", 300, 340);
      
      setDataUrl(canvas.toDataURL("image/png"));
    };
  }, [isOpen, product, customImage]);

  if (!isOpen || !product) return null;

  const handleCopyLink = () => {
    const text = `Buy ${product.name} at our online storefront for only ${formatCurrency(product.price)}! Check it out!`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(
      `🛍️ *Buy ${product.name}* at our StoreReady storefront!\n💰 Price: ${formatCurrency(product.price)}\nCheck details here!`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" role="dialog">
      <div className="w-full max-w-2xl bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl p-6 relative overflow-hidden flex flex-col md:flex-row gap-6 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Side: Live Canvas Rendering */}
        <div className="flex-1 flex flex-col items-center justify-center">
          <h4 className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest mb-3">Live Card Preview</h4>
          <canvas 
            ref={canvasRef} 
            width={600} 
            height={600}
            className="w-full max-w-[280px] aspect-square rounded-2xl shadow-xl border border-zinc-250 dark:border-zinc-800"
          />
        </div>

        {/* Right Side: Share actions panel */}
        <div className="w-full md:w-[280px] flex flex-col justify-between py-2 space-y-6">
          <div className="space-y-4">
            <h3 className="text-lg font-black text-zinc-900 dark:text-white flex items-center gap-2">
              <Share2 className="w-5 h-5 text-indigo-500 animate-pulse" /> Share Product Card
            </h3>
            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Auto-generate customized marketing graphic cards for your store's items instantly!
            </p>
          </div>

          <div className="space-y-3">
            {/* Download Button */}
            <a
              href={dataUrl}
              download={`${product.name.replace(/\s+/g, "_")}_share_card.png`}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-zinc-950 dark:bg-zinc-850 hover:bg-zinc-900 text-white text-xs font-bold transition-all shadow-md"
            >
              <Download className="w-4 h-4" /> Download Share Card
            </a>

            {/* WhatsApp Share */}
            <button
              onClick={handleWhatsAppShare}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md"
            >
              <MessageSquare className="w-4 h-4 fill-current" /> Share on WhatsApp
            </button>

            {/* Instagram Instructions Copy */}
            <button
              onClick={handleCopyLink}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-850 dark:text-zinc-200 text-xs font-bold transition-all"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-500" /> Copied Info!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" /> Copy Description Link
                </>
              )}
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/20 border border-zinc-150 dark:border-zinc-850 text-[10px] text-zinc-400 font-semibold leading-relaxed">
            <span className="font-bold text-indigo-500 block mb-0.5">Pro Tip:</span>
            Download the image to publish directly on your Instagram/WhatsApp Stories or Status feeds!
          </div>
        </div>

      </div>
    </div>
  );
}
