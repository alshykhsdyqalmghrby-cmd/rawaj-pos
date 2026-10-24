/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface StorePresetLogo {
  id: string;
  nameAr: string;
  nameEn: string;
  icon: string;
  category: string;
  color: string;
  badge: string;
  logoUrl?: string;
}

export function createPresetSvgLogo(icon: string, bg: string, text: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <rect width="128" height="128" rx="28" fill="${bg}" />
    <text x="64" y="68" font-size="52" text-anchor="middle" dominant-baseline="middle">${icon}</text>
    <text x="64" y="108" font-size="14" font-weight="bold" fill="#ffffff" text-anchor="middle" font-family="sans-serif">${text}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const PRESET_STORE_LOGOS: StorePresetLogo[] = [
  { id: "supermarket", nameAr: "سوبرماركت وتموينات", nameEn: "Supermarket & Grocery", icon: "🛒", category: "تموينات", color: "#10b981", badge: "GROCERY", logoUrl: createPresetSvgLogo("🛒", "#059669", "GROCERY") },
  { id: "restaurant", nameAr: "مطعم ومأكولات", nameEn: "Restaurant & Food", icon: "🍽️", category: "مطاعم", color: "#f59e0b", badge: "FOOD", logoUrl: createPresetSvgLogo("🍽️", "#d97706", "RESTAURANT") },
  { id: "cafe", nameAr: "مقهى وكوفي شوب", nameEn: "Cafe & Coffee Shop", icon: "☕", category: "كافيهات", color: "#8b5cf6", badge: "CAFE", logoUrl: createPresetSvgLogo("☕", "#7c3aed", "COFFEE") },
  { id: "pharmacy", nameAr: "صيدلية ورعاية صحية", nameEn: "Pharmacy & Healthcare", icon: "💊", category: "صيدليات", color: "#06b6d4", badge: "PHARMACY", logoUrl: createPresetSvgLogo("💊", "#0891b2", "PHARMACY") },
  { id: "fashion", nameAr: "أزياء وملابس", nameEn: "Fashion & Apparel", icon: "👗", category: "أزياء", color: "#ec4899", badge: "FASHION", logoUrl: createPresetSvgLogo("👗", "#db2777", "FASHION") },
  { id: "electronics", nameAr: "إلكترونيات وهواتف", nameEn: "Electronics & Phones", icon: "📱", category: "إلكترونيات", color: "#3b82f6", badge: "TECH", logoUrl: createPresetSvgLogo("📱", "#2563eb", "DIGITAL") },
  { id: "perfumes", nameAr: "عطور ومستحضرات تجميل", nameEn: "Perfumes & Cosmetics", icon: "✨", category: "تجميل", color: "#d946ef", badge: "BEAUTY", logoUrl: createPresetSvgLogo("✨", "#c026d3", "PERFUMES") },
  { id: "bakery", nameAr: "مخبز وحلويات", nameEn: "Bakery & Sweets", icon: "🥐", category: "حلويات", color: "#f97316", badge: "BAKERY", logoUrl: createPresetSvgLogo("🥐", "#ea580c", "BAKERY") },
  { id: "produce", nameAr: "خضار وفواكه طازجة", nameEn: "Fresh Fruits & Veggies", icon: "🥦", category: "خضار", color: "#84cc16", badge: "FRESH", logoUrl: createPresetSvgLogo("🥦", "#65a30d", "FRESH") },
  { id: "butcher", nameAr: "ملحمة ولحوم طازجة", nameEn: "Butcher & Meats", icon: "🥩", category: "لحوم", color: "#ef4444", badge: "MEAT", logoUrl: createPresetSvgLogo("🥩", "#dc2626", "MEAT") },
  { id: "roastery", nameAr: "محامص وبن ومكسرات", nameEn: "Roastery & Nuts", icon: "🥜", category: "محامص", color: "#a855f7", badge: "ROAST", logoUrl: createPresetSvgLogo("🥜", "#9333ea", "ROASTERY") },
  { id: "jewelry", nameAr: "مجوهرات وذهب", nameEn: "Jewelry & Gold", icon: "💎", category: "مجوهرات", color: "#eab308", badge: "GOLD", logoUrl: createPresetSvgLogo("💎", "#ca8a04", "JEWELRY") },
  { id: "bookstore", nameAr: "مكتبة وقرطاسية", nameEn: "Bookstore & Stationery", icon: "📚", category: "مكتبات", color: "#6366f1", badge: "BOOKS", logoUrl: createPresetSvgLogo("📚", "#4f46e5", "BOOKS") },
  { id: "general", nameAr: "متجر عام وتجاري", nameEn: "General Retail Store", icon: "🏪", category: "عام", color: "#0da19c", badge: "STORE", logoUrl: createPresetSvgLogo("🏪", "#0d9488", "STORE") }
];

export const STORE_LOGO_PRESETS = PRESET_STORE_LOGOS;

export function getStoreLogoPresetById(id: string): StorePresetLogo | undefined {
  return PRESET_STORE_LOGOS.find(p => p.id === id);
}
