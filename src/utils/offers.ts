/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * offers.ts - Special Offers, Promotional Discounts & Deals Engine
 */

import { Product, SpecialOffer } from "../types";

export interface ProductOfferResult {
  hasOffer: boolean;
  isOfferActive: boolean;
  offerPrice: number;
  originalPrice: number;
  discountAmount: number;
  discountPercent: number;
  activeOffer: SpecialOffer | null;
  badgeText: string;
}

/**
 * Checks if a specific offer is currently active by date and status
 */
export function isOfferCurrentlyValid(offer: SpecialOffer, nowTimestamp = Date.now()): boolean {
  if (!offer.active) return false;
  
  if (offer.startDate) {
    const start = new Date(offer.startDate).getTime();
    if (!isNaN(start) && nowTimestamp < start) return false;
  }
  
  if (offer.endDate) {
    const end = new Date(offer.endDate).getTime();
    if (!isNaN(end) && nowTimestamp > end) return false;
  }
  
  return true;
}

/**
 * Evaluates whether any active offer applies to the product and returns calculated pricing
 */
export function getActiveProductOffer(product: Product, offers: SpecialOffer[] = []): ProductOfferResult {
  const originalPrice = Number(product.price) || 0;
  const noOffer: ProductOfferResult = {
    hasOffer: false,
    isOfferActive: false,
    offerPrice: originalPrice,
    originalPrice,
    discountAmount: 0,
    discountPercent: 0,
    activeOffer: null,
    badgeText: ""
  };

  if (!offers || offers.length === 0 || originalPrice <= 0) {
    return noOffer;
  }

  const now = Date.now();
  const validOffers = offers.filter((o) => isOfferCurrentlyValid(o, now));

  if (validOffers.length === 0) {
    return noOffer;
  }

  let bestResult = noOffer;
  let lowestPrice = originalPrice;

  for (const offer of validOffers) {
    let applies = false;

    if (offer.appliesTo === "all") {
      applies = true;
    } else if (offer.appliesTo === "category" && offer.category) {
      applies = (product.category || "").trim().toLowerCase() === (offer.category || "").trim().toLowerCase();
    } else if (offer.appliesTo === "specific_products" && Array.isArray(offer.productIds)) {
      applies = offer.productIds.includes(product.id);
    }

    if (!applies) continue;

    let computedPrice = originalPrice;

    if (offer.type === "percentage") {
      const pct = Math.max(0, Math.min(100, Number(offer.discountValue) || 0));
      computedPrice = originalPrice * (1 - pct / 100);
    } else if (offer.type === "fixed_price") {
      const fixed = Number(offer.discountValue) || originalPrice;
      computedPrice = Math.min(originalPrice, fixed);
    } else if (offer.type === "discount_amount") {
      const deduction = Number(offer.discountValue) || 0;
      computedPrice = Math.max(0, originalPrice - deduction);
    }

    // Keep precision to 2 decimals
    computedPrice = Math.round(computedPrice * 100) / 100;

    if (computedPrice < lowestPrice) {
      lowestPrice = computedPrice;
      const discountAmount = Math.round((originalPrice - computedPrice) * 100) / 100;
      const discountPercent = originalPrice > 0 ? Math.round((discountAmount / originalPrice) * 100) : 0;
      const badge = offer.badgeText || (offer.type === "percentage" ? `خصم ${offer.discountValue}%` : "عرض خاص 🔥");

      bestResult = {
        hasOffer: true,
        isOfferActive: true,
        offerPrice: computedPrice,
        originalPrice,
        discountAmount,
        discountPercent,
        activeOffer: offer,
        badgeText: badge
      };
    }
  }

  return bestResult;
}
