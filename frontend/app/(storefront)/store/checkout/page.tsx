"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  MapPin,
  CreditCard,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  CheckCircle,
  XCircle,
  Phone,
  User,
  Building,
} from "lucide-react";
import { checkoutCart, checkoutCartGuest, storefrontApi, getStorefrontAddresses } from "@/lib/api/client";
import { StorefrontAddressOut } from "@/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import { useToast } from "@/components/ui/Toast";
import { getStoredCustomerToken } from "@/lib/auth/auth";

// Simple UUID generator
const uuid = () => Math.random().toString(36).substring(2, 15);

declare global {
  interface Window {
    Razorpay: any;
  }
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast: showToast } = useToast();
  const toast = {
    error: (msg: string) => showToast(msg, "error"),
    success: (msg: string) => showToast(msg, "success"),
  };
  
  const [loading, setLoading] = useState(true);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [addresses, setAddresses] = useState<StorefrontAddressOut[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  
  // Cart state
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  
  // Address Form state
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  
  // Payment state
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState("");
  const [createdOrderNumber, setCreatedOrderNumber] = useState("");
  const [createdRazorpayOrderId, setCreatedRazorpayOrderId] = useState("");
  const [razorpayKeyId, setRazorpayKeyId] = useState("");

  // Check for Razorpay script load
  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.Razorpay) {
        setRazorpayLoaded(true);
      } else {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => setRazorpayLoaded(true);
        script.onerror = () => {
          console.error("Failed to load Razorpay SDK");
          toast.error("Payment gateway failed to load. Please refresh the page.");
        };
        document.body.appendChild(script);
      }
    }
  }, []);

  const loadCheckoutData = useCallback(async () => {
    setLoading(true);
    try {
      const token = getStoredCustomerToken();
      const activeSession = !!token;
      setIsLoggedIn(activeSession);

      if (activeSession) {
        try {
          const [cartData, addrData] = await Promise.all([
            storefrontApi.get("/storefront/cart"),
            getStorefrontAddresses(),
          ]);

          const items = cartData.data.items.map((i: any) => ({
            productId: i.product_id,
            name: i.product_name,
            price: Number(i.unit_price),
            quantity: i.quantity
          }));

          if (items.length === 0) {
            // Nothing to checkout — bounce user back to cart page
            toast.error("Your cart is empty. Add products before checking out.");
            router.replace("/store/cart");
            return;
          }

          setCartItems(items);
          setSubtotal(Number(cartData.data.subtotal));
          setAddresses(addrData);

          const defaultAddr = addrData.find((a: any) => a.is_default) || addrData[0];
          if (defaultAddr) {
            setSelectedAddressId(defaultAddr.id);
            setFullName(defaultAddr.full_name);
            setPhone(defaultAddr.phone);
            setLine1(defaultAddr.line1);
            setLine2(defaultAddr.line2 || "");
            setCity(defaultAddr.city);
            setState(defaultAddr.state);
            setPostalCode(defaultAddr.postal_code);
          }
        } catch (err) {
          console.error("Logged-in checkout data fetch failed:", err);
          toast.error("Failed to load checkout data");
        }
      } else {
        // Guest local storage cart
        try {
          const guestItems = JSON.parse(localStorage.getItem("storeready_storefront_cart_v1") || "[]");
          if (guestItems.length === 0) {
            toast.error("Your cart is empty. Add products before checking out.");
            router.replace("/store/cart");
            return;
          }
          setCartItems(guestItems);
          setSubtotal(guestItems.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0));
        } catch (e) {}
      }
    } catch (err) {
      console.error("Checkout data fetch failed:", err);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadCheckoutData();
  }, [loadCheckoutData]);

  const handleAddressSelect = (addrId: string) => {
    setSelectedAddressId(addrId);
    const addr = addresses.find(a => a.id === addrId);
    if (addr) {
      setFullName(addr.full_name);
      setPhone(addr.phone);
      setLine1(addr.line1);
      setLine2(addr.line2 || "");
      setCity(addr.city);
      setState(addr.state);
      setPostalCode(addr.postal_code);
    }
  };

  const handlePlaceOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (cartItems.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }
    
    if (!razorpayLoaded) {
      toast.error("Payment gateway is still loading. Please wait a moment and try again.");
      return;
    }

    setLoading(true);

    const payload: any = {
      full_name: fullName,
      phone,
      line1,
      line2: line2 || null,
      city,
      state,
      country: "India",
      postal_code: postalCode,
      payment_provider: "razorpay"
    };

    // If guest, we must pass the cart items directly in payload
    if (!isLoggedIn) {
      payload.items = cartItems.map(i => ({ product_id: i.productId, quantity: i.quantity }));
    }

    try {
      let response;
      if (isLoggedIn) {
        response = await checkoutCart(payload);
      } else {
        response = await checkoutCartGuest(payload);
      }
      
      const checkoutData = response?.data || response;
      
      setCreatedOrderId(checkoutData.order_id);
      setCreatedOrderNumber(checkoutData.order_number);
      setCreatedRazorpayOrderId(checkoutData.razorpay_order_id);
      setRazorpayKeyId(checkoutData.razorpay_key_id);

      // Open Razorpay checkout
      openRazorpayCheckout(checkoutData);
    } catch (err: any) {
      console.error("Checkout failed:", err);
      toast.error(err.response?.data?.detail || "Checkout failed. Stock might be insufficient.");
    } finally {
      setLoading(false);
    }
  };

  const openRazorpayCheckout = (checkoutData: any) => {
    if (checkoutData.razorpay_order_id && checkoutData.razorpay_order_id.startsWith("order_mock_")) {
      console.log("Mock Razorpay order detected. Simulating payment success...");
      handlePaymentSuccess({
        razorpay_order_id: checkoutData.razorpay_order_id,
        razorpay_payment_id: "pay_mock_" + uuid(),
        razorpay_signature: "sig_mock_" + uuid()
      }, checkoutData);
      return;
    }

    const options = {
      key: checkoutData.razorpay_key_id,
      amount: Math.round(checkoutData.amount * 100), // Convert to paise
      currency: checkoutData.currency || "INR",
      name: "StoreReady",
      description: `Order ${checkoutData.order_number}`,
      order_id: checkoutData.razorpay_order_id,
      handler: (response: any) => {
        handlePaymentSuccess(response, checkoutData);
      },
      modal: {
        ondismiss: () => {
          handlePaymentDismissed(checkoutData);
        },
      },
      theme: {
        color: "#6366f1",
      },
      retry: {
        enabled: true,
        max_count: 3,
      },
      timeout: 300, // 5 minutes
    };

    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  const handlePaymentSuccess = async (response: any, checkoutData: any) => {
    setProcessingPayment(true);
    
    try {
      await storefrontApi.post("/storefront/checkout/verify", {
        razorpay_order_id: response.razorpay_order_id || checkoutData.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      });

      // Clear guest cart if guest checked out
      if (!isLoggedIn) {
        localStorage.removeItem("storeready_storefront_cart_v1");
        window.dispatchEvent(new Event("storage"));
      }

      toast.success("Payment successful!");
      router.push(`/store/checkout/success?order_number=${checkoutData.order_number}`);
    } catch (e) {
      console.error("Payment verification failed:", e);
      toast.error("Payment verification failed on server.");
      router.push(`/store/checkout/failure?order_number=${checkoutData.order_number}`);
    } finally {
      setProcessingPayment(false);
    }
  };

  const handlePaymentDismissed = (checkoutData?: any) => {
    toast.error("Payment was cancelled or timed out.");
    const orderNum = checkoutData?.order_number || createdOrderNumber;
    router.push(`/store/checkout/failure?order_number=${orderNum}`);
  };

  // Check for success/failure from URL params (for page refreshes)
  useEffect(() => {
    const success = searchParams.get("success");
    const failure = searchParams.get("failure");
    const orderNumber = searchParams.get("order_number");
    
    if (success && orderNumber) {
      toast.success("Payment successful!");
    } else if (failure && orderNumber) {
      toast.error("Payment failed or was cancelled.");
    }
  }, [searchParams, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-black text-zinc-950">Storefront Checkout</h2>
      </div>

      <form onSubmit={handlePlaceOrderSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Left Side: Address form */}
        <div className="md:col-span-2 space-y-6">
          
          {/* Saved addresses selector for logged-in customer */}
          {isLoggedIn && addresses.length > 0 && (
            <div className="bg-white border border-zinc-200 p-6 rounded-3xl space-y-4">
              <h3 className="font-bold text-zinc-950 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" /> Choose Saved Address
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((addr) => (
                  <button
                    type="button"
                    key={addr.id}
                    onClick={() => handleAddressSelect(addr.id)}
                    className={`p-4 border rounded-2xl text-left transition-all flex flex-col justify-between h-28 ${selectedAddressId === addr.id ? "border-primary bg-[#EBFBF6]" : "border-zinc-200 bg-white hover:border-zinc-300"}`}
                  >
                    <div>
                      <span className="font-extrabold text-sm block text-zinc-900 line-clamp-1">{addr.full_name}</span>
                      <span className="text-xs text-zinc-500 block line-clamp-2 mt-1">{addr.line1}, {addr.city}</span>
                    </div>
                    {addr.is_default && (
                      <span className="bg-primary/10 text-primary text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded">
                        Default
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white border border-zinc-200 p-6 rounded-3xl space-y-4">
            <h3 className="font-bold text-zinc-950 flex items-center gap-2">
              <Building className="w-4 h-4 text-primary" /> Shipping Delivery Address
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-zinc-450 font-black uppercase tracking-wider block">Recipient Full Name</label>
                <div className="relative">
                  <input 
                    type="text" 
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Recipient Name"
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-zinc-450 font-black uppercase tracking-wider block">Recipient Phone</label>
                <div className="relative">
                  <input 
                    type="text" 
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone number"
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs text-zinc-450 font-black uppercase tracking-wider block">Address Line 1</label>
                <input 
                  type="text" 
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="Street address, P.O. box, company name"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs text-zinc-450 font-black uppercase tracking-wider block">Address Line 2 (Optional)</label>
                <input 
                  type="text" 
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Apartment, suite, unit, building, floor, etc."
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-zinc-450 font-black uppercase tracking-wider block">City</label>
                <input 
                  type="text" 
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-zinc-450 font-black uppercase tracking-wider block">State / Region</label>
                <input 
                  type="text" 
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="State"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-zinc-450 font-black uppercase tracking-wider block">Postal Pin Code</label>
                <input 
                  type="text" 
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="Pin Code"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Invoice Summary & Payment option */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-white border border-zinc-200 p-6 rounded-3xl space-y-4">
            <h3 className="font-bold text-zinc-950">Checkout Summary</h3>
            
            <div className="max-h-40 overflow-y-auto space-y-2 pr-1">
              {cartItems.map((item) => (
                <div key={item.productId} className="flex justify-between text-xs text-zinc-650">
                  <span className="line-clamp-1">{item.name} x{item.quantity}</span>
                  <span className="font-bold flex-shrink-0">₹{(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-zinc-100 pt-3 flex justify-between text-base font-black text-zinc-950">
              <span>Total Price</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            
            <div className="flex items-center gap-2 text-xs text-emerald-600 bg-emerald-50 p-2.5 rounded-xl font-bold">
              <ShieldCheck className="w-4 h-4 flex-shrink-0" /> Razorpay Integration Ready
            </div>

            <button
              type="submit"
              disabled={loading || processingPayment || !razorpayLoaded || cartItems.length === 0}
              className="w-full inline-flex items-center justify-center gap-1.5 px-6 py-3.5 bg-primary text-white font-extrabold rounded-xl text-sm shadow-md hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {processingPayment ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing...
                </>
              ) : loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating Order...
                </>
              ) : !razorpayLoaded ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading Gateway...
                </>
              ) : (
                "Pay via Razorpay"
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-[400px]"><LoadingSpinner size="lg" /></div>}>
      <CheckoutContent />
    </Suspense>
  );
}