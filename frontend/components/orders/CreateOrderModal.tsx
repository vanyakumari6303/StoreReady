"use client";

import React, { useState, useEffect } from "react";
import { X, Search, ShoppingCart, User, Plus, Trash2, ArrowRight, ArrowLeft, Check, AlertCircle } from "lucide-react";
import { fetchCustomers } from "@/lib/api/customers";
import { fetchProducts } from "@/lib/api/inventory";
import { clearCart, addItemToCart, checkoutCart } from "@/lib/api/orders";
import { Customer, Product } from "@/types/api";

interface CreateOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

interface SelectedItem {
  product: Product;
  quantity: number;
}

export default function CreateOrderModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateOrderModalProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data lists
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  // Selection states
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);

  // Search input queries
  const [customerSearch, setCustomerSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [activeCustomerDropdown, setActiveCustomerDropdown] = useState(false);
  const [activeProductDropdown, setActiveProductDropdown] = useState(false);

  // Step 2 temporary selection
  const [tempProduct, setTempProduct] = useState<Product | null>(null);
  const [tempQuantity, setTempQuantity] = useState(1);
  const [stockWarning, setStockWarning] = useState<string | null>(null);

  // Summary inputs
  const [tax, setTax] = useState("0");
  const [discount, setDiscount] = useState("0");
  const [paymentProvider, setPaymentProvider] = useState("COD");

  // Load lists on open
  useEffect(() => {
    if (isOpen) {
      const loadWizardData = async () => {
        try {
          const custData = await fetchCustomers();
          const prodData = await fetchProducts();
          setCustomers(custData);
          setProducts(prodData.filter(p => p.is_active));
        } catch (err) {
          console.error("Failed to load autocomplete datasets", err);
        }
      };
      loadWizardData();
      // Reset wizard status
      setStep(1);
      setSelectedCustomer(null);
      setSelectedItems([]);
      setTax("0");
      setDiscount("0");
      setPaymentProvider("COD");
      setError(null);
      setTempProduct(null);
      setStockWarning(null);
    }
  }, [isOpen]);

  // Handle stock warnings on temp product quantity change
  useEffect(() => {
    if (tempProduct) {
      if (tempQuantity > tempProduct.stock_quantity) {
        setStockWarning(`Only ${tempProduct.stock_quantity} units available in stock.`);
      } else {
        setStockWarning(null);
      }
    } else {
      setStockWarning(null);
    }
  }, [tempProduct, tempQuantity]);

  if (!isOpen) return null;

  // Autocomplete filtering
  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
    (c.email || "").toLowerCase().includes(customerSearch.toLowerCase())
  );

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    (p.category || "").toLowerCase().includes(productSearch.toLowerCase())
  );

  const handleAddTempProduct = () => {
    if (!tempProduct) return;
    if (tempQuantity > tempProduct.stock_quantity) {
      setError("Cannot add item: selected quantity exceeds stock.");
      return;
    }

    const existingIdx = selectedItems.findIndex(item => item.product.id === tempProduct.id);
    if (existingIdx > -1) {
      const newQty = selectedItems[existingIdx].quantity + tempQuantity;
      if (newQty > tempProduct.stock_quantity) {
        setError(`Cannot update: total quantity (${newQty}) exceeds stock.`);
        return;
      }
      const updated = [...selectedItems];
      updated[existingIdx].quantity = newQty;
      setSelectedItems(updated);
    } else {
      setSelectedItems([...selectedItems, { product: tempProduct, quantity: tempQuantity }]);
    }

    // Reset temporary inputs
    setTempProduct(null);
    setProductSearch("");
    setTempQuantity(1);
    setError(null);
  };

  const handleRemoveItem = (productId: string) => {
    setSelectedItems(selectedItems.filter(item => item.product.id !== productId));
  };

  // Math summary
  const subtotal = selectedItems.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const taxAmount = parseFloat(tax) || 0;
  const discountAmount = parseFloat(discount) || 0;
  const grandTotal = Math.max(0, subtotal + taxAmount - discountAmount);

  const handleCheckoutSubmit = async () => {
    if (!selectedCustomer) {
      setError("Please select a customer.");
      return;
    }
    if (selectedItems.length === 0) {
      setError("Please add at least one product.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // 1. Clear cart
      await clearCart();

      // 2. Add each item
      for (const item of selectedItems) {
        await addItemToCart({
          product_id: item.product.id,
          quantity: item.quantity,
        });
      }

      // 3. Checkout
      await checkoutCart({
        customer_id: selectedCustomer.id,
        tax_amount: taxAmount,
        discount_amount: discountAmount,
        payment_provider: paymentProvider.toLowerCase(),
      });

      onSuccess("Order placed successfully!");
      onClose();
    } catch (err) {
      console.error(err);
      const e = err as { response?: { data?: { detail?: string } }; message?: string };
      setError(
        e.response?.data?.detail ||
        e.message ||
        "Failed to place order. Please review stock limits and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm transition-all duration-300">
      <div className="relative w-full max-w-2xl p-6 md:p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-150 dark:border-zinc-850">
          <div>
            <h3 className="text-xl font-bold text-zinc-900 dark:text-white">
              Create New Order
            </h3>
            <p className="text-xs text-zinc-400 dark:text-zinc-500 font-medium">
              Step {step} of 3: {step === 1 ? "Select Customer" : step === 2 ? "Select Products" : "Review & Checkout"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-650 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Tracker Bar */}
        <div className="grid grid-cols-3 gap-2 my-4">
          <div className={`h-1.5 rounded-full transition-all ${step >= 1 ? "bg-indigo-600" : "bg-zinc-100 dark:bg-zinc-800"}`} />
          <div className={`h-1.5 rounded-full transition-all ${step >= 2 ? "bg-indigo-600" : "bg-zinc-100 dark:bg-zinc-800"}`} />
          <div className={`h-1.5 rounded-full transition-all ${step >= 3 ? "bg-indigo-600" : "bg-zinc-100 dark:bg-zinc-800"}`} />
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 flex items-start gap-2.5 text-rose-600 dark:text-rose-400 text-sm font-medium mb-4">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Wizard Steps Content */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 py-1">
          
          {/* STEP 1: Select Customer */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-1.5 relative">
                <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                  Search Customer Account
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => {
                      setCustomerSearch(e.target.value);
                      setActiveCustomerDropdown(true);
                    }}
                    onFocus={() => setActiveCustomerDropdown(true)}
                    placeholder="Search by customer name or email..."
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20 text-sm font-medium"
                  />
                </div>

                {/* Autocomplete Dropdown */}
                {activeCustomerDropdown && customerSearch && (
                  <div className="absolute left-0 right-0 z-10 mt-1 max-h-52 overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl divide-y divide-zinc-100 dark:divide-zinc-800 animate-in fade-in slide-in-from-top-1 duration-150">
                    {filteredCustomers.length > 0 ? (
                      filteredCustomers.map(c => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setSelectedCustomer(c);
                            setCustomerSearch(c.name);
                            setActiveCustomerDropdown(false);
                          }}
                          className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-left text-sm"
                        >
                          <div>
                            <span className="font-bold text-zinc-900 dark:text-white block">{c.name}</span>
                            <span className="text-xs text-zinc-400 font-medium block truncate max-w-[280px]">{c.email || "No email"}</span>
                          </div>
                          <span className="text-xxs font-mono text-zinc-400">Select</span>
                        </button>
                      ))
                    ) : (
                      <div className="p-3 text-center text-xs text-zinc-400 font-medium">No matches found.</div>
                    )}
                  </div>
                )}
              </div>

              {selectedCustomer && (
                <div className="p-4 rounded-2xl bg-indigo-50/30 dark:bg-indigo-950/10 border border-indigo-100/50 dark:border-indigo-900/20 flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-indigo-900 dark:text-indigo-300">Selected Customer</h4>
                    <p className="text-sm text-zinc-800 dark:text-zinc-200 font-semibold mt-1">{selectedCustomer.name}</p>
                    <p className="text-xs text-zinc-450 dark:text-zinc-500 font-medium mt-0.5">{selectedCustomer.email || "No email provided"}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Select Products */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end relative">
                <div className="md:col-span-2 space-y-1.5 relative">
                  <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Add Product Item
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => {
                        setProductSearch(e.target.value);
                        setActiveProductDropdown(true);
                      }}
                      onFocus={() => setActiveProductDropdown(true)}
                      placeholder="Search items by name or category..."
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20 text-sm font-medium"
                    />
                  </div>

                  {/* Autocomplete Dropdown */}
                  {activeProductDropdown && productSearch && (
                    <div className="absolute left-0 right-0 z-10 mt-1 max-h-52 overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl divide-y divide-zinc-100 dark:divide-zinc-800 animate-in fade-in slide-in-from-top-1 duration-150">
                      {filteredProducts.length > 0 ? (
                        filteredProducts.map(p => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setTempProduct(p);
                              setProductSearch(p.name);
                              setTempQuantity(1);
                              setActiveProductDropdown(false);
                            }}
                            className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-left text-sm"
                          >
                            <div>
                              <span className="font-bold text-zinc-900 dark:text-white block">{p.name}</span>
                              <span className="text-xs text-zinc-400 font-medium block">{p.category || "General"} — {p.stock_quantity} available</span>
                            </div>
                            <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">${p.price}</span>
                          </button>
                        ))
                      ) : (
                        <div className="p-3 text-center text-xs text-zinc-400 font-medium">No active products match search.</div>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Quantity
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="1"
                      value={tempQuantity}
                      onChange={(e) => setTempQuantity(parseInt(e.target.value, 10) || 1)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:focus:ring-indigo-500/20 text-sm font-medium text-center"
                    />
                    <button
                      type="button"
                      disabled={!tempProduct}
                      onClick={handleAddTempProduct}
                      className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition-colors disabled:opacity-50 flex items-center justify-center"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Stock Warning Box */}
              {stockWarning && (
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/50 flex items-start gap-2 text-amber-700 dark:text-amber-400 text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{stockWarning}</span>
                </div>
              )}

              {/* Selected Items Table */}
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden bg-zinc-50/50 dark:bg-zinc-950/20">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-zinc-150 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-950/40 text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">
                      <th className="py-2.5 px-4">Item</th>
                      <th className="py-2.5 px-4 text-center">Qty</th>
                      <th className="py-2.5 px-4 text-right">Price</th>
                      <th className="py-2.5 px-4 text-right">Total</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-150 dark:divide-zinc-800 font-medium text-zinc-900 dark:text-zinc-100">
                    {selectedItems.length > 0 ? (
                      selectedItems.map(item => (
                        <tr key={item.product.id}>
                          <td className="py-2.5 px-4">
                            <span className="font-semibold block">{item.product.name}</span>
                            <span className="text-xxs text-zinc-400 block">{item.product.category || "General"}</span>
                          </td>
                          <td className="py-2.5 px-4 text-center">{item.quantity}</td>
                          <td className="py-2.5 px-4 text-right">${item.product.price}</td>
                          <td className="py-2.5 px-4 text-right">${(item.product.price * item.quantity).toFixed(2)}</td>
                          <td className="py-2.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.product.id)}
                              className="text-rose-600 dark:text-rose-400 hover:text-rose-800 p-1 rounded transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-xs text-zinc-450 dark:text-zinc-500">
                          No products added to the order yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 3: Summary & Checkout */}
          {step === 3 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Order configuration fields */}
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Order Settings</h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Customize payment, tax, and discount parameters</p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Payment Option</label>
                  <select
                    value={paymentProvider}
                    onChange={(e) => setPaymentProvider(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-650 text-sm font-semibold text-zinc-805"
                  >
                    <option value="COD">Cash on Delivery (COD)</option>
                    <option value="RAZORPAY">Razorpay Integration</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Tax ($)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={tax}
                      onChange={(e) => setTax(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-650 text-sm font-semibold"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Discount ($)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-650 text-sm font-semibold"
                    />
                  </div>
                </div>
              </div>

              {/* Grand summary panel */}
              <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/30 dark:bg-zinc-950/20 space-y-4">
                <div>
                  <h4 className="text-sm font-bold text-zinc-900 dark:text-white">Summary Details</h4>
                </div>

                <div className="space-y-3.5 text-sm font-medium">
                  {selectedCustomer && (
                    <div className="flex justify-between pb-3 border-b border-zinc-150 dark:border-zinc-850">
                      <span className="text-zinc-500">Customer</span>
                      <span className="text-zinc-900 dark:text-zinc-100 font-bold">{selectedCustomer.name}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-zinc-600">
                    <span>Subtotal ({selectedItems.reduce((acc, it) => acc + it.quantity, 0)} items)</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between text-zinc-600">
                    <span>Tax</span>
                    <span className="text-rose-600 dark:text-rose-400">+${taxAmount.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between text-zinc-600">
                    <span>Discount</span>
                    <span className="text-emerald-600 dark:text-emerald-400">-${discountAmount.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between pt-3 border-t border-zinc-200 dark:border-zinc-800 text-base font-bold text-zinc-900 dark:text-white">
                    <span>Grand Total</span>
                    <span>${grandTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between pt-4 border-t border-zinc-150 dark:border-zinc-850 mt-4">
          <button
            type="button"
            onClick={step === 1 ? onClose : () => setStep(step - 1)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-700 dark:text-zinc-300 text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {step === 1 ? "Cancel" : (
              <>
                <ArrowLeft className="w-4 h-4" /> Back
              </>
            )}
          </button>

          {step < 3 ? (
            <button
              type="button"
              disabled={step === 1 ? !selectedCustomer : selectedItems.length === 0}
              onClick={() => setStep(step + 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-lg shadow-indigo-600/10 transition-colors disabled:opacity-50"
            >
              Next <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCheckoutSubmit}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-lg shadow-indigo-600/10 transition-colors disabled:opacity-50"
            >
              {loading ? "Placing Order..." : (
                <>
                  <Check className="w-4 h-4" /> Place Order
                </>
              )}
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
