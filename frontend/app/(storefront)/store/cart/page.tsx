"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  ShoppingBag, 
  Trash2, 
  Plus, 
  Minus, 
  ArrowRight,
  Gift
} from "lucide-react";
import { 
  fetchCart, 
  updateCartItem, 
  removeFromCart,
  mergeCart 
} from "@/lib/api/storefront";
import { getProductImage } from "@/lib/catalog/product-images";
import LoadingSpinner from "@/components/LoadingSpinner";
import { getStoredCustomerToken } from "@/lib/auth/auth";

export default function CartPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  
  // Cart items state
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [subtotal, setSubtotal] = useState(0);

  // Coupon state
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);

  const loadCartData = async () => {
    setLoading(true);
    const token = getStoredCustomerToken();
    const activeSession = !!token;
    setIsLoggedIn(activeSession);

    if (activeSession) {
      try {
        // Attempt to sync guest localStorage cart items into the DB cart.
        // Wrapped in its own try/catch so a merge failure never blocks the DB cart load.
        const guestItems = JSON.parse(localStorage.getItem("storeready_storefront_cart_v1") || "[]");
        if (guestItems.length > 0) {
          try {
            const payload = guestItems.map((i: any) => ({ product_id: i.productId, quantity: i.quantity }));
            await mergeCart(payload);
          } catch (mergeErr) {
            console.warn("Guest cart merge failed (stale items?), skipping merge:", mergeErr);
          } finally {
            // Always clear localStorage so we don't retry bad items on every load
            localStorage.removeItem("storeready_storefront_cart_v1");
            window.dispatchEvent(new Event("storage"));
          }
        }

        const data = await fetchCart();
        setCartItems(data.items.map((i: any) => ({
          id: i.id,
          productId: i.product_id,
          name: i.product_name,
          price: Number(i.unit_price),
          image_url: i.image_url,
          quantity: i.quantity
        })));
        setSubtotal(Number(data.subtotal));
      } catch (err) {
        console.error("Cart load failed:", err);
      } finally {
        setLoading(false);
      }
    } else {
      // Offline guest cart representation from local storage
      try {
        const guestItems = JSON.parse(localStorage.getItem("storeready_storefront_cart_v1") || "[]");
        setCartItems(guestItems);
        setSubtotal(guestItems.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0));
      } catch (e) {}
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCartData();
  }, []);

  const handleUpdateQty = async (productId: string, itemId: string, change: number) => {
    const item = cartItems.find((i) => i.productId === productId);
    if (!item) return;

    const newQty = item.quantity + change;
    if (newQty < 1) return;

    if (isLoggedIn) {
      setLoading(true);
      try {
        const updated = await updateCartItem(itemId, newQty);
        setCartItems(updated.items.map((i: any) => ({
          id: i.id,
          productId: i.product_id,
          name: i.product_name,
          price: Number(i.unit_price),
          image_url: i.image_url,
          quantity: i.quantity
        })));
        setSubtotal(Number(updated.subtotal));
      } catch (e) {
        alert("Failed to update cart quantity.");
      } finally {
        setLoading(false);
      }
    } else {
      // Update local storage
      const current = [...cartItems];
      const match = current.find((i) => i.productId === productId);
      if (match) {
        match.quantity = newQty;
        localStorage.setItem("storeready_storefront_cart_v1", JSON.stringify(current));
        setCartItems(current);
        setSubtotal(current.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0));
        window.dispatchEvent(new Event("storage"));
      }
    }
  };

  const handleRemoveItem = async (productId: string, itemId: string) => {
    if (isLoggedIn) {
      setLoading(true);
      try {
        const updated = await removeFromCart(itemId);
        setCartItems(updated.items.map((i: any) => ({
          id: i.id,
          productId: i.product_id,
          name: i.product_name,
          price: Number(i.unit_price),
          image_url: i.image_url,
          quantity: i.quantity
        })));
        setSubtotal(Number(updated.subtotal));
      } catch (e) {
        alert("Failed to remove item.");
      } finally {
        setLoading(false);
      }
    } else {
      const current = cartItems.filter((i) => i.productId !== productId);
      localStorage.setItem("storeready_storefront_cart_v1", JSON.stringify(current));
      setCartItems(current);
      setSubtotal(current.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0));
      window.dispatchEvent(new Event("storage"));
    }
  };

  const handleApplyCoupon = () => {
    if (coupon.trim().toUpperCase() === "WELCOME10") {
      setDiscount(subtotal * 0.1);
      alert("Coupon WELCOME10 applied successfully! 10% discount subtracted.");
    } else {
      alert("Invalid coupon code.");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const grandTotal = Math.max(0, subtotal - discount);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-zinc-950">Shopping Cart</h2>
      </div>

      {cartItems.length === 0 ? (
        <div className="p-16 bg-white border border-dashed border-zinc-200 rounded-3xl text-center space-y-4 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-zinc-50 flex items-center justify-center mx-auto text-zinc-400">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h4 className="font-extrabold text-zinc-700">Your Cart is Empty</h4>
          <p className="text-zinc-500 text-sm">Fill your cart with premium products from our catalog!</p>
          <Link href="/store/products" className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-primary text-white font-bold rounded-xl text-sm shadow-md">
            Go to Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* List of items */}
          <div className="lg:col-span-2 space-y-4">
            {cartItems.map((item) => {
              const rawImg = item.image_url;
              const isReliable = rawImg && !rawImg.includes("wikimedia.org") && !rawImg.includes("loremflickr.com");
              const img = isReliable ? rawImg : getProductImage(item.name, null);
              return (
                <div key={item.productId} className="bg-white border border-zinc-200 p-4 rounded-3xl shadow-sm flex items-center gap-4">
                  <div className="relative h-20 w-20 bg-zinc-50 rounded-xl overflow-hidden flex-shrink-0">
                    <img src={img} alt={item.name} className="object-cover h-full w-full" />
                  </div>

                  <div className="flex-grow flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                      <h4 className="font-bold text-zinc-900 leading-tight line-clamp-1">{item.name}</h4>
                      <span className="text-sm font-extrabold text-zinc-900">₹{item.price.toFixed(2)}</span>
                    </div>

                    <div className="flex items-center gap-6 justify-between sm:justify-end">
                      <div className="flex items-center border border-zinc-200 rounded-xl bg-zinc-50 overflow-hidden">
                        <button 
                          onClick={() => handleUpdateQty(item.productId, item.id, -1)}
                          className="px-2.5 py-1 hover:bg-zinc-150 text-zinc-650"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-sm font-bold text-zinc-800">{item.quantity}</span>
                        <button 
                          onClick={() => handleUpdateQty(item.productId, item.id, 1)}
                          className="px-2.5 py-1 hover:bg-zinc-150 text-zinc-650"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button 
                        onClick={() => handleRemoveItem(item.productId, item.id)}
                        className="p-2 text-zinc-400 hover:text-rose-600 rounded-xl transition-colors"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Invoice summary card */}
          <div className="lg:col-span-1 bg-white border border-zinc-200 p-6 rounded-3xl space-y-6 self-start">
            <h3 className="font-bold text-zinc-950">Invoice Receipt</h3>

            {/* Coupons */}
            <div className="space-y-2 pb-4 border-b border-zinc-100">
              <label className="text-xs text-zinc-450 font-black uppercase tracking-wider block">Promo Coupon Code</label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="WELCOME10"
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value)}
                  className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none"
                />
                <button 
                  onClick={handleApplyCoupon}
                  className="px-4 py-2 bg-zinc-900 text-white rounded-xl text-xs font-bold"
                >
                  Apply
                </button>
              </div>
              <p className="text-[10px] text-zinc-400 font-medium">Use code <span className="font-bold">WELCOME10</span> to save 10% on checkout.</p>
            </div>

            {/* Totals */}
            <div className="space-y-3 pt-2 text-sm font-semibold">
              <div className="flex justify-between text-zinc-550">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Coupon Discount</span>
                  <span>- ₹{discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-550">
                <span>Shipping fee</span>
                <span className="text-emerald-600 font-extrabold">FREE</span>
              </div>
              <div className="flex justify-between text-zinc-550">
                <span>Estimated taxes</span>
                <span>₹0.00</span>
              </div>
              <div className="flex justify-between text-base font-black text-zinc-950 border-t border-zinc-100 pt-3">
                <span>Grand Total</span>
                <span>₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            <button 
              onClick={() => router.push("/store/checkout")}
              className="w-full inline-flex items-center justify-center gap-1.5 px-6 py-3.5 bg-primary text-white font-extrabold rounded-xl text-sm shadow-md hover:opacity-95 transition-all"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      )}
    </div>
  );
}
