"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  User, 
  MapPin, 
  Package, 
  Heart,
  Plus,
  Trash2,
  Phone,
  Mail,
  Home,
  CheckCircle,
  Truck,
  PackageCheck
} from "lucide-react";
import { 
  fetchCustomerProfile, 
  updateCustomerProfile,
  fetchAddresses, 
  createAddress, 
  deleteAddress,
  fetchWishlist,
  removeFromWishlist
} from "@/lib/api/storefront";
import { fetchCustomerOrders, fetchCustomerOrderDetails } from "@/lib/api/customer-portal";
import { sendPhoneOtp, verifyPhoneOtp } from "@/lib/auth/sms-auth-service";
import { StorefrontAddressOut, StorefrontProductOut, SalesOrder } from "@/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import { formatCurrency } from "@/lib/utils/currency";
import { getProductImage } from "@/lib/catalog/product-images";
import { getStoredCustomerToken } from "@/lib/auth/auth";

export default function AccountDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"profile" | "orders" | "addresses" | "wishlist">("profile");

  // State caches
  const [profile, setProfile] = useState<any>(null);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [addresses, setAddresses] = useState<StorefrontAddressOut[]>([]);
  const [wishlist, setWishlist] = useState<StorefrontProductOut[]>([]);
  
  // Selected order details for tracking timeline
  const [selectedOrder, setSelectedOrder] = useState<SalesOrder | null>(null);

  // Address creation form
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");

  // Profile inline editing & phone verification
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [verificationSent, setVerificationSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadAccountData = async () => {
    const token = getStoredCustomerToken();
    if (!token) {
      router.push("/customer-login");
      return;
    }

    setLoading(true);
    try {
      const [prof, addrs, wish, ords] = await Promise.all([
        fetchCustomerProfile(),
        fetchAddresses(),
        fetchWishlist(),
        fetchCustomerOrders().catch(() => []) // Graceful fail if no orders
      ]);

      setProfile(prof);
      setAddresses(addrs);
      setWishlist(wish);
      setOrders(ords);

      // Initialize edit fields
      setEditName(prof?.full_name || "");
      setEditPhone(prof?.phone || "");
    } catch (e) {
      console.error("Account page load failed:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleStartEdit = () => {
    setEditName(profile?.full_name || "");
    setEditPhone(profile?.phone || "");
    setErrorMsg(null);
    setSuccessMsg(null);
    setVerificationSent(false);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setVerificationSent(false);
    setOtpCode("");
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSendOtp = async () => {
    if (!editPhone.trim()) {
      setErrorMsg("Please enter a valid phone number.");
      return;
    }
    setSendingOtp(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await sendPhoneOtp(editPhone.trim());
      setVerificationSent(true);
      setSuccessMsg("Verification code sent to your phone number!");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to send verification code. Please check the number.");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode.trim()) {
      setErrorMsg("Please enter the verification code.");
      return;
    }
    setVerifying(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await verifyPhoneOtp(editPhone.trim(), otpCode.trim());
      setVerificationSent(false);
      setOtpCode("");
      setSuccessMsg("Phone number verified successfully!");
      // Automatically refresh profile info from backend to get updated phone
      const freshProf = await fetchCustomerProfile();
      setProfile(freshProf);
      setEditPhone(freshProf?.phone || "");
    } catch (err: any) {
      setErrorMsg(err.message || "Invalid or expired verification code.");
    } finally {
      setVerifying(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      setErrorMsg("Name cannot be empty.");
      return;
    }
    // If phone changed and wasn't verified, warn user
    if (editPhone.trim() !== (profile?.phone || "") && editPhone.trim() !== "") {
      setErrorMsg("You modified your phone number. Please verify it first or clear it.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await updateCustomerProfile({ full_name: editName.trim() });
      setProfile(updated);
      setIsEditing(false);
      setSuccessMsg("Profile details updated successfully!");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to save profile changes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccountData();
  }, []);

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createAddress({
        full_name: fullName,
        phone,
        line1,
        line2: line2 || null,
        city,
        state,
        country: "India",
        postal_code: postalCode,
        is_default: addresses.length === 0
      });
      alert("Address added to your Address Book!");
      setShowAddressForm(false);
      // Reset form
      setFullName("");
      setPhone("");
      setLine1("");
      setLine2("");
      setCity("");
      setState("");
      setPostalCode("");
      
      // Reload addresses list
      const freshAddrs = await fetchAddresses();
      setAddresses(freshAddrs);
    } catch (e) {
      alert("Failed to add address.");
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!confirm("Are you sure you want to delete this address?")) return;
    try {
      await deleteAddress(id);
      setAddresses(addresses.filter(a => a.id !== id));
    } catch (e) {
      alert("Failed to delete address.");
    }
  };

  const handleRemoveWishlist = async (productId: string) => {
    try {
      await removeFromWishlist(productId);
      setWishlist(wishlist.filter(w => w.id !== productId));
      
      // Also update layout wishlist indicator count
      const cached = JSON.parse(localStorage.getItem("storeready_storefront_wishlist_v1") || "[]");
      const updated = cached.filter((id: string) => id !== productId);
      localStorage.setItem("storeready_storefront_wishlist_v1", JSON.stringify(updated));
      window.dispatchEvent(new Event("storage"));
    } catch (e) {
      alert("Failed to remove item.");
    }
  };

  const handleTrackOrder = async (orderId: string) => {
    try {
      const details = await fetchCustomerOrderDetails(orderId);
      setSelectedOrder(details);
    } catch (e) {
      alert("Failed to load order details.");
    }
  };

  const getOrderStatusTimeline = (statusVal: string) => {
    const steps = ["pending_payment", "processing", "packed", "shipped", "delivered"];
    const statusMap: Record<string, string> = {
      "pending_payment": "Placed",
      "processing": "Confirmed",
      "packed": "Packed",
      "shipped": "Shipped",
      "delivered": "Delivered"
    };

    const currentIdx = steps.indexOf(statusVal.toLowerCase());
    return (
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pt-4">
        {steps.map((step, idx) => (
          <div key={step} className="flex items-center gap-3 sm:flex-col sm:align-center flex-1">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${idx <= currentIdx ? "bg-primary text-white" : "bg-zinc-150 text-zinc-400"}`}>
              {idx === 4 ? <PackageCheck className="w-4 h-4" /> : idx === 3 ? <Truck className="w-4 h-4" /> : idx + 1}
            </div>
            <div className="text-left sm:text-center">
              <span className="text-xs font-bold text-zinc-800 block">{statusMap[step]}</span>
              <span className={`text-[10px] font-semibold ${idx <= currentIdx ? "text-primary" : "text-zinc-400"}`}>
                {idx <= currentIdx ? "Completed" : "Pending"}
              </span>
            </div>
          </div>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
      {/* Sidebar Navigation */}
      <div className="md:col-span-1 space-y-6">
        <div className="bg-white border border-zinc-200 p-6 rounded-3xl space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-zinc-100">
            <div className="w-12 h-12 rounded-2xl bg-[#EBFBF6] border border-[#A7F0DD] text-primary flex items-center justify-center">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-extrabold text-zinc-950 leading-tight">{profile?.full_name || "Valued Shopper"}</h4>
              <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Account Active</span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 text-sm font-semibold">
            <button 
              onClick={() => { setActiveTab("profile"); setSelectedOrder(null); }}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-left transition-colors ${activeTab === "profile" ? "bg-primary text-white" : "text-zinc-650 hover:bg-zinc-50"}`}
            >
              <User className="w-4 h-4" /> Profile Details
            </button>
            <button 
              onClick={() => { setActiveTab("orders"); setSelectedOrder(null); }}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-left transition-colors ${activeTab === "orders" ? "bg-primary text-white" : "text-zinc-650 hover:bg-zinc-50"}`}
            >
              <Package className="w-4 h-4" /> My Orders ({orders.length})
            </button>
            <button 
              onClick={() => { setActiveTab("addresses"); setSelectedOrder(null); }}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-left transition-colors ${activeTab === "addresses" ? "bg-primary text-white" : "text-zinc-650 hover:bg-zinc-50"}`}
            >
              <MapPin className="w-4 h-4" /> Address Book ({addresses.length})
            </button>
            <button 
              onClick={() => { setActiveTab("wishlist"); setSelectedOrder(null); }}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-left transition-colors ${activeTab === "wishlist" ? "bg-primary text-white" : "text-zinc-650 hover:bg-zinc-50"}`}
            >
              <Heart className="w-4 h-4" /> My Wishlist ({wishlist.length})
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="md:col-span-3 space-y-6">
        
        {/* ── PROFILE DETAILS TAB ──────────────────────────────────────────── */}
        {activeTab === "profile" && (
          <div className="bg-white border border-zinc-200 p-8 rounded-3xl space-y-6">
            <div className="flex justify-between items-center pb-2 border-b border-zinc-100">
              <h3 className="text-xl font-black text-zinc-950">Profile Details</h3>
              {!isEditing && (
                <button
                  onClick={handleStartEdit}
                  className="px-4 py-2 bg-zinc-900 text-white font-bold rounded-xl text-xs shadow-sm hover:bg-zinc-800 transition-colors"
                >
                  Edit Profile
                </button>
              )}
            </div>

            {errorMsg && (
              <div className="p-4 bg-rose-50 text-rose-700 text-xs font-bold rounded-xl border border-rose-100">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-4 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-100">
                {successMsg}
              </div>
            )}

            {isEditing ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm font-semibold">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Full Name</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary font-bold text-zinc-800"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Email Address</label>
                    <input
                      type="email"
                      disabled
                      value={profile?.email || ""}
                      className="w-full bg-zinc-100 border border-zinc-150 rounded-xl py-3 px-4 text-sm text-zinc-400 cursor-not-allowed font-bold"
                      title="Email address cannot be changed."
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Phone Contact</label>
                    <div className="flex gap-2">
                      <input
                        type="tel"
                        placeholder="e.g. +919876543210"
                        value={editPhone}
                        onChange={(e) => {
                          setEditPhone(e.target.value);
                          setVerificationSent(false);
                        }}
                        className="flex-grow bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary font-bold text-zinc-800"
                      />
                      {editPhone.trim() !== (profile?.phone || "") && editPhone.trim() !== "" && !verificationSent && (
                        <button
                          type="button"
                          disabled={sendingOtp}
                          onClick={handleSendOtp}
                          className="px-4 py-2 bg-primary text-white text-xs font-extrabold rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 flex-shrink-0"
                        >
                          {sendingOtp ? "Sending..." : "Verify Phone"}
                        </button>
                      )}
                    </div>
                  </div>

                  {verificationSent && (
                    <div className="p-4 bg-zinc-50 rounded-2xl border border-zinc-150 sm:col-span-2 space-y-3">
                      <span className="text-xs font-bold text-zinc-700 block">Enter the 6-digit OTP code sent to {editPhone}:</span>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={6}
                          placeholder="000000"
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          className="bg-white border border-zinc-200 rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary text-center font-bold font-mono tracking-widest w-32"
                        />
                        <button
                          type="button"
                          disabled={verifying}
                          onClick={handleVerifyOtp}
                          className="px-4 py-2 bg-primary text-white text-xs font-extrabold rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50"
                        >
                          {verifying ? "Verifying..." : "Confirm Verification"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-zinc-100">
                  <button
                    onClick={handleCancelEdit}
                    className="px-4 py-2 border border-zinc-200 text-zinc-700 rounded-xl text-xs font-semibold hover:bg-zinc-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveProfile}
                    className="px-5 py-2 bg-primary text-white rounded-xl text-xs font-extrabold shadow-sm hover:opacity-95 transition-opacity"
                  >
                    Save Profile
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm font-semibold">
                <div className="flex items-center gap-3 p-4 bg-zinc-50 rounded-2xl">
                  <User className="w-5 h-5 text-zinc-400" />
                  <div>
                    <span className="text-[10px] text-zinc-450 uppercase block">Full Name</span>
                    <span className="text-zinc-800 font-extrabold">{profile?.full_name}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-4 bg-zinc-50 rounded-2xl">
                  <Mail className="w-5 h-5 text-zinc-400" />
                  <div>
                    <span className="text-[10px] text-zinc-450 uppercase block">Email Address</span>
                    <span className="text-zinc-800 font-extrabold">{profile?.email}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-4 bg-zinc-50 rounded-2xl sm:col-span-2">
                  <Phone className="w-5 h-5 text-zinc-400" />
                  <div className="flex-grow flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-zinc-450 uppercase block">Phone Contact</span>
                      <span className="text-zinc-800 font-extrabold">{profile?.phone || "No phone linked"}</span>
                    </div>
                    {profile?.phone ? (
                      <span className="bg-emerald-50 text-emerald-700 text-[9px] font-black uppercase px-2 py-0.5 rounded-full border border-emerald-100">
                        Verified
                      </span>
                    ) : (
                      <span className="bg-zinc-100 text-zinc-500 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                        Not Linked
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── MY ORDERS LIST TAB ───────────────────────────────────────────── */}
        {activeTab === "orders" && !selectedOrder && (
          <div className="bg-white border border-zinc-200 p-8 rounded-3xl space-y-6">
            <h3 className="text-xl font-black text-zinc-950">Purchase Orders</h3>
            {orders.length === 0 ? (
              <div className="text-center p-8 border border-dashed border-zinc-200 rounded-2xl text-zinc-550 font-bold">
                No orders logged yet. Visit the catalog to make a purchase.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-zinc-100 text-zinc-400 font-bold text-xs uppercase tracking-wider">
                      <th className="py-3">Order Code</th>
                      <th className="py-3">Date</th>
                      <th className="py-3">Status</th>
                      <th className="py-3">Total Cost</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-50 font-semibold text-zinc-700">
                    {orders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-zinc-50/40">
                        <td className="py-4 font-mono text-zinc-900 font-bold">{ord.order_number}</td>
                        <td className="py-4 text-xs">{new Date(ord.created_at).toLocaleDateString()}</td>
                        <td className="py-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${ord.status === "delivered" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                            {ord.status}
                          </span>
                        </td>
                        <td className="py-4 font-extrabold">{formatCurrency(ord.total_amount)}</td>
                        <td className="py-4 text-right">
                          <button 
                            onClick={() => handleTrackOrder(ord.id)}
                            className="px-3 py-1.5 bg-zinc-900 text-white rounded-lg text-xs font-bold hover:bg-zinc-800 transition-colors"
                          >
                            Track
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Selected Order Tracking Timeline view */}
        {activeTab === "orders" && selectedOrder && (
          <div className="bg-white border border-zinc-200 p-8 rounded-3xl space-y-6">
            <div className="flex justify-between items-center pb-4 border-b border-zinc-100">
              <div>
                <h3 className="text-xl font-black text-zinc-950">Track Order</h3>
                <span className="font-mono text-xs font-bold text-zinc-500">Receipt Code: {selectedOrder.order_number}</span>
              </div>
              <button 
                onClick={() => setSelectedOrder(null)}
                className="text-xs font-bold text-primary hover:underline"
              >
                Back to List
              </button>
            </div>

            {getOrderStatusTimeline(selectedOrder.status)}

            <div className="pt-6 border-t border-zinc-100 space-y-4 text-sm font-semibold">
              <h4 className="font-bold text-zinc-900">Ordered Items</h4>
              <div className="divide-y divide-zinc-50">
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="py-3 flex justify-between">
                    <span>Product Item ID: {item.product_id} x{item.quantity}</span>
                    <span className="font-bold">{formatCurrency(item.unit_price * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between font-black text-zinc-950 pt-3 border-t border-zinc-50">
                <span>Grand Total Paid</span>
                <span>{formatCurrency(selectedOrder.total_amount)}</span>
              </div>
            </div>
          </div>
        )}

        {/* ── ADDRESS BOOK TAB ────────────────────────────────────────────── */}
        {activeTab === "addresses" && (
          <div className="bg-white border border-zinc-200 p-8 rounded-3xl space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-zinc-950">Address Book</h3>
              <button 
                onClick={() => setShowAddressForm(!showAddressForm)}
                className="inline-flex items-center gap-1 px-4 py-2 bg-primary text-white font-bold rounded-xl text-xs shadow-sm hover:opacity-90"
              >
                <Plus className="w-3.5 h-3.5" /> Add Address
              </button>
            </div>

            {showAddressForm && (
              <form onSubmit={handleAddAddress} className="border border-zinc-200 p-6 rounded-2xl bg-zinc-50/30 space-y-4">
                <h4 className="font-bold text-zinc-900">New Address Entry</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input 
                    type="text" 
                    required 
                    placeholder="Recipient Name" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none"
                  />
                  <input 
                    type="text" 
                    required 
                    placeholder="Contact Phone" 
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none"
                  />
                  <input 
                    type="text" 
                    required 
                    placeholder="Street Address Line 1" 
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-xl py-2 px-3 text-sm sm:col-span-2 focus:outline-none"
                  />
                  <input 
                    type="text" 
                    placeholder="Line 2 (Apartment, etc.)" 
                    value={line2}
                    onChange={(e) => setLine2(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-xl py-2 px-3 text-sm sm:col-span-2 focus:outline-none"
                  />
                  <input 
                    type="text" 
                    required 
                    placeholder="City" 
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none"
                  />
                  <input 
                    type="text" 
                    required 
                    placeholder="State" 
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none"
                  />
                  <input 
                    type="text" 
                    required 
                    placeholder="Pin Code" 
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none"
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <button 
                    type="button" 
                    onClick={() => setShowAddressForm(false)}
                    className="px-4 py-2 border border-zinc-200 text-zinc-700 rounded-xl text-xs font-semibold hover:bg-zinc-50"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-extrabold shadow-sm"
                  >
                    Save Address
                  </button>
                </div>
              </form>
            )}

            {addresses.length === 0 ? (
              <div className="text-center p-8 border border-dashed border-zinc-200 rounded-2xl text-zinc-550 font-bold">
                No addresses saved yet. Click Add Address above to build your address book.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.map((addr) => (
                  <div key={addr.id} className="p-5 border border-zinc-150 rounded-2xl bg-white relative flex flex-col justify-between h-36">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-zinc-900">{addr.full_name}</span>
                        {addr.is_default && (
                          <span className="bg-primary/10 text-primary text-[8px] font-black uppercase px-1.5 py-0.5 rounded">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-550 mt-2 leading-relaxed">
                        {addr.line1}{addr.line2 ? `, ${addr.line2}` : ""}<br />
                        {addr.city}, {addr.state} - {addr.postal_code}
                      </p>
                    </div>
                    
                    <div className="flex justify-between items-center mt-3 pt-3 border-t border-zinc-50">
                      <span className="text-[10px] text-zinc-400 font-semibold">{addr.phone}</span>
                      <button 
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="p-1.5 text-zinc-400 hover:text-rose-600 rounded"
                        title="Delete Address"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── MY WISHLIST TAB ─────────────────────────────────────────────── */}
        {activeTab === "wishlist" && (
          <div className="bg-white border border-zinc-200 p-8 rounded-3xl space-y-6">
            <h3 className="text-xl font-black text-zinc-950">My Wishlist</h3>
            {wishlist.length === 0 ? (
              <div className="text-center p-8 border border-dashed border-zinc-200 rounded-2xl text-zinc-550 font-bold">
                Your wishlist is empty. Explore catalog items to save them.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {wishlist.map((prod) => {
                  const rawImg = prod.image_url;
                  const isReliable = rawImg && !rawImg.includes("wikimedia.org") && !rawImg.includes("loremflickr.com");
                  const img = isReliable ? rawImg : getProductImage(prod.name, prod.category);
                  return (
                    <div key={prod.id} className="p-3 border border-zinc-150 rounded-2xl bg-white flex gap-4 items-center">
                      <div className="relative h-16 w-16 bg-zinc-50 rounded-xl overflow-hidden flex-shrink-0">
                        <img src={img} alt={prod.name} className="object-cover h-full w-full" />
                      </div>
                      <div className="flex-grow flex items-center justify-between gap-2 overflow-hidden">
                        <div className="space-y-0.5 truncate">
                          <Link href={`/products/${prod.name.toLowerCase().replace(/ /g, "-")}-${prod.id}`} className="font-bold text-zinc-900 text-xs block hover:text-primary truncate">
                            {prod.name}
                          </Link>
                          <span className="text-xs font-extrabold text-zinc-800 block">₹{Number(prod.price).toFixed(2)}</span>
                        </div>
                        <button 
                          onClick={() => handleRemoveWishlist(prod.id)}
                          className="p-2 text-zinc-400 hover:text-rose-600 rounded-xl flex-shrink-0"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
