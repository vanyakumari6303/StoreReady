"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { 
  Heart, 
  ShoppingBag, 
  ChevronLeft, 
  Star, 
  MessageSquare,
  PackageCheck
} from "lucide-react";
import { 
  fetchStorefrontProductDetails, 
  fetchProductReviews, 
  submitProductReview,
  addToWishlist 
} from "@/lib/api/storefront";
import { getStoredCustomerToken } from "@/lib/auth/auth";
import { getProductImage } from "@/lib/catalog/product-images";
import { StorefrontProductOut, StorefrontReviewOut } from "@/types/api";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function ProductDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;

  const [product, setProduct] = useState<StorefrontProductOut | null>(null);
  const [reviews, setReviews] = useState<StorefrontReviewOut[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Review form state
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Cart quantity
  const [quantity, setQuantity] = useState(1);

  const loadDetails = async () => {
    if (!slug) return;
    setLoading(true);
    try {
      const prod = await fetchStorefrontProductDetails(slug);
      setProduct(prod);

      const revList = await fetchProductReviews(prod.id);
      setReviews(revList);
    } catch (err) {
      console.error("Failed to load product details:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [slug]);

  const handleAddWishlist = async () => {
    if (!product) return;
    const isLoggedIn = !!getStoredCustomerToken();
    if (!isLoggedIn) {
      try {
        const current = JSON.parse(localStorage.getItem("storeready_storefront_wishlist_v1") || "[]");
        if (!current.includes(product.id)) {
          current.push(product.id);
          localStorage.setItem("storeready_storefront_wishlist_v1", JSON.stringify(current));
          window.dispatchEvent(new Event("storage"));
        }
        alert("Product added to your guest wishlist!");
      } catch (e) {}
    } else {
      try {
        await addToWishlist(product.id);
        alert("Product added to your wishlist!");
      } catch (e) {
        alert("Failed to add to wishlist.");
      }
    }
  };

  const handleAddCart = () => {
    if (!product) return;
    try {
      const current = JSON.parse(localStorage.getItem("storeready_storefront_cart_v1") || "[]");
      const existing = current.find((i: any) => i.productId === product.id);
      if (existing) {
        existing.quantity += quantity;
      } else {
        current.push({
          productId: product.id,
          name: product.name,
          price: Number(product.price),
          image_url: product.image_url,
          quantity: quantity
        });
      }
      localStorage.setItem("storeready_storefront_cart_v1", JSON.stringify(current));
      window.dispatchEvent(new Event("storage"));
      alert("Product added to cart!");
    } catch (e) {}
  };

  const handleBuyNow = () => {
    handleAddCart();
    router.push("/store/cart");
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    const token = getStoredCustomerToken();
    if (!token) {
      alert("Please login to submit a review.");
      router.push("/customer-login");
      return;
    }

    setIsSubmittingReview(true);
    try {
      await submitProductReview(product.id, { rating, review_text: reviewText });
      alert("Review submitted successfully!");
      setReviewText("");
      // Reload reviews
      const revList = await fetchProductReviews(product.id);
      setReviews(revList);
    } catch (err) {
      alert("Failed to submit review. Ensure you've purchased this product.");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="p-16 border border-dashed border-zinc-200 rounded-3xl text-center space-y-4 max-w-xl mx-auto">
        <h4 className="font-extrabold text-zinc-700">Product Not Found</h4>
        <p className="text-zinc-500 text-sm">The product you are trying to view does not exist or has been deactivated.</p>
        <Link href="/store/products" className="inline-flex items-center gap-1.5 px-6 py-2 bg-primary text-white rounded-xl text-sm font-semibold">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const rawImg = product.image_url;
  const isReliable = rawImg && !rawImg.includes("wikimedia.org") && !rawImg.includes("loremflickr.com");
  const img = isReliable ? rawImg : getProductImage(product.name, product.category);

  return (
    <div className="space-y-12">
      {/* Back button */}
      <div>
        <Link href="/store/products" className="inline-flex items-center gap-1.5 text-sm font-bold text-zinc-500 hover:text-primary">
          <ChevronLeft className="w-4 h-4" /> Back to Catalog
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Left Side: Product Gallery Image */}
        <div className="relative h-96 sm:h-[480px] w-full bg-zinc-50 border border-zinc-200 rounded-3xl overflow-hidden shadow-sm">
          <Image 
            src={img} 
            alt={product.name} 
            fill 
            className="object-cover"
            sizes="(max-w-768px) 100vw, 50vw"
            priority
          />
        </div>

        {/* Right Side: Product Details */}
        <div className="space-y-6 flex flex-col justify-between">
          <div className="space-y-4">
            <span className="px-3 py-1 bg-zinc-100 text-zinc-650 text-[10px] font-black uppercase tracking-wider rounded-full self-start">
              {product.category || "General"}
            </span>
            <h2 className="text-3xl font-black tracking-tight text-zinc-950">{product.name}</h2>
            
            {/* Rating summary */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5 text-amber-500">
                <Star className="w-4 h-4 fill-amber-500" />
                <span className="text-sm font-extrabold text-zinc-800">{Number(product.average_rating).toFixed(1)}</span>
              </div>
              <span className="text-zinc-300">|</span>
              <span className="text-xs font-semibold text-zinc-500">{reviews.length} Customer Reviews</span>
            </div>

            {/* Price section */}
            <div>
              <span className="text-3xl font-black text-zinc-950">
                ₹{Number(product.price).toFixed(2)}
              </span>
              {product.compare_at_price && (
                <span className="text-sm text-zinc-400 line-through ml-2 font-semibold">
                  ₹{Number(product.compare_at_price).toFixed(2)}
                </span>
              )}
            </div>

            {/* Availability */}
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="text-zinc-500">Stock Availability:</span>
              {product.stock_quantity > 0 ? (
                <span className="text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full text-xs font-extrabold">
                  In Stock ({product.stock_quantity})
                </span>
              ) : (
                <span className="text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full text-xs font-extrabold">
                  Out Of Stock
                </span>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2 pt-4 border-t border-zinc-100">
              <h4 className="text-xs text-zinc-450 font-black uppercase tracking-wider">Product Description</h4>
              <p className="text-zinc-655 text-sm leading-relaxed">{product.description || "No description was specified for this product."}</p>
            </div>
          </div>

          {/* Action Row */}
          <div className="pt-6 border-t border-zinc-100 space-y-4">
            {product.stock_quantity > 0 && (
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-zinc-500">Quantity:</span>
                <div className="flex items-center border border-zinc-200 rounded-xl overflow-hidden bg-white">
                  <button 
                    onClick={() => setQuantity(q => Math.max(1, q - 1))}
                    className="px-3.5 py-2 hover:bg-zinc-50 text-zinc-650 transition-colors"
                  >
                    -
                  </button>
                  <span className="px-4 text-sm font-extrabold text-zinc-800">{quantity}</span>
                  <button 
                    onClick={() => setQuantity(q => Math.min(product.stock_quantity, q + 1))}
                    className="px-3.5 py-2 hover:bg-zinc-50 text-zinc-650 transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <div className="flex gap-4 items-center">
              <button 
                onClick={handleAddCart}
                disabled={product.stock_quantity <= 0}
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-zinc-900 text-white font-extrabold rounded-xl text-sm shadow-md hover:bg-zinc-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="w-4 h-4" /> Add to Cart
              </button>
              <button 
                onClick={handleBuyNow}
                disabled={product.stock_quantity <= 0}
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-primary text-white font-extrabold rounded-xl text-sm shadow-md hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Buy Now
              </button>
              <button 
                onClick={handleAddWishlist}
                className="p-3.5 text-zinc-400 hover:text-rose-500 border border-zinc-150 hover:border-rose-100 rounded-xl transition-all"
                title="Add to Wishlist"
              >
                <Heart className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── REVIEWS SECTION ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 pt-12 border-t border-zinc-100">
        
        {/* Write a review */}
        <div className="lg:col-span-1 space-y-6 bg-white border border-zinc-200 p-6 rounded-3xl self-start">
          <h3 className="font-extrabold text-zinc-950 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary" /> Write a Customer Review
          </h3>
          
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs text-zinc-450 font-black uppercase tracking-wider block">Rating score</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((val) => (
                  <button
                    type="button"
                    key={val}
                    onClick={() => setRating(val)}
                    className="p-1"
                  >
                    <Star className={`w-6 h-6 ${rating >= val ? "fill-amber-500 text-amber-500" : "text-zinc-250"}`} />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-zinc-450 font-black uppercase tracking-wider block">Review Comments</label>
              <textarea 
                rows={4}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share your experience with this item..."
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#A7F0DD]/30 focus:border-[#345C32]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingReview}
              className="w-full inline-flex items-center justify-center gap-1.5 px-6 py-2.5 bg-primary text-white font-bold rounded-xl text-xs transition-opacity"
            >
              Submit Review
            </button>
          </form>
        </div>

        {/* List of reviews */}
        <div className="lg:col-span-2 space-y-6">
          <h3 className="font-extrabold text-zinc-950">Shopper Reviews</h3>
          
          {reviews.length === 0 ? (
            <div className="p-8 border border-dashed border-zinc-200 rounded-3xl text-center text-zinc-500 text-sm font-semibold">
              No reviews have been written for this product yet.
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-zinc-150 p-5 rounded-2xl shadow-sm space-y-2">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-zinc-800">{rev.display_name}</span>
                      {rev.verified_purchase && (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider">
                          <PackageCheck className="w-3 h-3" /> Verified Buyer
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-zinc-400 font-semibold">{new Date(rev.created_at).toLocaleDateString()}</span>
                  </div>

                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`w-3.5 h-3.5 ${rev.rating > i ? "fill-amber-500" : "text-zinc-200"}`} />
                    ))}
                  </div>

                  {rev.review_text && (
                    <p className="text-zinc-655 text-sm leading-relaxed">{rev.review_text}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
