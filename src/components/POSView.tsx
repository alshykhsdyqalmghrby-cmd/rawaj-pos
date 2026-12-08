/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef, useCallback, useDeferredValue } from "react";
import { 
  ShoppingCart, Grid, List, Trash2, Pause, Play, Printer, CheckCircle, Search, 
  HelpCircle, Camera, CameraOff, Lock, Unlock, Wallet, Coins, X, FileSpreadsheet,
  Coffee, Utensils, Cookie, ShoppingBag, Smartphone, Pill, Shirt, Apple, Wrench, 
  Tag, Plus, Minus, Percent, User, Building2, FileText, CreditCard, Banknote, 
  Send, SlidersHorizontal, AlertTriangle, Boxes, Sparkles, Receipt, Layers, Zap,
  Maximize2, Minimize2, ChevronLeft, ChevronRight, Keyboard, RotateCcw, Scale, Clock, Phone
} from "lucide-react";
import { SmartScaleModal } from "./SmartScaleModal";
import { scaleManager } from "../utils/scaleManager";

// Category icon mapper helper
export const getCategoryIcon = (cat: string, className = "w-3.5 h-3.5") => {
  const c = (cat || "").trim().toLowerCase();
  if (c === "الكل" || c === "all" || c === "tout" || c === "alle" || c === "todos") return <Grid className={className} />;
  if (c.includes("موزون") || c.includes("وزن") || c.includes("ميزان") || c.includes("كيلو") || c.includes("scale") || c.includes("weight")) return <Scale className={className} />;
  if (c.includes("مشروب") || c.includes("قهوة") || c.includes("شاي") || c.includes("كافيه") || c.includes("drink") || c.includes("coffee") || c.includes("tea")) return <Coffee className={className} />;
  if (c.includes("طعام") || c.includes("وجب") || c.includes("مطعم") || c.includes("شاورما") || c.includes("برجر") || c.includes("بيتزا") || c.includes("food") || c.includes("burger") || c.includes("pizza")) return <Utensils className={className} />;
  if (c.includes("حلويات") || c.includes("كيك") || c.includes("مخبوزات") || c.includes("sweets") || c.includes("bakery") || c.includes("cake")) return <Cookie className={className} />;
  if (c.includes("بقالة") || c.includes("أغذية") || c.includes("سوبر") || c.includes("grocery") || c.includes("market")) return <ShoppingBag className={className} />;
  if (c.includes("إلكتروني") || c.includes("جوال") || c.includes("هواتف") || c.includes("شاحن") || c.includes("phone") || c.includes("electro")) return <Smartphone className={className} />;
  if (c.includes("صيدلي") || c.includes("دواء") || c.includes("أدوية") || c.includes("عناية") || c.includes("pharma") || c.includes("med")) return <Pill className={className} />;
  if (c.includes("ملابس") || c.includes("أزياء") || c.includes("خياطة") || c.includes("fashion") || c.includes("clothes")) return <Shirt className={className} />;
  if (c.includes("خضار") || c.includes("فواكه") || c.includes("طازج") || c.includes("fruit") || c.includes("veg")) return <Apple className={className} />;
  if (c.includes("خدمات") || c.includes("صيانة") || c.includes("تصليح") || c.includes("service")) return <Wrench className={className} />;
  return <Tag className={className} />;
};

// Vibrant, harmonious 5-tone category color theme palette
export const getCategoryColorTheme = (cat: string) => {
  const c = (cat || "").trim().toLowerCase();
  if (c === "الكل" || c === "all") {
    return {
      bg: "bg-sky-50",
      text: "text-sky-900",
      border: "border-sky-300",
      activeBg: "bg-gradient-to-r from-sky-600 to-blue-700 text-white border-sky-600 shadow-sky-600/20",
      badgeBg: "bg-sky-100 text-sky-900 border-sky-300",
      iconColor: "text-sky-600"
    };
  }
  if (c.includes("موزون") || c.includes("وزن") || c.includes("ميزان") || c.includes("كيلو") || c.includes("scale") || c.includes("خضار") || c.includes("فواكه")) {
    return {
      bg: "bg-amber-50",
      text: "text-amber-950",
      border: "border-amber-300",
      activeBg: "bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 border-amber-500 shadow-amber-500/20 font-black",
      badgeBg: "bg-amber-100 text-amber-950 border-amber-300",
      iconColor: "text-amber-600"
    };
  }
  if (c.includes("مشروب") || c.includes("عصير") || c.includes("قهوة") || c.includes("شاي") || c.includes("drink")) {
    return {
      bg: "bg-cyan-50",
      text: "text-cyan-900",
      border: "border-cyan-300",
      activeBg: "bg-gradient-to-r from-cyan-600 to-teal-700 text-white border-cyan-600 shadow-cyan-600/20",
      badgeBg: "bg-cyan-100 text-cyan-900 border-cyan-300",
      iconColor: "text-cyan-600"
    };
  }
  if (c.includes("طعام") || c.includes("بقالة") || c.includes("أغذية") || c.includes("سوبر") || c.includes("grocery")) {
    return {
      bg: "bg-emerald-50",
      text: "text-emerald-900",
      border: "border-emerald-300",
      activeBg: "bg-gradient-to-r from-emerald-600 to-teal-700 text-white border-emerald-600 shadow-emerald-600/20",
      badgeBg: "bg-emerald-100 text-emerald-900 border-emerald-300",
      iconColor: "text-emerald-600"
    };
  }
  if (c.includes("حلويات") || c.includes("كيك") || c.includes("شوكولاته") || c.includes("مخبوزات") || c.includes("سناك")) {
    return {
      bg: "bg-rose-50",
      text: "text-rose-900",
      border: "border-rose-300",
      activeBg: "bg-gradient-to-r from-rose-500 to-pink-600 text-white border-rose-500 shadow-rose-500/20",
      badgeBg: "bg-rose-100 text-rose-900 border-rose-300",
      iconColor: "text-rose-600"
    };
  }
  if (c.includes("منظفات") || c.includes("صيدلي") || c.includes("عناية") || c.includes("دواء") || c.includes("إلكتروني")) {
    return {
      bg: "bg-purple-50",
      text: "text-purple-900",
      border: "border-purple-300",
      activeBg: "bg-gradient-to-r from-purple-600 to-indigo-700 text-white border-purple-600 shadow-purple-600/20",
      badgeBg: "bg-purple-100 text-purple-900 border-purple-300",
      iconColor: "text-purple-600"
    };
  }
  // Default dynamic / other categories - rotating vibrant theme
  const themes = [
    { bg: "bg-teal-50", text: "text-teal-900", border: "border-teal-300", activeBg: "bg-gradient-to-r from-teal-600 to-emerald-700 text-white border-teal-600", badgeBg: "bg-teal-100 text-teal-900 border-teal-300", iconColor: "text-teal-600" },
    { bg: "bg-indigo-50", text: "text-indigo-900", border: "border-indigo-300", activeBg: "bg-gradient-to-r from-indigo-600 to-sky-700 text-white border-indigo-600", badgeBg: "bg-indigo-100 text-indigo-900 border-indigo-300", iconColor: "text-indigo-600" },
    { bg: "bg-orange-50", text: "text-orange-950", border: "border-orange-300", activeBg: "bg-gradient-to-r from-orange-500 to-amber-600 text-white border-orange-500", badgeBg: "bg-orange-100 text-orange-950 border-orange-300", iconColor: "text-orange-600" }
  ];
  let sum = 0;
  for (let i = 0; i < c.length; i++) sum += c.charCodeAt(i);
  return themes[sum % themes.length];
};
import { Html5Qrcode } from "html5-qrcode";
import QRCode from "qrcode";
import { Product, TaxClass, InvoiceItem, Shift, CashTransaction, Sale, normalizeBarcode, SpecialOffer, StoreCustomer, Debt } from "../types";
import { ControlSettings, DEFAULT_CONTROLS, customerBalance } from "../utils/controls";
import { TRANSLATIONS, LanguageCode, getTranslatedCategory, getTranslatedCurrency } from "../translations";
import { generateZatcaBase64TLV } from "./ReceiptModal";
import { getActiveProductOffer } from "../utils/offers";

// Comprehensive multilingual translation keywords dictionary mapping default product Arabic names 
// to respective keywords/aliases in Arabic, English, French, German, Spanish, and Hindi.
const PRODUCT_MULTILINGUAL_KEYWORDS: Record<string, string[]> = {
  // Cafe & Restaurant
  "قهوة عربية": ["coffee", "cafe", "kaffee", "कॉफ़ी", "arabe", "arabica", "قهوه", "مشروبات", "drinks", "boissons", "getränke", "पेय"],
  "شاي أخضر": ["tea", "the", "tee", "चाय", "green", "vert", "grün", "हरा", "shai", "شاي"],
  "عصير برتقال": ["juice", "jus", "saft", "जूस", "orange", "apfelsine", "برتقال", "عصير"],
  "ماء معدني": ["water", "eau", "wasser", "पानी", "mineral", "minérale", "agua", "ماء", "مياه"],
  "برغر لحم": ["burger", "beef", "boeuf", "rindfleisch", "बरगर", "hamburguesa", "لحم", "برجر"],
  "بيتزا مارغريتا": ["pizza", "margherita", "पिज्जा", "بيتزا"],
  "شاورما دجاج": ["shawarma", "chawarma", "schawarma", "chicken", "poulet", "hähnchen", "शावरमा", "دجاج", "شاورما"],
  "كيك شوكولاتة": ["cake", "gateau", "kuchen", "केक", "chocolate", "chocolat", "schokolade", "pastel", "كيك", "شوكولاته"],
  "مافن بلوبيري": ["muffin", "blueberry", "myrtille", "blaubeer", "मफिन", "arándonos", "مافن", "بلوبيري"],
  "شيبس بطاطس": ["chips", "potato", "pomme de terre", "kartoffel", "चिप्स", "papas", "شيبس", "بطاطس"],
  "سلطة يونانية": ["salad", "grecque", "griechisch", "सलाद", "greek", "ensalada", "سلطة"],
  "شاي بوبا": ["boba", "bubble", "tea", "tee", "चाय", "بوبا", "شاي"],

  // Grocery
  "أرز بسمتي": ["rice", "riz", "reis", "चावल", "arroz", "basmati", "أرز"],
  "زيت نباتي": ["oil", "huile", "öl", "तेल", "aceite", "vegetable", "vegetal", "زيت"],
  "سكر ناعم": ["sugar", "sucre", "zucker", "चीनी", "azúcar", "fine", "سكر", "ناعم"],
  "حليب طازج": ["milk", "lait", "milch", "दूध", "leche", "fresh", "frais", "حليب", "طازج"],
  "بيض طازج": ["egg", "eggs", "oeuf", "oeufs", "eier", "अंडा", "अंडे", "huevos", "fresh", "frais", "بيض", "طازج"],
  "خبز مفرود": ["bread", "flatbread", "pain", "brot", "रोटी", "pan", "خبز", "مفرود"],
  "طماطم بلدي": ["tomato", "tomatoes", "tomate", "tomaten", "टमाटर", "بلدي", "طماطم"],
  "بطاطس محلي": ["potato", "potatoes", "pomme de terre", "kartoffel", "आलू", "papas", "محلي", "بطاطس"],
  "تفاح أحمر": ["apple", "pomme", "apfel", "सेब", "manzana", "red", "rouge", "roter", "تفاح", "أحمر"],
  "موز فاخر": ["banana", "banane", "केला", "plátano", "موز", "فاخر"],
  "صدر دجاج": ["chicken", "poulet", "hähnchen", "चिकन", "pollo", "breast", "blanc", "brust", "pechuga", "دجاج", "صدر"],
  "مناديل ورقية": ["tissues", "paper", "mouchoir", "taschentuch", "नेपकिन", "pañuelo", "مناديل", "ورقية"],

  // Pharmacy
  "باراسيتامول": ["paracetamol", "doliprane", "panadol", "पैरासिटामोल", "باراسيتامول", "بندول", "مسكن"],
  "فيتامين C": ["vitamin", "vitamine", "विटामिन", "vitamina", "فيتامين", "سي"],
  "كريم مبيض": ["cream", "creme", "क्रीम", "miel", "whitening", "éclaircissante", "aufhellung", "blanqueadora", "كريم", "مبيض"],
  "صابون يدين": ["soap", "savon", "seife", "साबुन", "jabón", "hand", "mains", "يدين", "صابون"],
  "كمامات طبية": ["mask", "masks", "masque", "maske", "मास्क", "mascarilla", "كمامات", "طبية"],
  "قياس ضغط الدم": ["blood", "pressure", "tension", "druck", "ब्लड", "presión", "ضغط", "الدم"],
  "ضمادات طبية": ["bandage", "bandages", "pansement", "bandage", "बैंडेज", "vendajes", "ضمادات", "طبية"],
  "قياس الحرارة": ["thermometer", "thermomètre", "fieberthermometer", "थर्मामीटर", "termómetro", "حرارة", "قياس"],
  "مكمل غذائي بروتين": ["supplement", "protein", "complement", "ergänzung", "पूरक", "suplemento", "مكمل", "بروتين"],
  "شامبو طبيعي": ["shampoo", "shampoing", "शैम्पू", "champú", "natural", "shampooing", "شامبو", "طبيعي"],
  "حفاضات أطفال": ["diaper", "diapers", "couche", "couches", "windel", "डायपर", "pañales", "حفاضات", "أطفال"],
  "حبوب كالسيوم": ["calcium", "pills", "pill", "tabletten", "कैल्शियम", "calcio", "حبوب", "كالسيوم"],

  // Electronics
  "شاحن USB-C سريع": ["charger", "chargeur", "ladegerät", "चार्جر", "cargador", "fast", "rapide", "schnell", "usb-c", "شاحن", "سريع"],
  "سماعات بلوتوث ترو": ["earphones", "headphones", "écouteurs", "kopfhörer", "इयरफोन", "auriculares", "bluetooth", "سماعات", "بلوتوث"],
  "كابل شحن جودة عالية": ["cable", "câble", "kabel", "केबल", "high", "quality", "جودة", "عالية", "كابل"],
  "حامل هاتف السيارة": ["mount", "holder", "support", "halterung", "माउंट", "soporte", "phone", "car", "سيارة", "حامل", "هاتف"],
  "شاشة حماية زجاجية": ["glass", "screen", "protector", "protecteur", "schutzfolie", "प्रोटेक्टर", "protector", "شاشة", "حماية", "زجاج"],
  "بطارية خارجية 10K": ["power", "bank", "powerbank", "बैंकी", "batería", "external", "10k", "بطارية", "خارجية"],
  "ذاكرة فلاش 64 جيجا": ["flash", "memory", "usb", "cle usb", "speicher", "मेमोरी", "memoria", "64gb", "ذاكرة", "فلاش"],
  "ماوس لاسلكي مريح": ["mouse", "souris", "maus", "माउस", "ratón", "wireless", "ergonomic", "لاسلكي", "مريح", "ماوس"],
  "لوحة مفاتيح لاسلكية": ["keyboard", "clavier", "tastatur", "कीबोर्ड", "teclado", "wireless", "لوحة", "مفاتيح", "لاسلكية"],
  "سبيكر بلوتوث خارجي": ["speaker", "enceinte", "lautsprecher", "स्पीकर", "altavoz", "bluetooth", "external", "سبيكر", "بلوتوث"],
  "كاميرا ويب 1080P": ["camera", "webcam", "वेब", "cámara", "1080p", "كاميرا", "ويب"],
  "راوتر واي فاي 6": ["router", "routeur", "wlan", "راउटर", "router", "wifi", "راوتر", "واي فاي"],

  // Clothes & Wearables
  "قميص كلاسيكي رجالي": ["shirt", "chemise", "hemd", "शर्ट", "camisa", "classic", "men", "رجالي", "قميص", "كلاسيكي"],
  "بنطلون جينز أزرق": ["jeans", "jean", "hose", "जींस", "vaqueros", "blue", "أزرق", "بنطلون", "جينز"],
  "فستان بيج سهرة": ["dress", "robe", "kleid", "पोशाक", "vestido", "beige", "evening", "سهرة", "فستان"],
  "حذاء رياضي مريح": ["sneakers", "sports", "shoes", "baskets", "schuhe", "स्नीकर्स", "zapatillas", "حذاء", "رياضي"],
  "حقيبة كتف جلدية": ["bag", "sac", "tasche", "बैग", "bolso", "leather", "جلد", "حقيبة", "كتف"],
  "عباية سوداء مطرزة": ["abaya", "black", "schwarz", "अबाया", "negra", "embroidered", "مطرزة", "سوداء", "عباية"],
  "تيشيرت كاجوال قطني": ["t-shirt", "teeshirt", "टी-शर्ट", "camiseta", "cotton", "casual", "كاجوال", "تيشيرت"],
  "جوارب طقم ملون": ["socks", "chaussettes", "socken", "मोज़े", "calcetines", "colorful", "ملون", "جوارب"],
  "حزام ذو جودة عالية": ["belt", "ceinture", "gürtel", "बेल्ट", "cinturón", "quality", "جودة", "عالية", "حزام"],
  "نظارة شمسية كلاسيك": ["sunglasses", "lunettes", "sonnenbrille", "धूप", "gafas", "classic", "نظارة", "شمسية"],
  "ساعة معصم ذكية": ["wristwatch", "watch", "montre", "uhr", "घड़ी", "reloj", "smart", "ساعة", "معصم", "ذكية"],
  "عطر رذاذ خفيف": ["perfume", "parfum", "इत्र", "perfume", "spray", "light", "رذاذ", "خفيف", "عطر"],

  // Perfumes & Beauty
  "عطر رجالي لافندر": ["perfume", "parfum", "इत्र", "perfume", "men", "lavender", "لافندر", "رجالي", "عطر"],
  "عطر بريز جاردن نسائي": ["perfume", "parfum", "इत्र", "perfume", "women", "breeze", "garden", "نسائي", "بستان", "عطر"],
  "بخور العود والورد": ["incense", "encens", "weihrauch", "धूप", "incienso", "oudh", "rose", "بخور", "العود"],
  "دهن عود سيوفي فاخر": ["oudh", "oil", "seufi", "देहन", "عود", "دهن", "سيوفي", "فاخر"],
  "كريم مسك ناعم": ["musk", "cream", "creme", "मस्क", "almizcle", "cream", "soft", "مسك", "كريم", "ناعم"],
  "شامبو الصبار الطبيعي": ["shampoo", "aloe", "vera", "एलोवेरा", "aloe", "natural", "الصبار", "شامبو", "طبيعي"],
  "سواك أراك طبيعي": ["siwak", "miswak", "مسواك", "سواك", "أراك"],
  "زيت الأرجان العضوي": ["argan", "oil", "huile", "öl", "आर्गन", "aceite", "organic", "الأرجان", "زيت"],
  "صابون زيت زيتون خالص": ["soap", "olive", "oil", "savon", "seife", "जैतून", "jabón", "pure", "زيتون", "صابون"],
  "لوشن العطور المخملية": ["velvet", "perfume", "lotion", "मखमली", "terciopelo", "لوشن", "العطور"],
  "ماء الورد المركز": ["rose", "water", "eau", "wasser", "गुलाब", "rosas", "concentrated", "الورد", "ماء"],
  "هدايا عطور طقم فاخر": ["gift", "perfume", "set", "luxe", "luxus", "उपहार", "regalo", "luxury", "هدايا", "عطور"],
};

// Category translation mappings for search lookup
const CATEGORY_TRANSLATIONS: Record<string, string[]> = {
  "مشروبات": ["drinks", "boissons", "getränke", "पेय", "bebidas", "مشروب", "عصير", "شاي", "قهوه"],
  "وجبات": ["meals", "meals", "gerichte", "भोजन", "comidas", "برجر", "بيتزا", "شاورما"],
  "حلويات": ["desserts", "sweets", "sucreries", "süßigkeiten", "मीठा", "postres", "كيك", "دونات", "مافن"],
  "وجبات خفيفة": ["snacks", "snacks", "وجبات خفيفة", "नाश्ता", "aperitivos"],
  "حبوب": ["cereals", "rice", "riz", "graines", "getreide", "अनाज", "cereales"],
  "زيوت": ["oils", "oil", "huiles", "öle", "तेल", "aceites"],
  "مواد غذائية": ["grocery", "food", "epicerie", "lebensmittel", "खाद्य", "comestibles"],
  "ألبان": ["dairy", "milk", "lait", "milchprodukte", "डेयरी", "lácteos", "حليب", "جبن"],
  "بروتينات": ["proteins", "meat", "viande", "fleisch", "प्रोटीन", "proteínas", "بيض", "دجاج", "لحم"],
  "مخبوزات": ["bakery", "bread", "boulangerie", "bäckerei", "बेकरी", "panadería"],
  "خضار": ["vegetables", "légumes", "gemüse", "सब्जियां", "verduras"],
  "فواكه": ["fruits", "fruits", "obst", "फल", "frutas"],
  "منزلية": ["household", "home", "maison", "haushalt", "घरेलू", "hogar"],
  "مسكنات": ["painkillers", "analgesics", "analgésiques", "schmerzmittel", "दर्द निवारक", "analgésicos"],
  "فيتامينات": ["vitamins", "vitamines", "vitamine", "विटामिन", "vitaminas"],
  "عناية": ["care", "skincare", "soins", "pflege", "देखभाल", "cuidado"],
  "نظافة": ["cleanliness", "hygiene", "hygine", "hygiene", "सफ़ाई", "higiene"],
  "وقاية": ["protection", "prevention", "prévention", "prävention", "रोकथाम", "prevención"],
  "أجهزة": ["devices", "appliances", "appareils", "geräte", "उपकरण", "dispositivos"],
  "إسعاف": ["first aid", "emergency", "secours", "erste hilfe", "प्राथमिक चिकित्सा", "primeros auxilios"],
  "مكملات": ["supplements", "suppléments", "nahrungsergänzungsmittel", "पूरक", "suplementos"],
  "أطفال": ["kids", "children", "baby", "bébé", "kinder", "बच्चे", "bebés"],
  "شواحن": ["chargers", "charger", "chargeurs", "ladegeräte", "चार्जर", "cargadores"],
  "سماعات": ["earphones", "headphones", "écouteurs", "kopfhörer", "हेडफ़ोन", "auriculares"],
  "كابلات": ["cables", "câbles", "kabel", "केबल", "cables"],
  "اكسسوارات": ["accessories", "accessoires", "zubehör", "सामان", "accesorios"],
  "حماية": ["protection", "safety", "sécurité", "schutz", "सुरक्षा", "protección"],
  "تخزين": ["storage", "stockage", "speicher", "भंडारण", "almacenamiento"],
  "محيطيات": ["peripherals", "périphériques", "peripheriegeräte", "बाह्य उपकरण", "periféricos"],
  "كاميرات": ["cameras", "appareils photo", "kameras", "कैमरा", "cámaras"],
  "شبكات": ["networks", "networking", "réseaux", "netzwerke", "नेटवर्किंग", "redes"],
  "رجالي": ["men", "mens", "homme", "herren", "पुरुषों", "hombres"],
  "بناطيل": ["trousers", "pants", "pantalons", "hosen", "पतलून", "pantalones"],
  "نسائي": ["women", "womens", "femme", "damen", "महिलाओं", "mujeres"],
  "أحذية": ["shoes", "footwear", "chaussures", "schuhe", "जूते", "zapatos"],
  "حقائب": ["bags", "sacs", "taschen", "बैग", "bolsos"],
  "عبايات": ["abayas", "أبايات"],
  "كاجوال": ["casual", "décontracté", "lässig", "अनौपचारिक", "casual"],
  "إكسسوار": ["accessory", "accessoire", "zubehör", "सहायक उपकरण", "accesorio"],
  "ساعات": ["watches", "montres", "uhren", "घड़ियाँ", "relojes"],
  "عطور": ["perfumes", "fragrances", "parfums", "parfüms", "इत्र", "perfumes"],
  "بخور": ["incense", "bakhoer", "encens", "raeucherstäbchen", "धूप", "incienso"],
  "دهون": ["oils", "essential oils", "huiles essentielles", "ätherische öle", "आवश्यक तेल", "aceites esenciales"],
  "شعر": ["hair", "cheveux", "haare", "बाल", "cabello"],
  "طبيعي": ["natural", "naturel", "natürlich", "प्राकृतिक", "natural"],
  "هدايا": ["gifts", "presents", "cadeaux", "geschenke", "उपहार", "regalos"],
  "عام": ["general", "général", "allgemein", "सामान्य", "general"],
  "خدمات": ["services", "prestations", "dienstleistungen", "सेवाएं", "servicios"],
};

// String normalization utilities to handle Arabic orthography & accents/case differences
const normalizeArabic = (str: string): string => {
  return str
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[\u064B-\u065F]/g, ""); // Remove Arabic short vowels (harakat)
};

const normalizeGeneral = (str: string): string => {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove letter accent marks (e.g., é -> e, à -> a)
    .toLowerCase()
    .trim();
};

// Relevance engine scoring a product against a normalized query
const computeSearchRelevance = (p: Product, qNorm: string): number => {
  const pNameNorm = normalizeGeneral(normalizeArabic(p.name));
  const pCatNorm = normalizeGeneral(normalizeArabic(p.category || ""));
  const pBarcodeNorm = normalizeBarcode(p.barcode);
  const qBarcodeNorm = normalizeBarcode(qNorm);

  // Highlight barcode matches first
  if (pBarcodeNorm && qBarcodeNorm) {
    if (pBarcodeNorm === qBarcodeNorm) return 500;
    if (pBarcodeNorm.includes(qBarcodeNorm)) return 450;
  }
  
  // High weight exact matches on title
  if (pNameNorm === qNorm) return 400;

  let score = 0;
  
  if (pNameNorm.startsWith(qNorm)) {
    score += 250;
  } else if (pNameNorm.includes(qNorm)) {
    score += 120;
  }

  // Multilingual keyword matches (English, French, Hindi, Spanish, German, Arabic)
  const productTags = PRODUCT_MULTILINGUAL_KEYWORDS[p.name] || [];
  for (const tag of productTags) {
    const tNorm = normalizeGeneral(normalizeArabic(tag));
    if (tNorm === qNorm) {
      score = Math.max(score, 200); // Exact keyword match (e.g., typing 'tea' returns tea items)
    } else if (tNorm.startsWith(qNorm)) {
      score = Math.max(score, 140);
    } else if (tNorm.includes(qNorm)) {
      score = Math.max(score, 80);
    }
  }

  // Category search match
  if (pCatNorm.startsWith(qNorm)) {
    score = Math.max(score, 90);
  } else if (pCatNorm.includes(qNorm)) {
    score = Math.max(score, 50);
  }

  // Category translation keyword match
  if (p.category) {
    const catTags = CATEGORY_TRANSLATIONS[p.category] || [];
    for (const tag of catTags) {
      const tNorm = normalizeGeneral(normalizeArabic(tag));
      if (tNorm === qNorm) {
        score = Math.max(score, 75);
      } else if (tNorm.includes(qNorm)) {
        score = Math.max(score, 40);
      }
    }
  }

  return score;
};

const posLocalT: Record<string, Record<LanguageCode, string>> = {
  currentDraft: {
    ar: "مسودة البيع الحالية",
    en: "Current Sale Draft",
    fr: "Brouillon de vente actuel",
    de: "Aktueller Entwurf",
    hi: "वर्तमान बिक्री ड्राफ्ट",
    es: "Borrador de venta actual"
  },
  clearCart: {
    ar: "مسح سلة المبيعات",
    en: "Clear Sales Cart",
    fr: "Vider le panier",
    de: "Warenkorb leeren",
    hi: "कार्ट खाली करें",
    es: "Limpiar carrito"
  },
  customerPlaceholder: {
    ar: "اسم العميل (عميل نقدي مبسط)...",
    en: "Customer Name (Simplified Cash)...",
    fr: "Nom du client (Espèces)...",
    de: "Kunde (Barzahlung)...",
    hi: "ग्राहक का नाम...",
    es: "Nombre del cliente..."
  },
  customerVatPlaceholder: {
    ar: "الرقم الضريبي للمشتري (اختياري)...",
    en: "Buyer's Tax Number (Optional)...",
    fr: "NIF de l'acheteur (Optionnel)...",
    de: "USt-IdNr. des Käufers (Optional)...",
    hi: "क्रेता का कर नंबर (वैयक्तिक)...",
    es: "NIF del comprador (Opcional)..."
  },
  customerOrgPlaceholder: {
    ar: "اسم المؤسسة/الشركة (اختياري)...",
    en: "Organization/Company Name (Optional)...",
    fr: "Nom de l'entreprise (Optionnel)...",
    de: "Firmenname (Optional)...",
    hi: "संगठन/कंपनी का नाम (वैयक्तिक)...",
    es: "Nombre de la empresa (Opcional)..."
  },
  emptyCart: {
    ar: "لا توجد منتجات مسجلة في السلة حالياً",
    en: "No products in the cart currently",
    fr: "Aucun produit dans le panier",
    de: "Keine Produkte im Warenkorb",
    hi: "कार्ट में कोई उत्पाद नहीं है",
    es: "No hay productos en el carrito"
  },
  paymentMethod: {
    ar: "طريقة الدفع",
    en: "Payment Method",
    fr: "Méthode de paiement",
    de: "Zahlungsmethode",
    hi: "भुगतान का प्रकार",
    es: "Método de pago"
  },
  manualDiscount: {
    ar: "خصم يدوي (%)",
    en: "Manual Discount (%)",
    fr: "Remise manuelle (%)",
    de: "Manuelle Ermäßigung (%)",
    hi: "मैनुअल छूट (%)",
    es: "Descuento manual (%)"
  },
  extraCharges: {
    ar: "مبلغ إضافي كرسوم (ر.س)",
    en: "Extra charges amount (SAR)",
    fr: "Frais supplémentaires (SAR)",
    de: "Zusatzgebühren (SAR)",
    hi: "अतिरिक्त शुल्क राशि (SAR)",
    es: "Cargos extra (SAR)"
  },
  hideDetail: {
    ar: "👁️ إخفاء تفاصيل الفاتورة عند الطباعة",
    en: "👁️ Hide invoice details during printing",
    fr: "👁️ Masquer les détails lors de l'impression",
    de: "👁️ Rechnungsdetails beim Drucken ausblenden",
    hi: "👁️ प्रिंट کرتے समय चालان विवरण छुपाएं",
    es: "👁️ Ocultar detalles de factura en impresión"
  },
  hideDetailSub: {
    ar: "يقوم بإخفاء أصناف الفاتورة ويظهر فقط المجموع النهائي للدفع السريع.",
    en: "Hides detailed items and displays only the grand total for rapid checkout.",
    fr: "Masque les détails et n'affiche que le total pour un paiement rapide.",
    de: "Blendet Details aus und zeigt nur den Gesamtbetrag für schnelles Bezahlen.",
    hi: "यह विवरण छुपाता है और त्वरित भुगतान के लिए केवल कुल राशि दिखाता है।",
    es: "Oculta los detalles y solo muestra el gran total para un pago rápido."
  },
  bankTitle: {
    ar: "📍 حساب العميل للتحويل والدفع:",
    en: "📍 Customer bank info for transfer & pay:",
    fr: "📍 Informations bancaires pour le transfert:",
    de: "📍 Bankverbindung des Kunden:",
    hi: "📍 स्थानांतरण और भुगतान के लिए बैंक विवरण:",
    es: "📍 Info bancaria para transferencia & pago:"
  },
  bankLabel: {
    ar: "البنك/الجهة:",
    en: "Bank/Entity:",
    fr: "Banque/Entité:",
    de: "Bank/Institut:",
    hi: "बैंक/संस्था:",
    es: "Banco/Entidad:"
  },
  accountLabel: {
    ar: "رقم الحساب:",
    en: "Account Number:",
    fr: "Numéro de compte:",
    de: "Kontonummer:",
    hi: "खाता संख्या:",
    es: "Número de cuenta:"
  },
  subtotal: {
    ar: "المجموع الفرعي",
    en: "Subtotal",
    fr: "Sous-total",
    de: "Zwischensumme",
    hi: "उप-योग",
    es: "Subtotal"
  },
  discountLabel: {
    ar: "الخصم المطبق",
    en: "Applied Discount",
    fr: "Remise appliquée",
    de: "Angewandter Rabatt",
    hi: "लागू छूट",
    es: "Descuento aplicado"
  },
  vat: {
    ar: "ضريبة القيمة المضافة",
    en: "VAT Tax",
    fr: "Taxe sur la valeur ajoutée (TVA)",
    de: "Mehrwertsteuer (MwSt.)",
    hi: "मूल्य वर्धित कर (VAT)",
    es: "Impuesto al valor agregado (IVA)"
  },
  grandTotal: {
    ar: "الإجمالي الكلي",
    en: "Grand Total",
    fr: "Total général",
    de: "Gesamtbetrag",
    hi: "कुल योग",
    es: "Gran Total"
  },
  suspend: {
    ar: "تعليق",
    en: "Suspend",
    fr: "Suspendre",
    de: "Aussetzen",
    hi: "नيلंबित करें",
    es: "Suspender"
  },
  preview: {
    ar: "معاينة",
    en: "Preview",
    fr: "Aperçu",
    de: "Vorschau",
    hi: "पूर्वावलोकन",
    es: "Previsualizar"
  },
  print: {
    ar: "طباعة",
    en: "Print",
    fr: "Imprimer",
    de: "Drucken",
    hi: "प्रिंट",
    es: "Imprimir"
  },
  checkoutBtn: {
    ar: "إتمام الدفع وطباعة الفاتورة",
    en: "Finalize Payment & Print Invoice",
    fr: "Finaliser le paiement et imprimer",
    de: "Zahlung abschließen & drucken",
    hi: "भुगतान पूरा करें और चालان प्रिंट करें",
    es: "Finalizar pago e imprimir factura"
  },
  paidAmountLabel: {
    ar: "المبلغ المدفوع",
    en: "Amount Paid",
    fr: "Montant payé",
    de: "Gezahlter Betrag",
    hi: "भुगतान की गई राशि",
    es: "Cantidad pagada"
  },
  changeAmountLabel: {
    ar: "باقي المبلغ (المتبقي)",
    en: "Change Due",
    fr: "Rendu (monnaie)",
    de: "Wechselgeld",
    hi: "बकाया राशि (परिवर्तन)",
    es: "Cambio devuelto"
  },
  searchBarcode: {
    ar: "ابحث عن منتج بالاسم أو امسح الباركود...",
    en: "Search product by name or scan barcode...",
    fr: "Rechercher un produit ou scanner le code-barres...",
    de: "Produkt suchen oder Barcode scannen...",
    hi: "उत्पाद खोजें या बारकोड स्कैन करें...",
    es: "Buscar producto o escanear código de barras..."
  },
  viewGridLabel: {
    ar: "عرض شبكي",
    en: "Grid View",
    fr: "Vue en grille",
    de: "Rasteransicht",
    hi: "ग्रिड व्यू",
    es: "Vista de cuadrícula"
  },
  viewListLabel: {
    ar: "عرض تسلسلي",
    en: "List View",
    fr: "Vue en liste",
    de: "Listenansicht",
    hi: "सूची व्यू",
    es: "Vista de lista"
  },
  noProductsFound: {
    ar: "لا توجد منتجات مسجلة في المتجر حالياً! يرجى إضافتها من قسم المستودع.",
    en: "No registered products found! Please add them from the inventory section.",
    fr: "Aucun produit trouvé! Veuillez les ajouter depuis la section inventaire.",
    de: "Keine Produkte gefunden! Bitte im Lagerbereich hinzufügen.",
    hi: "कोई उत्पाद नहीं मिला! कृपया उन्हें इन्वेंट्री अनुभाग से जोड़ें।",
    es: "No hay productos! Agréguelos desde la sección de inventario."
  },
  noCategoryProducts: {
    ar: "لا توجد بضائع متوفرة في هذا القسم حالياً.",
    en: "No products available in this category currently.",
    fr: "Aucun produit disponible dans cette catégorie actuellement.",
    de: "In dieser Kategorie sind derzeit keine Produkte verfügbar.",
    hi: "इस श्रेणी में वर्तमान में कोई उत्पाद उपलब्ध नहीं है।",
    es: "No hay productos disponibles en esta categoría actualmente."
  },
  cameraScanBtn: {
    ar: "الكاميرا للباركود",
    en: "Camera Scan",
    fr: "Scan par caméra",
    de: "Kamerascan",
    hi: "कैमरा स्कैन",
    es: "Escaneo de cámara"
  },
  kbHint: {
    ar: "💡 تلميح: يمكنك التنقل بالأسهم ⬆️ ⬇️ واضغط Enter ↵ لإضافة الصنف للسلة بسرعة!",
    en: "💡 Hint: Navigate with ⬆️ ⬇️ arrows and press Enter ↵ to add the item to the cart rapidly!",
    fr: "💡 Astuce: Naviguez avec ⬆️ ⬇️ et appuyez sur Entrée ↵ pour ajouter l'article!",
    de: "💡 Tipp: Navigieren Sie mit ⬆️ ⬇️ und drücken Sie Enter ↵, um den Artikel hinzuzufügen!",
    hi: "💡 संकेत: ⬆️ ⬇️ तीरों से नेविगेट करें और आइटम को कार्ट में तेज़ी से जोड़ने के लिए Enter ↵ दबाएं!",
    es: "💡 Consejo: ¡Navega con las flechas ⬆️ ⬇️ y presiona Enter ↵ para agregar al carrito!"
  }
};

const getExpiryStatus = (p: Product) => {
  if (!p.expiryDate) return null;
  const expiry = new Date(p.expiryDate);
  const today = new Date();
  
  // Clear times to compare dates accurately
  expiry.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  
  const diffTime = expiry.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  const alertDays = p.alertBeforeDays !== undefined ? p.alertBeforeDays : 30;
  
  if (diffDays <= 0) {
    return { status: "expired" as const, days: diffDays };
  } else if (diffDays <= alertDays) {
    return { status: "warning" as const, days: diffDays };
  }
  return { status: "ok" as const, days: diffDays };
};

interface POSViewProps {
  products: Product[];
  invoice: InvoiceItem[];
  onSaveProduct?: (id: number | null, data: Partial<Product>) => void;
  onAddToInvoice: (id: number, customQty?: number, customUnit?: string) => void;
  onRemoveItem: (index: number) => void;
  onChQty: (index: number, delta: number) => void;
  onClearInvoice: () => void;
  onSuspendInvoice: (customer: string, disc: number, extra: number, customerVat?: string, customerOrg?: string) => void;
  onPrintPreview: (customer: string, disc: number, extra: number, customerVat?: string, customerOrg?: string, paidAmount?: number, changeAmount?: number) => void;
  onCheckout: (customer: string, method: string, disc: number, extra: number, customerVat?: string, customerOrg?: string, paidAmount?: number, changeAmount?: number, opts?: { phone?: string; name?: string; redeemPoints?: number; redeemValue?: number }) => void;
  currency: string;
  priceIncludesTax: boolean;
  defaultTaxRate: number;
  taxClasses: TaxClass[];
  allowNegStock: boolean;
  storeType: string;
  storeName: string;
  vatNum: string;
  address: string;
  cashierName: string;
  bankName?: string;
  bankAccount?: string;
  iban?: string;
  paymentInstructions?: string;
  isCompactHeight?: boolean;
  currentLang: LanguageCode;
  onNavigate?: (page: string) => void;
  shifts?: Shift[];
  onSaveShift?: (s: Shift) => void;
  onUpdateShift?: (s: Shift) => void;
  transactions?: CashTransaction[];
  onSaveTransaction?: (t: Omit<CashTransaction, "id">) => void;
  sales?: Sale[];
  onReprintReceipt?: (s: Sale) => void;
  onAddCustomItem?: (name: string, price: number, category: string) => void;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  hasWeightedProducts?: boolean;
  logoUrl?: string;
  qrCodeType?: "zatca_auto" | "custom_image" | "custom_link";
  customQrImage?: string;
  customQrUrl?: string;
  customQrTitle?: string;
  offers?: SpecialOffer[];
  customers?: StoreCustomer[];
  onSaveCustomers?: (custs: StoreCustomer[]) => void;
  controls?: ControlSettings;
  isEmployee?: boolean;
  debts?: Debt[];
}

export const POSView: React.FC<POSViewProps> = ({
  products,
  invoice,
  onSaveProduct,
  onAddToInvoice,
  onRemoveItem,
  onChQty,
  onClearInvoice,
  onSuspendInvoice,
  onPrintPreview,
  onCheckout,
  currency,
  priceIncludesTax,
  defaultTaxRate,
  taxClasses,
  allowNegStock,
  storeType,
  storeName,
  vatNum,
  address,
  cashierName,
  bankName = "",
  bankAccount = "",
  iban = "",
  paymentInstructions = "",
  isCompactHeight = false,
  currentLang = "ar",
  onNavigate,
  shifts = [],
  onSaveShift,
  onUpdateShift,
  transactions = [],
  onSaveTransaction,
  sales = [],
  onReprintReceipt,
  onAddCustomItem,
  sidebarCollapsed = false,
  onToggleSidebar,
  hasWeightedProducts = false,
  logoUrl,
  qrCodeType = "zatca_auto",
  customQrImage = "",
  customQrUrl = "",
  customQrTitle = "",
  offers = [],
  customers = [],
  onSaveCustomers,
  controls = DEFAULT_CONTROLS,
  isEmployee = false,
  debts = []
}) => {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.ar;
  const translatedCurrency = getTranslatedCurrency(currency, currentLang);
  const [activeCategory, setActiveCategory] = useState<string>("الكل");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [showFreePrice, setShowFreePrice] = useState(false);
  const [showCustomer, setShowCustomer] = useState(false);
  const [showMorePay, setShowMorePay] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [mobileTab, setMobileTab] = useState<"products" | "cart">("products");
  const [qrUrl, setQrUrl] = useState<string>("");

  // Scale Modal State
  const [scaleProduct, setScaleProduct] = useState<Product | null>(null);
  const [isScaleOpen, setIsScaleOpen] = useState(false);
  const [isScaleHardwareConnected, setIsScaleHardwareConnected] = useState<boolean>(scaleManager.getIsConnected());
  const [scaleHardwareName, setScaleHardwareName] = useState<string>(scaleManager.getActiveDeviceName());
  const [scaleCurrentWeight, setScaleCurrentWeight] = useState<number>(scaleManager.getReading().weightKg);

  useEffect(() => {
    const unsub = scaleManager.subscribeStatus((connected, name) => {
      setIsScaleHardwareConnected(connected);
      setScaleHardwareName(name);
    });
    const unsubWeight = scaleManager.subscribeWeight((reading) => {
      setScaleCurrentWeight(reading.weightKg);
    });

    // Auto-reconnect previously authorized USB serial scale on POS mount
    scaleManager.tryAutoReconnectSerial();

    return () => {
      unsub();
      unsubWeight();
    };
  }, []);

  // Camera scanner states
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [recentScanned, setRecentScanned] = useState<{ name: string; barcode: string; time: string } | null>(null);
  const qrScannerRef = useRef<Html5Qrcode | null>(null);
  const lastCameraScanTimeRef = useRef<number>(0);
  const lastCameraBarcodeRef = useRef<string>("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Focus Search Barcode Input Helper
  const focusSearchInput = useCallback(() => {
    requestAnimationFrame(() => {
      if (searchInputRef.current) {
        searchInputRef.current.focus();
        try {
          searchInputRef.current.select();
        } catch (_) {}
      }
    });
  }, []);

  // Barcode Auto Scanner state
  const [autoScanEnabled, setAutoScanEnabled] = useState(true);

  // Shift Management States
  const [isShiftOpenModalOpen, setIsShiftOpenModalOpen] = useState(false);
  const [openStartingCash, setOpenStartingCash] = useState("0");
  const [openShiftDuration, setOpenShiftDuration] = useState("8");
  const [openShiftEndTime, setOpenShiftEndTime] = useState(() => {
    const d = new Date(Date.now() + 8 * 60 * 60 * 1000);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  });

  // Calculate 12-hour friendly time format
  const formatTime12h = (timeStr: string) => {
    if (!timeStr) return "";
    const [hh, mm] = timeStr.split(":").map(Number);
    const period = hh >= 12 ? (currentLang === "ar" ? "م" : "PM") : (currentLang === "ar" ? "ص" : "AM");
    const displayHours = hh % 12 || 12;
    return `${displayHours}:${String(mm || 0).padStart(2, "0")} ${period}`;
  };

  const handleSelectShiftDuration = (hoursNum: number) => {
    setOpenShiftDuration(String(hoursNum));
    const d = new Date(Date.now() + hoursNum * 60 * 60 * 1000);
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    setOpenShiftEndTime(`${hh}:${mm}`);
  };

  const [isBlindCloseModalOpen, setIsBlindCloseModalOpen] = useState(false);
  const [blindCountedCash, setBlindCountedCash] = useState("");

  const [isZReportModalOpen, setIsZReportModalOpen] = useState(false);
  const [selectedZShift, setSelectedZShift] = useState<Shift | null>(null);

  // Custom Category Price & Reprint Invoice States
  const [customCategoryPrice, setCustomCategoryPrice] = useState("");
  const [isReprintModalOpen, setIsReprintModalOpen] = useState(false);
  const [reprintSearchQuery, setReprintSearchQuery] = useState("");

  // Customer & checkout options
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);
  const [customerVat, setCustomerVat] = useState("");
  const [customerOrg, setCustomerOrg] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [discountInput, setDiscountInput] = useState<number>(0);
  const [extraInput, setExtraInput] = useState<number>(0);
  const [hideInvoice, setHideInvoice] = useState(false);
  const [paidAmountInput, setPaidAmountInput] = useState<string>("");

  const customerSuggestions = useMemo(() => {
    const qName = customerName.trim().toLowerCase();
    const qPhone = customerPhone.replace(/[^\d+]/g, "").trim();
    if (!qName && !qPhone) return [];
    return customers.filter((c) => {
      const matchName = qName && c.name.toLowerCase().includes(qName);
      const matchPhone = qPhone && c.phone.includes(qPhone);
      return matchName || matchPhone;
    }).slice(0, 5);
  }, [customers, customerName, customerPhone]);

  // Filter out soft-deleted items
  const activeProducts = useMemo(() => {
    return products.filter((p) => !p.is_deleted);
  }, [products]);

  // Check if store has any weighted products
  const storeHasWeights = useMemo(() => {
    return hasWeightedProducts || activeProducts.some(p => p.isWeighted);
  }, [hasWeightedProducts, activeProducts]);

  // Derive categories from current shop products
  const categories = useMemo(() => {
    const cats = Array.from(new Set(activeProducts.map((p) => p.category)));
    const list = ["الكل"];
    if (storeHasWeights) {
      list.push("⚖️ الموزونات");
    }
    return [...list, ...cats.filter(c => c !== "⚖️ الموزونات")];
  }, [activeProducts, storeHasWeights]);

  // Filter and Rank products for active shelf displays
  const deferredSearch = useDeferredValue(searchQuery);
  const filteredProducts = useMemo(() => {
    const matchCatProducts = activeProducts.filter((p) => {
      if (activeCategory === "الكل") return true;
      if (activeCategory === "⚖️ الموزونات") return !!p.isWeighted;
      return p.category === activeCategory;
    });

    const q = deferredSearch.toLowerCase().trim();
    if (!q) return matchCatProducts;

    const qNorm = normalizeGeneral(normalizeArabic(q));

    // Map each matched product with its relevance score
    const scored = matchCatProducts
      .map((p) => {
        const score = computeSearchRelevance(p, qNorm);
        return { product: p, score };
      })
      .filter((x) => x.score > 0);

    // Sort by relevance score descending
    scored.sort((a, b) => b.score - a.score);

    return scored.map((x) => x.product);
  }, [activeProducts, activeCategory, deferredSearch]);

  // Render only a window of the shelf so 100k+ products stay light
  const [visibleCount, setVisibleCount] = useState(60);
  useEffect(() => { setVisibleCount(60); }, [deferredSearch, activeCategory]);
  const visibleProducts = useMemo(() => filteredProducts.slice(0, visibleCount), [filteredProducts, visibleCount]);
  const moreButton = filteredProducts.length > visibleCount ? (
    <button
      type="button"
      onClick={() => setVisibleCount((c) => c + 120)}
      className="col-span-full w-full py-3 mt-1 rounded-xl border border-dashed border-slate-400/50 text-xs font-black cursor-pointer hover:bg-slate-500/10"
    >
      عرض المزيد ({filteredProducts.length - visibleCount} منتج متبقٍ)
    </button>
  ) : null;

  // Tax calculations per items
  const getItemTaxRate = (item: InvoiceItem) => {
    if (item.taxRate !== undefined) return item.taxRate;
    if (item.taxClassId) {
      const tc = taxClasses.find((x) => x.id === item.taxClassId);
      if (tc) return tc.rate;
    }
    return defaultTaxRate;
  };

  // ---- customer on this invoice: loyalty points and credit balance
  const phoneDigits = customerPhone.replace(/\D/g, "");
  const matchedCustomer = useMemo(() => (phoneDigits.length >= 8 ? customers.find((c) => (c.phone || "").replace(/\D/g, "").endsWith(phoneDigits.slice(-8))) : undefined), [customers, phoneDigits]);
  const [useRedeem, setUseRedeem] = useState(false);
  useEffect(() => { setUseRedeem(false); }, [phoneDigits]);
  const maxDisc = isEmployee ? controls.sales.maxEmpDiscount : 100;
  const custPoints = controls.loyalty.enabled ? Math.max(0, Math.floor(matchedCustomer?.points || 0)) : 0;
  const canRedeem = custPoints > 0 && custPoints >= controls.loyalty.minRedeem && controls.loyalty.pointValue > 0;

  const calcTotals = (pct: number) => {
    let rawSub = 0;
    let totalTax = 0;
    let totalBefore = 0;

    invoice.forEach((item) => {
      const lineTotal = item.price * item.qty;
      const discPct = Math.min(100, Math.max(0, pct));
      const lineAfterDisc = lineTotal * (1 - discPct / 100);
      const rate = getItemTaxRate(item);

      if (priceIncludesTax) {
        const base = lineAfterDisc / (1 + rate / 100);
        rawSub += lineTotal;
        totalBefore += base;
        totalTax += lineAfterDisc - base;
      } else {
        rawSub += lineTotal;
        totalBefore += lineAfterDisc;
        totalTax += lineAfterDisc * (rate / 100);
      }
    });

    const discAmt = rawSub * (Math.min(100, Math.max(0, pct)) / 100);
    const finalTotal = priceIncludesTax 
      ? (rawSub - discAmt) + extraInput 
      : totalBefore + totalTax + extraInput;

    return {
      sub: totalBefore,
      rawSub,
      discAmt,
      tax: totalTax,
      total: Math.round(finalTotal * 100) / 100
    };
  };
  // loyalty redemption works as an extra discount %: what the points are worth against the goods total
  const redeem = useMemo(() => {
    if (!useRedeem || !canRedeem || invoice.length === 0) return { points: 0, value: 0, pct: 0 };
    const gross = calcTotals(0).total - extraInput; // goods incl. tax, before any discount
    const afterManual = gross * (1 - Math.min(100, discountInput) / 100);
    const value = Math.max(0, Math.min(custPoints * controls.loyalty.pointValue, afterManual));
    const points = Math.ceil(value / controls.loyalty.pointValue - 1e-9);
    return { points, value: Math.round(value * 100) / 100, pct: gross > 0 ? (value / gross) * 100 : 0 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useRedeem, canRedeem, custPoints, invoice, discountInput, extraInput, priceIncludesTax, defaultTaxRate, taxClasses, controls.loyalty.pointValue]);
  const effPct = Math.min(100, discountInput + redeem.pct);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const totals = useMemo(() => calcTotals(effPct), [invoice, effPct, extraInput, priceIncludesTax, defaultTaxRate, taxClasses]);
  const custBalance = useMemo(() => (phoneDigits.length >= 8 || customerName ? customerBalance(debts, customerName.trim(), phoneDigits) : 0), [debts, customerName, phoneDigits]);
  const creditLimit = (matchedCustomer?.creditLimit || 0) > 0 ? matchedCustomer!.creditLimit! : controls.sales.defaultCreditLimit;

  // Generate QR code DataURL for live receipt target
  useEffect(() => {
    if (qrCodeType === "custom_image" && customQrImage) {
      setQrUrl(customQrImage);
    } else if (qrCodeType === "custom_link" && customQrUrl) {
      QRCode.toDataURL(customQrUrl, {
        width: 240,
        margin: 1,
        color: { dark: "#000000", light: "#ffffff" },
        errorCorrectionLevel: "M"
      }).then((url) => setQrUrl(url)).catch(() => setQrUrl(""));
    } else {
      const seller = storeName || "رواج";
      const vat = vatNum || "300000000000003";
      const isoTime = new Date().toISOString().split(".")[0] + "Z";
      const totalText = totals.total.toFixed(2);
      const taxText = totals.tax.toFixed(2);
      const tlv = generateZatcaBase64TLV(seller, vat, isoTime, totalText, taxText);
      QRCode.toDataURL(tlv, {
        width: 240,
        margin: 1,
        color: { dark: "#000000", light: "#ffffff" },
        errorCorrectionLevel: "M"
      }).then((url) => setQrUrl(url)).catch(() => setQrUrl(""));
    }
  }, [totals.total, totals.tax, storeName, vatNum, qrCodeType, customQrImage, customQrUrl]);

  // Active shift detection
  const activeShift = useMemo(() => {
    return shifts.find((s) => s.status === "open");
  }, [shifts]);

  const handleCheckoutSubmit = useCallback(() => {
    if (!activeShift) {
      alert(currentLang === "ar" ? "⚠️ تنبيه! يجب فتح وردية المبيعات أولاً وتحديد عهدة الدرج للتمكن من البيع والترحيل!" : "⚠️ Alert! You must open a sales shift first before checking out!");
      setIsShiftOpenModalOpen(true);
      return;
    }
    if (invoice.length === 0) {
      return;
    }
    if (paymentMethod === "credit") {
      if (phoneDigits.length < 8 || !customerName.trim()) {
        alert(currentLang === "ar" ? "⚠️ البيع الآجل محتاج اسم العميل ورقم جواله، علشان الدين يتسجّل عليه." : "⚠️ A credit sale needs the customer's name and phone.");
        setShowCustomer(true);
        return;
      }
      if (creditLimit > 0 && custBalance + totals.total > creditLimit + 0.005) {
        alert(currentLang === "ar"
          ? `⛔ تجاوز حد الائتمان!\nحد العميل: ${creditLimit} ${currency}\nعليه حاليًا: ${custBalance} ${currency}\nالفاتورة: ${totals.total} ${currency}\nالمتاح: ${Math.max(0, Math.round((creditLimit - custBalance) * 100) / 100)} ${currency}`
          : `⛔ Credit limit exceeded (limit ${creditLimit}, owed ${custBalance}, invoice ${totals.total}).`);
        return;
      }
    }
    const paidVal = parseFloat(paidAmountInput);
    const paidAmount = isNaN(paidVal) ? undefined : paidVal;
    const changeAmount = paidAmount !== undefined ? Math.max(0, paidAmount - totals.total) : undefined;

    const finalCustomer = customerPhone.trim()
      ? `${customerName.trim() || "عميل"} (${customerPhone.trim()})`
      : (customerName.trim() || "عميل مبسط");

    // Automatically capture/upsert customer in customers marketing list
    if (customerPhone.trim() && onSaveCustomers) {
      const cleanPhone = customerPhone.replace(/[^\d+]/g, "").trim();
      const cName = customerName.trim() || `عميل (${cleanPhone.slice(-4)})`;
      const nowIso = new Date().toISOString();
      const existingIdx = customers.findIndex(c => c.phone === cleanPhone || (cleanPhone.length >= 8 && c.phone.endsWith(cleanPhone.slice(-8))));
      let updatedList: StoreCustomer[];
      if (existingIdx >= 0) {
        const cur = customers[existingIdx];
        const updated: StoreCustomer = {
          ...cur,
          name: cName && !cName.startsWith("عميل (") ? cName : cur.name,
          totalOrders: (cur.totalOrders || 0) + 1,
          totalSpent: (cur.totalSpent || 0) + totals.total,
          lastPurchaseDate: nowIso,
          vatNumber: customerVat || cur.vatNumber,
          orgName: customerOrg || cur.orgName,
          targetForOffers: true
        };
        updatedList = [...customers];
        updatedList[existingIdx] = updated;
      } else {
        const newCust: StoreCustomer = {
          id: `cust_${Date.now()}`,
          name: cName,
          phone: cleanPhone,
          vatNumber: customerVat || undefined,
          orgName: customerOrg || undefined,
          totalOrders: 1,
          totalSpent: totals.total,
          lastPurchaseDate: nowIso,
          firstVisitDate: nowIso,
          targetForOffers: true
        };
        updatedList = [newCust, ...customers];
      }
      onSaveCustomers(updatedList);
    }

    onCheckout(finalCustomer, paymentMethod, effPct, extraInput, customerVat, customerOrg, paymentMethod === "credit" ? 0 : paidAmount, paymentMethod === "credit" ? undefined : changeAmount,
      { phone: customerPhone.trim(), name: customerName.trim(), redeemPoints: redeem.points, redeemValue: redeem.value });
    
    // Reset secondary input fields and re-focus search immediately
    setCustomerName("");
    setCustomerPhone("");
    setShowCustomerSuggestions(false);
    setCustomerVat("");
    setCustomerOrg("");
    setDiscountInput(0);
    setExtraInput(0);
    setPaymentMethod("cash");
    setPaidAmountInput("");
    setSearchQuery("");
    setHighlightedIndex(0);
    
    focusSearchInput();
  }, [activeShift, currentLang, invoice.length, paidAmountInput, totals.total, onCheckout, customerName, customerPhone, customers, onSaveCustomers, paymentMethod, discountInput, extraInput, customerVat, customerOrg, focusSearchInput, effPct, redeem, phoneDigits, creditLimit, custBalance, currency]);

  // Auto-focus search input on initial mount
  useEffect(() => {
    focusSearchInput();
  }, [focusSearchInput]);

  // Auto-focus search input after invoice changes / cleared
  useEffect(() => {
    if (invoice.length === 0) {
      focusSearchInput();
    }
  }, [invoice.length, focusSearchInput]);

  // Auto-focus search input when modals are closed
  useEffect(() => {
    if (!isShiftOpenModalOpen && !isBlindCloseModalOpen && !isZReportModalOpen && !isReprintModalOpen && !isCameraOpen) {
      focusSearchInput();
    }
  }, [isShiftOpenModalOpen, isBlindCloseModalOpen, isZReportModalOpen, isReprintModalOpen, isCameraOpen, focusSearchInput]);

  // Global Keyboard Shortcuts (Space, F12, F4, F2, F3, Esc) + Barcode Scanner
  useEffect(() => {
    let rawBuffer = "";
    let lastKeyTime = Date.now();

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // F12 or F4: Quick Checkout
      if (e.key === "F12" || e.key === "F4") {
        e.preventDefault();
        if (invoice.length > 0) {
          handleCheckoutSubmit();
        }
        return;
      }

      // F2: Quick Focus Search
      if (e.key === "F2") {
        e.preventDefault();
        focusSearchInput();
        return;
      }

      // F3: Quick Clear Invoice
      if (e.key === "F3" || (e.ctrlKey && (e.key === "Delete" || e.key === "Backspace"))) {
        e.preventDefault();
        if (invoice.length > 0) {
          onClearInvoice();
          focusSearchInput();
        }
        return;
      }

      const activeEl = document.activeElement;
      const isInput = activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement;
      const isSearchInput = activeEl === searchInputRef.current;

      // Space Key: Quick Checkout if not currently typing in a form input or if search input is empty
      if (e.code === "Space" || e.key === " ") {
        if ((!isInput || (isSearchInput && searchQuery.trim() === "")) && invoice.length > 0) {
          e.preventDefault();
          handleCheckoutSubmit();
          return;
        }
      }

      // Barcode Reader Wedge:
      if (!autoScanEnabled) return;
      if (isInput && !isSearchInput) {
        return;
      }

      const now = Date.now();
      if (now - lastKeyTime > 120) {
        rawBuffer = "";
      }
      lastKeyTime = now;

      if (e.key === "Enter") {
        if (rawBuffer.length >= 3) {
          e.preventDefault();
          handleBarcodeScanned(rawBuffer);
          rawBuffer = "";
          focusSearchInput();
        }
      } else if (e.key.length === 1 && /[0-9a-zA-Z\-]/.test(e.key)) {
        rawBuffer += e.key;
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [invoice.length, searchQuery, autoScanEnabled, handleCheckoutSubmit, focusSearchInput, onClearInvoice]);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setHighlightedIndex(0);

    if (autoScanEnabled && val.trim().length >= 3) {
      const cleanVal = normalizeBarcode(val);
      const foundProduct = products.find(
        (p) => !p.is_deleted && p.barcode && normalizeBarcode(p.barcode) === cleanVal
      );
      if (foundProduct) {
        handleBarcodeScanned(cleanVal);
        setSearchQuery("");
        focusSearchInput();
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Space on empty search -> Trigger Checkout immediately
    if ((e.key === " " || e.code === "Space") && searchQuery.trim() === "" && invoice.length > 0) {
      e.preventDefault();
      handleCheckoutSubmit();
      return;
    }

    // F12 or F4 -> Checkout
    if (e.key === "F12" || e.key === "F4") {
      e.preventDefault();
      if (invoice.length > 0) {
        handleCheckoutSubmit();
      }
      return;
    }

    // F3 -> Clear Cart
    if (e.key === "F3") {
      e.preventDefault();
      if (invoice.length > 0) {
        onClearInvoice();
        focusSearchInput();
      }
      return;
    }

    if (filteredProducts.length === 0) {
      if (e.key === "Enter" && searchQuery.trim() === "" && invoice.length > 0) {
        e.preventDefault();
        handleCheckoutSubmit();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.min(filteredProducts.length - 1, prev + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const targetProduct = filteredProducts[highlightedIndex] || filteredProducts[0];
      if (targetProduct) {
        const isOos = targetProduct.qty <= 0;
        if (!isOos || allowNegStock) {
          onAddToInvoice(targetProduct.id);
          setSearchQuery("");
          setHighlightedIndex(0);
          focusSearchInput();
        } else {
          alert(`للأسف المنتج "${targetProduct.name}" غير متوفر في المخزن!`);
        }
      }
    }
  };

  // Calculate active shift financials for Z-Report comparison
  const activeShiftFinance = useMemo(() => {
    if (!activeShift) return null;
    const shiftTransactions = transactions.filter((t) => t.shiftId === activeShift.id);

    const cashIn = shiftTransactions
      .filter((t) => (t.type === "in" || t.type === "debt_collect") && t.isBank !== true)
      .reduce((sum, t) => sum + t.amount, 0);

    const bankIn = shiftTransactions
      .filter((t) => (t.type === "in" || t.type === "debt_collect") && t.isBank === true)
      .reduce((sum, t) => sum + t.amount, 0);

    const cashOut = shiftTransactions
      .filter((t) => t.type === "out" || t.type === "salary" || t.type === "supplier_pay")
      .reduce((sum, t) => sum + t.amount, 0);

    const expectedCashValue = activeShift.startingCash + cashIn - cashOut;

    return {
      cashIn,
      bankIn,
      cashOut,
      expected: expectedCashValue,
      invoiceCount: shiftTransactions.length
    };
  }, [activeShift, transactions]);

  // Handle shift open submission
  const handleOpenShiftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveShift || !onSaveTransaction) return;

    const startingValue = parseFloat(openStartingCash) || 0;
    const durationNum = parseFloat(openShiftDuration) || 8;
    
    // Calculate expected end time ISO
    let expectedIso = "";
    if (openShiftEndTime) {
      const [hours, minutes] = openShiftEndTime.split(":").map(Number);
      const targetDate = new Date();
      targetDate.setHours(hours || 0, minutes || 0, 0, 0);
      // If time set is before current time, assume next day
      if (targetDate.getTime() <= Date.now()) {
        targetDate.setDate(targetDate.getDate() + 1);
      }
      expectedIso = targetDate.toISOString();
    } else {
      expectedIso = new Date(Date.now() + durationNum * 60 * 60 * 1000).toISOString();
    }

    const newShift: Shift = {
      id: Date.now(),
      isOpen: true,
      openTime: new Date().toISOString(),
      expectedEndTime: expectedIso,
      handoverDurationHours: durationNum,
      handoverAlertDismissed: false,
      startingCash: startingValue,
      cashierName: cashierName,
      status: "open"
    };

    onSaveShift(newShift);
    setIsShiftOpenModalOpen(false);

    // Inject starting drawer balance transaction
    onSaveTransaction({
      type: "in",
      desc: `[رصيد افتتاحي للدرج] تفعيل الوردية النشطة`,
      amount: startingValue,
      date: new Date().toISOString().slice(0, 10),
      paymentMethod: "cash",
      isBank: false,
      cashier: cashierName,
      shiftId: newShift.id
    });
  };

  // Handle blind close submission
  const handleBlindCloseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShift || !activeShiftFinance || !onUpdateShift) return;

    const counted = parseFloat(blindCountedCash);
    if (isNaN(counted) || counted < 0) {
      alert("الرجاء إدخال رصيد درج كاشير معدود دقيق!");
      return;
    }

    const expected = activeShiftFinance.expected;
    const discrepancy = counted - expected; // positive is excess, negative is deficit

    // Complete active shift object with closing statistics
    const updatedShift: Shift = {
      ...activeShift,
      isOpen: false,
      status: "closed",
      closeTime: new Date().toISOString(),
      expectedCash: expected,
      countedCash: counted,
      discrepancy: discrepancy
    };

    onUpdateShift(updatedShift);
    setIsBlindCloseModalOpen(false);
    setSelectedZShift(updatedShift);
    setIsZReportModalOpen(true);

    // Reset blind input
    setBlindCountedCash("");
  };

  const handlePrintZReport = () => {
    window.print();
  };

  const handleAddCustomCategoryPrice = (categoryName: string) => {
    const priceValue = parseFloat(customCategoryPrice);
    if (isNaN(priceValue) || priceValue <= 0) {
      alert(currentLang === "ar" ? "الرجاء إدخال سعر صحيح أكبر من الصفر!" : "Please enter a valid price greater than zero!");
      return;
    }

    if (onAddCustomItem) {
      const customName = currentLang === "ar" 
        ? `مبيعات قسم ${categoryName}`
        : `${categoryName} Department Sale`;
      onAddCustomItem(customName, priceValue, categoryName);
      setCustomCategoryPrice("");
      playBeep();
    }
  };

  // Shared AudioContext for zero-delay cashier sound effects
  const sharedPosAudioRef = useRef<AudioContext | null>(null);

  const playBeep = () => {
    try {
      if (!sharedPosAudioRef.current) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          sharedPosAudioRef.current = new AudioContextClass();
        }
      }
      const audioCtx = sharedPosAudioRef.current;
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); 
      gainNode.gain.setValueAtTime(0.12, audioCtx.currentTime);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.1);
    } catch (e) {
      console.warn("Web Audio Context blocked/unsupported", e);
    }
  };

  const stopCameraScanner = async (scannerRef: React.MutableRefObject<Html5Qrcode | null>) => {
    const instance = scannerRef.current;
    if (!instance) return;
    scannerRef.current = null;
    try {
      const state = instance.getState();
      if (state === 2 || state === 3) {
        await instance.stop();
      }
    } catch (err) {
      console.warn("Failed to stop scanner gracefully", err);
    }
    try {
      instance.clear();
    } catch (err) {
      console.warn("Failed to clear scanner gracefully", err);
    }
  };

  const handleBarcodeScanned = (barcodeText: string, isFromCamera: boolean = false) => {
    const cleanBarcode = normalizeBarcode(barcodeText);
    if (!cleanBarcode) return;

    if (isFromCamera) {
      const now = Date.now();
      if (cleanBarcode === lastCameraBarcodeRef.current && now - lastCameraScanTimeRef.current < 1200) {
        return;
      }
      lastCameraScanTimeRef.current = now;
      lastCameraBarcodeRef.current = cleanBarcode;
    }

    try { if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(35); } catch (_) {}

    // 1. Check for Embedded Weight or Price Scale Barcodes (EAN-13 GS1 standard: 20-29 prefixes)
    const scaleParsed = scaleManager.parseScaleBarcode(cleanBarcode);
    if (scaleParsed && scaleParsed.isScaleBarcode) {
      const plu = scaleParsed.pluCode;
      const scaleProductMatch = products.find(p => 
        !p.is_deleted && (
          (p.scalePlu && p.scalePlu === plu) ||
          (p.barcode && normalizeBarcode(p.barcode) === cleanBarcode) ||
          (p.barcode && normalizeBarcode(p.barcode).endsWith(plu)) ||
          (String(p.id).padStart(5, '0') === plu) ||
          (String(p.id) === String(parseInt(plu, 10)))
        )
      );

      if (scaleProductMatch) {
        if (scaleParsed.type === "weight" && scaleParsed.weightKg > 0) {
          const wKg = scaleParsed.weightKg;
          onAddToInvoice(scaleProductMatch.id, wKg, scaleProductMatch.unit || "kg");
          playBeep();
          setRecentScanned({
            name: `${scaleProductMatch.name} (${wKg.toFixed(3)} ${currentLang === "ar" ? "كجم" : "KG"})`,
            barcode: cleanBarcode,
            time: new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
          });
          return;
        } else if (scaleParsed.type === "price" && scaleParsed.price > 0 && scaleProductMatch.price > 0) {
          // Calculate weight back from embedded price (Weight = Total Price / Unit Price)
          const computedKg = Number((scaleParsed.price / scaleProductMatch.price).toFixed(3));
          onAddToInvoice(scaleProductMatch.id, computedKg, scaleProductMatch.unit || "kg");
          playBeep();
          setRecentScanned({
            name: `${scaleProductMatch.name} (${computedKg.toFixed(3)} ${currentLang === "ar" ? "كجم" : "KG"} - ${scaleParsed.price} ${translatedCurrency})`,
            barcode: cleanBarcode,
            time: new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
          });
          return;
        }
      }
    }

    // 2. Standard Product Barcode Search
    const foundProduct = products.find(p => !p.is_deleted && p.barcode && normalizeBarcode(p.barcode) === cleanBarcode);
    if (foundProduct) {
      const isOos = foundProduct.qty <= 0;
      if (!isOos || allowNegStock) {
        if (foundProduct.isWeighted) {
          setScaleProduct(foundProduct);
          setIsScaleOpen(true);
        } else {
          onAddToInvoice(foundProduct.id);
          playBeep();
        }
        
        // Show scanning confirmation
        setRecentScanned({
          name: foundProduct.name,
          barcode: foundProduct.barcode,
          time: new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
        });
      } else {
        setScanError(`المنتج "${foundProduct.name}" نفذ من المخزن بالكامل!`);
        setTimeout(() => setScanError(null), 3500);
      }
    } else {
      setScanError(`باركود غير مسجل بدليل السلع: ${cleanBarcode}`);
      setTimeout(() => setScanError(null), 3500);
    }
  };

  useEffect(() => {
    let isCancelled = false;

    if (isCameraOpen) {
      const timer = setTimeout(async () => {
        try {
          const container = document.getElementById("reader-container-pos");
          if (!container || isCancelled) return;

          if (qrScannerRef.current) {
            await stopCameraScanner(qrScannerRef);
          }
          container.innerHTML = "";

          const scanner = new Html5Qrcode("reader-container-pos");
          qrScannerRef.current = scanner;

          try {
            await scanner.start(
              { facingMode: "environment" },
              {
                fps: 15,
                qrbox: (width, height) => ({ width: Math.min(width * 0.8, 300), height: Math.min(height * 0.45, 150) })
              },
              (decodedText) => {
                try {
                  handleBarcodeScanned(decodedText, true);
                } catch (e) {
                  console.error("Error processing barcode scan:", e);
                }
              },
              () => {}
            );
            if (!isCancelled) {
              setCameraActive(true);
              setScanError(null);
            }
          } catch (err) {
            console.warn("Back camera blocked, trying front camera...", err);
            if (isCancelled) return;
            await scanner.start(
              { facingMode: "user" },
              {
                fps: 15,
                qrbox: (width, height) => ({ width: Math.min(width * 0.8, 300), height: Math.min(height * 0.45, 150) })
              },
              (decodedText) => {
                try {
                  handleBarcodeScanned(decodedText, true);
                } catch (e) {
                  console.error("Error processing barcode scan:", e);
                }
              },
              () => {}
            );
            if (!isCancelled) {
              setCameraActive(true);
              setScanError(null);
            }
          }
        } catch (e) {
          console.error("All camera accesses failed", e);
          if (!isCancelled) {
            setScanError("خطأ في تشغيل الكاميرا: يرجى إعطاء إذن الكاميرا في المتصفح أو إدخال الكود يدوياً.");
            setCameraActive(false);
          }
        }
      }, 300);

      return () => {
        isCancelled = true;
        clearTimeout(timer);
        stopCameraScanner(qrScannerRef);
        setCameraActive(false);
      };
    } else {
      stopCameraScanner(qrScannerRef);
      setCameraActive(false);
    }
  }, [isCameraOpen]);

  const stopScanner = () => {
    stopCameraScanner(qrScannerRef);
    setCameraActive(false);
  };

  const handleSuspendSubmit = () => {
    if (invoice.length === 0) {
      alert("⚠️ لا توجد منتجات لتعليق الفاتورة!");
      return;
    }
    onSuspendInvoice(customerName || "فاتورة معلقة", discountInput, extraInput, customerVat, customerOrg);
    setCustomerName("");
    setCustomerVat("");
    setCustomerOrg("");
    setDiscountInput(0);
    setExtraInput(0);
  };

  const handlePreviewSubmit = () => {
    if (invoice.length === 0) {
      alert("⚠️ السلة فارغة لمعاينتها!");
      return;
    }
    const paidVal = parseFloat(paidAmountInput);
    const paidAmount = isNaN(paidVal) ? undefined : paidVal;
    const changeAmount = paidAmount !== undefined ? Math.max(0, paidAmount - totals.total) : undefined;

    onPrintPreview(customerName || "مسودة معاينة", discountInput, extraInput, customerVat, customerOrg, paidAmount, changeAmount);
  };

  const handleDirectPrint = () => {
    if (invoice.length === 0) {
      alert(currentLang === "ar" ? "⚠️ السلة فارغة للطباعة!" : "⚠️ Cart is empty!");
      return;
    }
    handlePreviewSubmit();
  };

  return (
    <div className="flex flex-col md:flex-row select-none w-full h-auto md:h-full overflow-y-auto">
      
      {/* Mobile-only tab switcher bar */}
      <div className="flex md:hidden bg-bg-void border-b border-slate-200 p-2 gap-2 shrink-0">
        <button 
          onClick={() => setMobileTab("products")}
          className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
            mobileTab === "products" 
              ? "bg-brand-primary text-slate-800 shadow" 
              : "bg-slate-50 hover:bg-slate-500 text-slate-600"
          }`}
        >
          📦 قائمة المنتجات
        </button>
        <button 
          onClick={() => setMobileTab("cart")}
          className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all relative flex items-center justify-center gap-1.5 ${
            mobileTab === "cart" 
              ? "bg-brand-primary text-slate-800 shadow" 
              : "bg-slate-50 hover:bg-slate-500 text-slate-600"
          }`}
        >
          🛒 السلة ومجموع الحساب
          {invoice.length > 0 && (
            <span className="absolute top-1.5 left-2 bg-brand-coral text-slate-800 text-[9px] font-black rounded-full w-5 h-5 flex items-center justify-center animate-bounce">
              {invoice.reduce((acc, current) => acc + current.qty, 0)}
            </span>
          )}
        </button>
      </div>

      {/* Products catalog shelf (LEFT side on Arabic direction right) */}
      <div className={`${mobileTab === "products" ? "flex" : "hidden md:flex"} flex-grow flex flex-col p-3 sm:p-4 space-y-3 min-w-0 h-auto md:h-full overflow-y-auto`}>
        



        
        {/* Search & layout controllers bar */}
        <div className="flex flex-col gap-1.5 w-full">
          <div className="flex flex-wrap sm:flex-nowrap gap-2 items-center w-full">
            {onToggleSidebar && (
              <button
                onClick={onToggleSidebar}
                className="hidden lg:flex items-center gap-1.5 px-3 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-800 rounded-2xl text-xs font-black transition-all cursor-pointer shadow-sm shrink-0"
                title={sidebarCollapsed ? (currentLang === "ar" ? "توسيع القائمة الجانبية" : "Expand Sidebar") : (currentLang === "ar" ? "طي القائمة الجانبية لتوسيع الشاشة" : "Collapse Sidebar")}
              >
                {sidebarCollapsed ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
                
              </button>
            )}

            {/* Camera Barcode Scanner Compact Icon Badge */}
            <button
              type="button"
              onClick={() => setIsCameraOpen(!isCameraOpen)}
              className={`p-3 border rounded-xl transition-all cursor-pointer shrink-0 flex items-center justify-center ${
                isCameraOpen 
                  ? "bg-orange-600 border-orange-500 text-white shadow-orange-500/30" 
                  : "bg-white hover:bg-slate-50 text-slate-600 border-slate-200"
              }`}
              title={currentLang === "ar" ? "مسح الباركود بكاميرا الجهاز" : "Scan barcode with camera"}
            >
              <Camera size={17} />
            </button>

            <div className="relative flex-grow">
              <input
                ref={searchInputRef}
                autoFocus
                type="text"
                placeholder={posLocalT.searchBarcode[currentLang]}
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full bg-white border border-slate-200 px-4 py-3.5 rounded-xl pr-10 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15 placeholder-slate-400 font-medium text-slate-800 shadow-inner"
              />
              <Search size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-600" />
            </div>

            <div className="flex bg-bg-card border border-slate-500 p-1 rounded-xl shrink-0">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-lg ${viewMode === "grid" ? "bg-bg-card-hover text-brand-primary" : "text-slate-500"}`}
                title={posLocalT.viewGridLabel[currentLang]}
              >
                <Grid size={15} />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 rounded-lg ${viewMode === "list" ? "bg-bg-card-hover text-brand-primary" : "text-slate-500"}`}
                title={posLocalT.viewListLabel[currentLang]}
              >
                <List size={15} />
              </button>
            </div>
          </div>
          <div className="hidden items-center justify-between text-[10px] text-slate-600 font-mono px-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-slate-50 border border-slate-200 text-amber-400 px-1.5 py-0.5 rounded font-bold">F12 / Space</span>
              <span className="text-slate-600 font-sans">{currentLang === "ar" ? "إتمام البيع والدفع" : "Quick Checkout"}</span>
              <span className="text-neutral-600">·</span>
              <span className="bg-slate-50 border border-slate-200 text-teal-400 px-1.5 py-0.5 rounded font-bold">F2</span>
              <span className="text-slate-600 font-sans">{currentLang === "ar" ? "التركيز على البحث" : "Focus Search"}</span>
              <span className="text-neutral-600">·</span>
              <span className="bg-slate-50 border border-slate-200 text-rose-400 px-1.5 py-0.5 rounded font-bold">F3</span>
              <span className="text-slate-600 font-sans">{currentLang === "ar" ? "تفريغ السلة" : "Clear Cart"}</span>
            </div>
            <div className="hidden sm:block text-slate-500 font-sans">
              {posLocalT.kbHint[currentLang]}
            </div>
          </div>
        </div>

        {/* Interactive Camera Barcode Scanner Panel */}
        {isCameraOpen && (
          <div className="bg-bg-card border-2 border-purple-500/20 rounded-2xl p-4 flex flex-col items-center relative overflow-hidden shadow-lg shadow-purple-900/10">
            {/* Title / Header */}
            <div className="flex justify-between items-center w-full mb-3 pb-2 border-b border-slate-200">
              <div className="flex items-center gap-2 text-purple-400">
                <Camera size={15} className="animate-pulse" />
                <span className="text-xs font-black">قارئ الباركود بالكاميرا (تلقائي)</span>
              </div>
              <button
                onClick={() => setIsCameraOpen(false)}
                className="text-slate-500 hover:text-slate-800 bg-white px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-all border border-slate-200"
              >
                إغلاق الكاميرا ✕
              </button>
            </div>

            {/* Camera Viewport Wrapper */}
            <div className="relative w-full max-w-sm aspect-[4/3] bg-black rounded-xl overflow-hidden border border-slate-200 flex flex-col justify-center items-center">
              {/* HTML5 QR Code Mount Element */}
              <div id="reader-container-pos" className="w-full h-full" />

              {/* Holographic scanning target guide overlay */}
              {cameraActive && (
                <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                  {/* Glowing Laser line */}
                  <div className="w-[85%] h-0.5 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)] animate-pulse" />
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[75%] h-24 border-2 border-dashed border-purple-500/50 rounded flex items-center justify-center">
                    <span className="text-[9px] text-purple-400 font-bold bg-white px-2 py-0.5 rounded shadow-sm">
                      وجّه الباركود هنا داخل المربع
                    </span>
                  </div>
                </div>
              )}

              {/* Loader/Placeholder prior to camera stream onset */}
              {!cameraActive && !scanError && (
                <div className="absolute inset-0 bg-white flex flex-col items-center justify-center text-center p-4">
                  <div className="w-8 h-8 rounded-full border-4 border-purple-600/30 border-t-purple-500 animate-spin mb-3" />
                  <p className="text-[10px] text-slate-600 font-bold font-mono">جاري تشغيل عدسة الكاميرا...</p>
                  <p className="text-[8px] text-neutral-600 mt-1 max-w-xs leading-normal">
                    قد يظهر تنبيه لطلب صلاحية الكاميرا بالجهاز للتعرف الآمن على الصور.
                  </p>
                </div>
              )}

              {/* Connection or permission error panel */}
              {scanError && (
                <div className="absolute inset-0 bg-white flex flex-col items-center justify-center text-center p-4">
                  <span className="text-2xl mb-2">⚠️</span>
                  <p className="text-[10.5px] text-brand-coral font-bold leading-relaxed">{scanError}</p>
                  <button
                    onClick={() => {
                      setScanError(null);
                      setIsCameraOpen(false);
                      setTimeout(() => setIsCameraOpen(true), 200);
                    }}
                    className="mt-3 px-3 py-1.5 bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-800 font-bold rounded-lg text-[9px] cursor-pointer"
                  >
                    إعادة محاولة الاتصال
                  </button>
                </div>
              )}
            </div>

            {/* Manual Barcode fallback input */}
            <div className="w-full mt-3 p-2 bg-neutral-50/80 border border-neutral-200 rounded-xl flex items-center justify-between gap-2 max-w-sm">
              <input
                type="text"
                placeholder="أدخل كود السلعة يدوياً (مثال: 100001)..."
                className="flex-1 px-3 py-1.5 text-xs bg-white border border-neutral-300 rounded-lg text-neutral-800 font-mono outline-none focus:border-brand-primary"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                     const b = e.currentTarget.value.trim();
                     if (b) {
                       handleBarcodeScanned(b);
                       e.currentTarget.value = "";
                     }
                  }
                }}
              />
              <button
                type="button"
                onClick={(e) => {
                  const input = e.currentTarget.parentElement?.querySelector("input");
                  if (input && input.value) {
                     handleBarcodeScanned(input.value.trim());
                     input.value = "";
                  }
                }}
                className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-[10px] font-black cursor-pointer"
              >
                إضافة
              </button>
            </div>

            {/* Live feedback of recently scanned invoice item */}
            {recentScanned && (
              <div className="mt-3 bg-brand-emerald/10 border border-brand-emerald/30 rounded-xl p-2 w-full max-w-sm flex items-center justify-between animate-fade-in">
                <div className="flex items-center gap-2">
                  <span className="text-xs">🔊</span>
                  <div className="text-right">
                    <div className="text-[9px] text-slate-500 font-bold">تم الإضافة تلقائياً للسلة:</div>
                    <div className="text-xs font-black text-slate-800">{recentScanned.name}</div>
                  </div>
                </div>
                <div className="text-[9px] font-mono text-brand-emerald font-bold bg-brand-emerald/10 px-1.5 py-0.5 rounded-md">{recentScanned.time}</div>
              </div>
            )}

            <div className="text-[9px] text-slate-500 mt-2 text-center w-full max-w-sm">
              💡 معلومة: يدعم النظام مسح الباركود الخارجي للأجهزة المدمجة (Plug & Play) مباشرة كذلك دون النقر على الكاميرا.
            </div>
          </div>
        )}

        {/* Categories Bar */}
        <div className="flex items-center gap-2">
          <div className="flex gap-2 overflow-x-auto no-scrollbar flex-1 min-w-0 py-0.5">
            {categories.map((cat) => {
              const isActive = cat === activeCategory;
              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`py-2 px-4 rounded-full text-xs font-bold transition-colors border whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "bg-teal-600 border-teal-600 text-white"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {getTranslatedCategory(cat, currentLang)}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setShowFreePrice(!showFreePrice)}
            className={`shrink-0 flex items-center gap-1.5 py-2 px-3.5 rounded-full text-xs font-bold border cursor-pointer transition-colors ${showFreePrice ? "bg-slate-800 border-slate-800 text-white" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}
            title={currentLang === "ar" ? "إضافة صنف بسعر حر" : "Open price item"}
          >
            <Plus size={13} />
            <span>{currentLang === "ar" ? "سعر حر" : "Open price"}</span>
          </button>
        </div>

        {/* Quick free-pricing per category */}
        {showFreePrice && (
        <div className="bg-gradient-to-r from-emerald-50 via-teal-50/60 to-white border border-emerald-200/90 p-3.5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3.5 shrink-0 select-none text-right animate-fade-in shadow-xs">
          <div className="flex items-center gap-2.5 text-slate-800">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-700 shrink-0 shadow-xs">
              <Zap size={16} />
            </div>
            <div>
              <div className="text-[11px] font-black text-emerald-950 flex items-center gap-1.5">
                <span>{currentLang === "ar" ? "إضافة منتج بسعر حر (مباشرة لقسم الفاتورة)" : "Add Product with Free Price"}</span>
              </div>
              <div className="text-[9px] text-slate-600 mt-0.5 font-bold">
                {currentLang === "ar" 
                  ? "أدخل السعر المطلوب، ثم اضغط على اسم القسم لإضافته الفورية بمسودة الفاتورة" 
                  : "Enter arbitrary price, then click category name to instantly add custom item to receipt"}
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2 flex-wrap md:flex-nowrap">
            <div className="relative w-full md:w-32 shrink-0">
              <input
                type="number"
                step="any"
                min="0.01"
                placeholder="0.00"
                value={customCategoryPrice}
                onChange={(e) => setCustomCategoryPrice(e.target.value)}
                className="w-full text-center bg-white border-2 border-emerald-400 focus:border-emerald-600 rounded-xl px-2 py-1.5 text-xs font-black text-emerald-950 font-mono outline-none shadow-xs"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[9px] text-emerald-700 font-extrabold">{translatedCurrency}</span>
            </div>
            
            <div className="flex gap-1.5 overflow-x-auto max-w-full md:max-w-[280px] lg:max-w-xs xl:max-w-md no-scrollbar">
              {categories.filter(c => c !== "الكل").map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleAddCustomCategoryPrice(cat)}
                  className="px-3 py-1.5 bg-white hover:bg-emerald-100 border border-slate-300 hover:border-emerald-500 text-slate-800 hover:text-emerald-900 rounded-xl text-[10px] font-extrabold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 group shadow-2xs"
                >
                  <span className="text-emerald-600 group-hover:scale-110 transition-transform">{getCategoryIcon(cat, "w-3 h-3")}</span>
                  <span>{getTranslatedCategory(cat, currentLang)}</span>
                  <Plus className="w-3 h-3 text-emerald-600 font-bold" />
                </button>
              ))}
            </div>
          </div>
        </div>

        )}

        {/* Shelf display container */}
        <div className="flex-grow md:overflow-y-auto overflow-visible">
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center h-full">
              <span className="text-5xl block mb-3 opacity-30">📦</span>
              <h4 className="font-extrabold text-sm text-slate-600">لا توجد منتجات مطابقة في المعرض</h4>
              <p className="text-[11px] text-slate-500 mt-1 max-w-xs">
                {activeProducts.length === 0 
                  ? "المستودع خالي تماماً! يرجى إضافة المنتجات أولاً من قسم المخازن للبدء بالبيع." 
                  : "جرب مراجعة فئات التصنيفات الأخرى أو كلمة البحث."}
              </p>
            </div>
          ) : viewMode === "grid" ? (
            /* Grid layout - Light and Crisp cards */
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {visibleProducts.map((p, index) => {
                const stock = p.qty;
                const isOos = stock <= 0;
                const isLow = stock > 0 && stock <= (p.minQty || 5);
                const isHighlighted = highlightedIndex === index;

                const expiryInfo = getExpiryStatus(p);
                const isExpired = expiryInfo?.status === "expired";
                const isExpiringSoon = expiryInfo?.status === "warning";
                const offerInfo = getActiveProductOffer(p, offers);
                
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      if (isExpired) {
                        const confirmAdd = confirm(
                          currentLang === "ar" 
                            ? `⚠️ تنبيه: هذا المنتج (${p.name}) منتهي الصلاحية! هل تريد بالتأكيد إضافته للفاتورة؟` 
                            : `⚠️ Warning: This product (${p.name}) has expired! Are you sure you want to add it to the invoice?`
                        );
                        if (!confirmAdd) return;
                      }
                      try { if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(25); } catch (_) {}
                      if (p.isWeighted) {
                        setScaleProduct(p);
                        setIsScaleOpen(true);
                        setHighlightedIndex(index);
                        return;
                      }
                      onAddToInvoice(p.id);
                      setHighlightedIndex(index);
                    }}
                    disabled={isOos && !allowNegStock}
                    className={`relative bg-white hover:bg-slate-50 border p-3 rounded-2xl flex flex-col items-center justify-between text-center gap-1.5 transition-all cursor-pointer group hover:border-emerald-500 active:scale-95 touch-manipulation select-none shadow-xs hover:shadow-md ${
                      isHighlighted 
                        ? "ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50/50 scale-102 shadow-lg shadow-emerald-500/15" 
                        : "border-slate-200/90 hover:border-emerald-400"
                    } ${
                      isOos && !allowNegStock ? "opacity-35 cursor-not-allowed filter grayscale" : ""
                    }`}
                  >
                    {/* Active Promotional Offer Tag */}
                    {offerInfo.hasOffer && (
                      <div className="absolute top-2 left-2 flex items-center z-5">
                        <span className="bg-gradient-to-r from-amber-500 to-rose-500 text-white border border-amber-300 px-1.5 py-0.5 rounded-md text-[8.5px] font-black flex items-center gap-0.5 shadow-xs">
                          <Zap className="w-2.5 h-2.5 fill-current" />
                          <span>{offerInfo.activeOffer?.type === "percentage" ? `-%${offerInfo.activeOffer.discountValue}` : "عرض"}</span>
                        </span>
                      </div>
                    )}

                    {/* Category distinct badge with vibrant department color */}
                    <div className="absolute top-2 right-2 flex items-center gap-1 max-w-[85%] z-5">
                      {p.isWeighted ? (
                        <span className="bg-amber-100 text-amber-950 border border-amber-300 px-1.5 py-0.5 rounded-md text-[8.5px] font-black flex items-center gap-0.5 shadow-2xs">
                          <Scale className="w-2.5 h-2.5 text-amber-700" />
                          <span>{currentLang === "ar" ? "ميزان" : "Scale"}</span>
                        </span>
                      ) : (
                        <span className={`px-1.5 py-0.5 rounded-md text-[8.5px] font-black hidden items-center gap-1 border shadow-2xs truncate ${getCategoryColorTheme(p.category).badgeBg}`}>
                          <span>{getCategoryIcon(p.category, "w-2.5 h-2.5")}</span>
                          <span className="truncate max-w-[70px]">{getTranslatedCategory(p.category, currentLang)}</span>
                        </span>
                      )}
                    </div>

                    {/* Ring stock visual indicators with clean light frame */}
                    <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-3xl relative select-none overflow-hidden mt-1">

                      {p.emoji && (p.emoji.startsWith("http") || p.emoji.startsWith("/") || p.emoji.startsWith("data:") || p.emoji.includes(".") || p.emoji.includes("static/")) ? (
                        <img src={p.emoji} alt={p.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        p.emoji || "📦"
                      )}

                      {isExpired && (
                        <div className="absolute inset-0 bg-rose-600/90 flex items-center justify-center text-[10px] font-black text-white px-1 leading-none">
                          {currentLang === "ar" ? "منتهي" : "EXP"}
                        </div>
                      )}
                    </div>

                    <div className="text-xs sm:text-sm font-black text-black group-hover:text-emerald-800 transition-colors truncate w-full px-1 text-center" style={{ color: "#000000" }}>
                      {p.name}
                    </div>

                    <div className="text-xs sm:text-sm font-black font-mono flex items-center gap-1 justify-center text-teal-800 px-2 py-0.5 w-full">
                      {offerInfo.hasOffer ? (
                        <div className="flex items-center gap-1.5 justify-center">
                          <span className="text-[10px] text-slate-600 line-through font-semibold">{p.price.toFixed(2)}</span>
                          <span className="font-black text-rose-600">{offerInfo.offerPrice.toFixed(2)}</span>
                          <span className="text-[10px] text-rose-600 font-black">{translatedCurrency}</span>
                        </div>
                      ) : (
                        <>
                          <span className="font-black">{p.price.toFixed(2)}</span>
                          <span className="text-[10px] text-emerald-800 font-black">{translatedCurrency}</span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-col items-center gap-1 w-full">
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        isOos 
                          ? "bg-rose-100 text-rose-800 border border-rose-200" 
                          : isLow 
                            ? "bg-amber-100 text-amber-900 border border-amber-300 font-black" 
                            : "bg-slate-100 text-slate-800 border border-slate-200"
                      }`}>
                        <Boxes className="w-2.5 h-2.5" />
                        <span>
                          {isOos 
                            ? (currentLang === "ar" ? "نفد" : "OOS") 
                            : isLow 
                              ? (currentLang === "ar" ? `تنبيه ${stock}` : `Low ${stock}`) 
                              : (currentLang === "ar" ? `${stock} قطعة` : `${stock} pcs`)}
                        </span>
                      </span>

                      {isExpiringSoon && (
                        <span className="text-[9px] font-black text-amber-900 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded flex items-center gap-1">
                          <AlertTriangle className="w-2.5 h-2.5 text-amber-700" />
                          <span>{currentLang === "ar" ? "قرب انتهاء الصلاحية" : "Expiring soon"}</span>
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
              {moreButton}
            </div>
          ) : (
            /* List layout - Light and Crisp */
            <div className="flex flex-col gap-2">
              {visibleProducts.map((p, index) => {
                const stock = p.qty;
                const isOos = stock <= 0;
                const isLow = stock > 0 && stock <= (p.minQty || 5);
                const isHighlighted = highlightedIndex === index;

                const expiryInfo = getExpiryStatus(p);
                const isExpired = expiryInfo?.status === "expired";
                const isExpiringSoon = expiryInfo?.status === "warning";
                const offerInfo = getActiveProductOffer(p, offers);

                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      if (isExpired) {
                        const confirmAdd = confirm(
                          currentLang === "ar" 
                            ? `⚠️ تنبيه: هذا المنتج (${p.name}) منتهي الصلاحية! هل تريد بالتأكيد إضافته للفاتورة؟` 
                            : `⚠️ Warning: This product (${p.name}) has expired! Are you sure you want to add it to the invoice?`
                        );
                        if (!confirmAdd) return;
                      }
                      try { if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(25); } catch (_) {}
                      if (p.isWeighted) {
                        setScaleProduct(p);
                        setIsScaleOpen(true);
                        setHighlightedIndex(index);
                        return;
                      }
                      onAddToInvoice(p.id);
                      setHighlightedIndex(index);
                    }}
                    disabled={isOos && !allowNegStock}
                    className={`bg-white hover:bg-slate-50 border p-3 rounded-xl flex items-center gap-4 transition-all text-right w-full cursor-pointer active:scale-98 touch-manipulation select-none shadow-xs ${
                      isHighlighted 
                        ? "ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50/40 scale-102 shadow-md shadow-emerald-500/10" 
                        : "border-slate-200/90 hover:border-emerald-400"
                    } ${
                      isOos && !allowNegStock ? "opacity-35 cursor-not-allowed" : ""
                    }`}
                  >
                    <span className="text-2xl bg-slate-50 border border-slate-200 w-10 h-10 rounded-lg flex items-center justify-center shrink-0 overflow-hidden relative shadow-2xs">
                      {p.emoji && (p.emoji.startsWith("http") || p.emoji.startsWith("/") || p.emoji.startsWith("data:") || p.emoji.includes(".") || p.emoji.includes("static/")) ? (
                        <img src={p.emoji} alt={p.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        p.emoji || "📦"
                      )}

                      {isExpired && (
                        <div className="absolute inset-0 bg-rose-600/90 flex items-center justify-center text-[8px] font-black text-white px-0.5 leading-none">
                          {currentLang === "ar" ? "منتهي" : "EXP"}
                        </div>
                      )}
                    </span>
                    <div className="flex-grow min-w-0">
                      <div className="text-sm font-black text-black truncate flex items-center gap-1.5" style={{ color: "#000000" }}>
                        <span className="group-hover:text-emerald-800 transition-colors" style={{ color: "#000000" }}>{p.name}</span>
                        {offerInfo.hasOffer && (
                          <span className="bg-gradient-to-r from-amber-500 to-rose-500 text-white border border-amber-300 text-[8.5px] font-black px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shadow-2xs">
                            <Zap className="w-2.5 h-2.5 fill-current" />
                            <span>{offerInfo.activeOffer?.type === "percentage" ? `خصم ${offerInfo.activeOffer.discountValue}%` : "عرض خاص"}</span>
                          </span>
                        )}
                        {p.isWeighted && (
                          <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[9px] font-black px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                            <Scale className="w-2.5 h-2.5 text-amber-700" />
                            <span>{currentLang === "ar" ? "بالكيلو" : "Per KG"}</span>
                          </span>
                        )}
                        {isExpired && (
                          <span className="text-[9px] font-black text-rose-800 bg-rose-100 px-1 py-0.5 rounded border border-rose-200">
                            {currentLang === "ar" ? "منتهي" : "Expired"}
                          </span>
                        )}
                        {isExpiringSoon && (
                          <span className="text-[9px] font-black text-amber-900 bg-amber-100 px-1 py-0.5 rounded border border-amber-200">
                            ⏳ {currentLang === "ar" ? "ينتهي قريباً" : "Expiring soon"}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-700 font-bold mt-0.5" style={{ color: "#334155" }}>
                        {getTranslatedCategory(p.category, currentLang)} {p.barcode ? `· ${currentLang === "ar" ? "باركود" : "Barcode"} ${p.barcode}` : ""}
                      </div>
                    </div>
                    <span className={`text-[10px] font-black px-2.5 py-0.5 rounded ${
                      isOos ? "bg-rose-100 text-rose-800 border border-rose-200" : isLow ? "bg-amber-100 text-amber-900 border border-amber-300" : "bg-slate-100 text-slate-800 border border-slate-200"
                    }`}>
                      {isOos 
                        ? (currentLang === "ar" ? "نفد" : "OOS") 
                        : (currentLang === "ar" ? `${stock} متوفر` : `${stock} available`)}
                    </span>
                    {offerInfo.hasOffer ? (
                      <div className="flex flex-col items-end shrink-0">
                        <span className="text-[10px] text-slate-600 line-through font-semibold font-mono">{p.price.toFixed(2)}</span>
                        <span className="text-sm font-black text-rose-700 shrink-0 ltr font-mono bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-300 shadow-2xs">
                          {offerInfo.offerPrice.toFixed(2)} {translatedCurrency}
                        </span>
                      </div>
                    ) : (
                      <span className="text-sm font-black text-emerald-900 shrink-0 ltr font-mono bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-300 shadow-2xs">
                        {p.price.toFixed(2)} {translatedCurrency}
                      </span>
                    )}
                  </button>
                );
              })}
              {moreButton}
            </div>
          )}
        </div>
      </div>

      {/* Cashier Sidebar active cart (RIGHT side on Arabic direction right) */}
      <div className={`${mobileTab === "cart" ? "flex" : "hidden md:flex"} w-full md:w-72 lg:w-80 bg-bg-void border-r border-slate-200 shrink-0 h-full flex flex-col overflow-y-auto`}>
        
        {/* Cart Header */}
        <div className="p-3.5 border-b border-slate-200 flex justify-between items-center bg-white shrink-0">
          <span className="font-extrabold text-xs flex items-center gap-2 text-brand-primary">
            <ShoppingCart size={15} />
            <span>{posLocalT.currentDraft[currentLang]}</span>
            {invoice.length > 0 && (
              <span className="bg-brand-primary/20 text-brand-primary text-[10px] px-1.5 py-0.5 rounded-full font-mono">
                {invoice.reduce((sum, item) => sum + item.qty, 0)}
              </span>
            )}
          </span>
          {invoice.length > 0 && (
            <button
              onClick={() => {
                onClearInvoice();
                focusSearchInput();
              }}
              className="flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 px-2 py-1 rounded-lg transition-all cursor-pointer font-bold"
              title={posLocalT.clearCart[currentLang]}
            >
              <Trash2 size={13} />
              <span>{currentLang === "ar" ? "مسح السلة" : "Clear"}</span>
              <span className="text-[9px] opacity-70 bg-rose-500/20 px-1 rounded">F3</span>
            </button>
          )}
        </div>

        {/* Customer toggle */}
        <button type="button" onClick={() => setShowCustomer(!showCustomer)} className="px-3.5 py-2.5 border-b border-slate-200 bg-white shrink-0 flex items-center justify-between text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer">
          <span className="flex items-center gap-2"><User size={14} />{customerName ? customerName : (currentLang === "ar" ? "إضافة عميل (اختياري)" : "Add customer (optional)")}</span>
          <ChevronRight size={14} className={`transition-transform ${showCustomer ? "rotate-90" : "-rotate-90"}`} />
        </button>
        {showCustomer && (
        <div className="p-3 border-b border-slate-200 bg-white shrink-0 font-bold space-y-2">
          {/* Customer Name & Autocomplete */}
          <div className="relative">
            <User className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            <input
              type="text"
              placeholder={posLocalT.customerPlaceholder[currentLang]}
              value={customerName}
              onFocus={() => setShowCustomerSuggestions(true)}
              onChange={(e) => {
                setCustomerName(e.target.value);
                setShowCustomerSuggestions(true);
              }}
              className="w-full bg-bg-input border border-slate-300 pr-8 pl-3 py-1.5 rounded-xl text-[11px] font-bold text-slate-800 focus:outline-none focus:border-orange-500 placeholder-slate-400"
            />
          </div>

          {/* Customer Phone (WhatsApp / Marketing Auto-Save) */}
          <div className="relative">
            <Phone className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-emerald-400" />
            <input
              type="tel"
              placeholder={currentLang === "ar" ? "رقم جوال العميل (واتساب / حفظ للعروض)..." : "Customer phone (WhatsApp/Offers)..."}
              value={customerPhone}
              dir="ltr"
              onFocus={() => setShowCustomerSuggestions(true)}
              onChange={(e) => {
                setCustomerPhone(e.target.value);
                setShowCustomerSuggestions(true);
              }}
              className="w-full bg-bg-input border border-slate-300 pr-8 pl-3 py-1.5 rounded-xl text-[11px] font-bold text-emerald-700 font-mono focus:outline-none focus:border-emerald-500 placeholder-slate-400 text-right"
            />

            {/* Quick Autocomplete Suggestions Dropdown */}
            {showCustomerSuggestions && customerSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-emerald-500/40 rounded-xl shadow-2xl z-50 overflow-hidden text-right">
                <div className="p-1.5 bg-emerald-500/10 border-b border-emerald-500/20 text-[9px] text-emerald-400 flex items-center justify-between font-black">
                  <span>⚡ عملاء مسجلين سابقاً (اختر للتعبئة التلقائية)</span>
                  <button 
                    type="button" 
                    onClick={() => setShowCustomerSuggestions(false)}
                    className="text-slate-600 hover:text-slate-800"
                  >
                    ✕
                  </button>
                </div>
                {customerSuggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setCustomerName(s.name);
                      setCustomerPhone(s.phone);
                      if (s.vatNumber) setCustomerVat(s.vatNumber);
                      if (s.orgName) setCustomerOrg(s.orgName);
                      setShowCustomerSuggestions(false);
                    }}
                    className="w-full p-2 hover:bg-emerald-500/15 border-b border-slate-200 last:border-0 flex items-center justify-between text-[11px] text-slate-700 transition-colors cursor-pointer text-right"
                  >
                    <div>
                      <span className="font-extrabold text-slate-800 block">{s.name}</span>
                      <span className="text-[10px] text-emerald-700 font-mono ltr">{s.phone}</span>
                    </div>
                    <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">
                      {s.totalOrders} فواتير
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <Building2 className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-500" />
              <input
                type="text"
                placeholder={posLocalT.customerOrgPlaceholder[currentLang]}
                value={customerOrg}
                onChange={(e) => setCustomerOrg(e.target.value)}
                className="w-full bg-bg-input border border-slate-300 pr-7 pl-2 py-1.5 rounded-lg text-[10px] font-bold text-slate-800 focus:outline-none focus:border-orange-500 placeholder-slate-400"
              />
            </div>
            <div className="relative">
              <FileText className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-500" />
              <input
                type="text"
                placeholder={posLocalT.customerVatPlaceholder[currentLang]}
                value={customerVat}
                onChange={(e) => setCustomerVat(e.target.value)}
                className="w-full bg-bg-input border border-slate-300 pr-7 pl-2 py-1.5 rounded-lg text-[10px] font-bold text-slate-800 focus:outline-none focus:border-orange-500 placeholder-slate-400"
              />
            </div>
          </div>
          {(matchedCustomer || custBalance > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-black" data-cust-info>
              {controls.loyalty.enabled && matchedCustomer && (
                <span className="bg-amber-50 text-amber-700 border border-amber-200 rounded-lg px-2 py-1">⭐ {custPoints} {currentLang === "ar" ? "نقطة" : "pts"} = {Math.round(custPoints * controls.loyalty.pointValue * 100) / 100} {currency}</span>
              )}
              {canRedeem && invoice.length > 0 && (
                <button type="button" onClick={() => setUseRedeem(!useRedeem)} className={`rounded-lg px-2 py-1 border cursor-pointer ${useRedeem ? "bg-amber-500 text-white border-amber-500" : "bg-white text-amber-700 border-amber-300"}`}>
                  {useRedeem ? (currentLang === "ar" ? `✓ استبدال ${redeem.points} نقطة (-${redeem.value})` : `✓ Redeem ${redeem.points} pts`) : (currentLang === "ar" ? "استبدال النقاط" : "Redeem points")}
                </button>
              )}
              {custBalance > 0 && (
                <span className="bg-red-50 text-red-700 border border-red-200 rounded-lg px-2 py-1">{currentLang === "ar" ? "عليه آجل" : "Owes"}: {custBalance} {currency}{creditLimit > 0 ? ` / ${creditLimit}` : ""}</span>
              )}
            </div>
          )}
        </div>

        )}

        {/* Invoice selection elements scroll */}
        <div className="flex-grow overflow-y-auto md:max-h-none max-h-[360px] p-3 space-y-2">
          {invoice.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center h-full text-slate-500">
              <span className="text-3xl block mb-2 opacity-20">🛒</span>
              <span className="text-[10px] font-bold leading-normal">{posLocalT.emptyCart[currentLang]}</span>
            </div>
          ) : (
            invoice.map((item, index) => {
              const lineTotal = item.price * item.qty;
              const formattedQty = item.isWeighted 
                ? (item.qty % 1 === 0 ? item.qty.toFixed(0) : item.qty.toFixed(3).replace(/\.?0+$/, ''))
                : String(item.qty);

              return (
                <div 
                  key={index}
                  className="flex items-center gap-2 bg-white border border-slate-200 p-2.5 rounded-xl text-slate-800 shadow-xs"
                >
                  <span className="text-xl bg-slate-50 border border-slate-200 w-7 h-7 rounded flex items-center justify-center shrink-0 overflow-hidden">
                    {item.emoji && (item.emoji.startsWith("http") || item.emoji.startsWith("/") || item.emoji.startsWith("data:") || item.emoji.includes(".") || item.emoji.includes("static/")) ? (
                      <img src={item.emoji} alt={item.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      item.emoji || "📦"
                    )}
                  </span>
                  <div className="flex-grow min-w-0 text-right leading-tight">
                    <div className="text-xs font-black text-black truncate flex items-center gap-1" style={{ color: "#000000" }}>
                      <span style={{ color: "#000000" }}>{item.name}</span>
                      {item.isWeighted && (
                        <span className="text-[9px] bg-amber-100 text-amber-900 border border-amber-300 px-1 py-0.2 rounded font-mono font-bold">
                          {item.unit || (currentLang === "ar" ? "كجم" : "kg")}
                        </span>
                      )}
                      {item.originalPrice && item.originalPrice > item.price && (
                        <span className="text-[8.5px] bg-rose-100 text-rose-700 border border-rose-300 px-1 py-0.2 rounded font-bold">
                          ⚡ {item.offerTitle || "عرض"}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-emerald-800 font-black font-mono ltr mt-0.5 flex items-center gap-1">
                      {item.originalPrice && item.originalPrice > item.price && (
                        <span className="text-[9.5px] text-slate-600 line-through font-semibold">
                          {(item.originalPrice * item.qty).toFixed(2)}
                        </span>
                      )}
                      {item.isWeighted ? (
                        <span>
                          {item.price.toFixed(2)}/{item.unit || (currentLang === "ar" ? "كجم" : "kg")} = {(item.price * item.qty).toFixed(2)} {translatedCurrency}
                        </span>
                      ) : (
                        <span>{(item.price * item.qty).toFixed(2)} {translatedCurrency}</span>
                      )}
                    </div>
                  </div>
                  
                  {/* Quantity adjustment button triggers */}
                  <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 px-1 rounded-lg">
                    <button
                      onClick={() => onChQty(index, item.isWeighted ? -0.25 : -1)}
                      className="w-5 h-5 bg-rose-100 text-rose-700 font-black rounded flex items-center justify-center text-xs hover:bg-rose-200"
                      title={item.isWeighted ? "- 0.25" : "- 1"}
                    >
                      −
                    </button>
                    <span className="min-w-6 text-center text-xs font-black text-black font-mono px-0.5" style={{ color: "#000000" }}>
                      {formattedQty}
                    </span>
                    <button
                      onClick={() => onChQty(index, item.isWeighted ? 0.25 : 1)}
                      className="w-5 h-5 bg-emerald-100 text-emerald-800 font-black rounded flex items-center justify-center text-xs hover:bg-emerald-200"
                      title={item.isWeighted ? "+ 0.25" : "+ 1"}
                    >
                      +
                    </button>
                  </div>
                  
                  {/* Remove */}
                  <button
                      onClick={() => onRemoveItem(index)}
                      className="p-1 hover:bg-slate-100 text-slate-500 hover:text-brand-coral rounded transition-colors"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Global checkout adjustments & VAT fields */}
        <div className="p-3 border-t border-slate-200 bg-white space-y-2 shrink-0">
          <div className={`grid ${controls.sales.allowCredit ? "grid-cols-5" : "grid-cols-4"} gap-1.5 text-xs`}>
            {([["cash", "💵", currentLang === "ar" ? "نقداً" : "Cash"], ["card", "💳", currentLang === "ar" ? "بطاقة" : "Card"], ["transfer", "📱", currentLang === "ar" ? "تحويل" : "Transfer"], ["mixed", "🔀", currentLang === "ar" ? "مختلط" : "Mixed"], ...(controls.sales.allowCredit ? [["credit", "🧾", currentLang === "ar" ? "آجل" : "Credit"]] : [])] as [string, string, string][]).map(([id, ic, label]) => (
              <button key={id} type="button" onClick={() => setPaymentMethod(id)} className={`py-2 rounded-xl border text-[11px] font-black cursor-pointer flex flex-col items-center gap-0.5 transition-colors ${paymentMethod === id ? "bg-teal-600 border-teal-600 text-white" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                <span className="text-sm leading-none">{ic}</span>{label}
              </button>
            ))}
          </div>

          {/* Paid Amount and Change Due details */}
          <div className="grid grid-cols-2 gap-2 text-xs pt-1.5 border-t border-slate-200">
            <div>
              <span className="text-[10px] text-slate-500 block mb-1 font-bold">{posLocalT.paidAmountLabel[currentLang]}</span>
              <input
                type="number"
                min={0}
                placeholder="0.00"
                value={paidAmountInput}
                onChange={(e) => setPaidAmountInput(e.target.value)}
                className="w-full bg-bg-input border border-slate-500 px-2 py-1.5 rounded-lg text-xs font-black text-slate-800 text-center focus:outline-none focus:border-brand-primary font-mono"
              />
            </div>

            <div>
              <span className="text-[10px] text-slate-500 block mb-1 font-bold">{posLocalT.changeAmountLabel[currentLang]}</span>
              <div className="w-full bg-white border border-slate-200 px-2 py-1.5 rounded-lg text-xs font-black text-brand-emerald text-center h-[28px] flex items-center justify-center font-mono select-all">
                {(() => {
                  const paid = parseFloat(paidAmountInput);
                  if (isNaN(paid)) return "0.00";
                  const change = paid - totals.total;
                  return change > 0 ? change.toFixed(2) : "0.00";
                })()}
              </div>
            </div>
          </div>

          <button type="button" onClick={() => setShowMorePay(!showMorePay)} className="w-full flex items-center justify-between text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer pt-1">
            <span>{currentLang === "ar" ? "خصم ورسوم وخيارات أخرى" : "Discount, fees & more"}</span>
            <ChevronRight size={13} className={`transition-transform ${showMorePay ? "rotate-90" : "-rotate-90"}`} />
          </button>
          {showMorePay && (
            <div className="space-y-2 pt-1">
              <div className="flex gap-2 items-center text-xs justify-between">
                <span className="text-[10px] text-slate-500 font-bold">{posLocalT.manualDiscount[currentLang]}</span>
                <input type="number" min={0} max={maxDisc} placeholder="0" value={discountInput || ""} onChange={(e) => { const v = Math.max(0, parseFloat(e.target.value) || 0); if (v > maxDisc) alert(currentLang === "ar" ? `⚠️ أقصى خصم مسموح لك ${maxDisc}%` : `⚠️ Max discount allowed: ${maxDisc}%`); setDiscountInput(Math.min(maxDisc, v)); }} className="w-20 bg-white border border-slate-200 px-2 py-1.5 rounded-lg text-xs font-black text-slate-800 text-center focus:outline-none focus:border-teal-500" />
              </div>
          <div className="flex gap-2 items-center text-xs justify-between">
            <span className="text-[10px] text-slate-500 font-bold">{posLocalT.extraCharges[currentLang]}</span>
            <input
              type="number"
              min={0}
              placeholder="0"
              value={extraInput || ""}
              onChange={(e) => setExtraInput(Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-20 bg-white border border-slate-200 px-2 py-1.5 rounded-lg text-xs font-black text-slate-800 text-center focus:outline-none focus:border-brand-primary"
            />
          </div>

          <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-200 pb-1">
            <div className="text-right">
              <span className="text-[10px] text-brand-coral font-black block">{posLocalT.hideDetail[currentLang]}</span>
              <span className="text-[9px] text-slate-500 block">{posLocalT.hideDetailSub[currentLang]}</span>
            </div>
            <input 
              type="checkbox" 
              checked={hideInvoice} 
              onChange={(e) => setHideInvoice(e.target.checked)} 
              className="w-4 h-4 ml-1 accent-brand-coral shrink-0 cursor-pointer"
            />
          </div>

            </div>
          )}

          {/* Show Bank account info to assist the cashier during Transfer or Mixed modes */}
          {(paymentMethod === "transfer" || paymentMethod === "mixed") && bankName && (
            <div className="bg-purple-950/10 border border-purple-500/20 p-2.5 rounded-xl space-y-1.5 text-[10px] leading-relaxed select-text">
              <span className="text-purple-400 font-black block">{posLocalT.bankTitle[currentLang]}</span>
              <div className="flex justify-between border-b border-purple-950/20 pb-1">
                <span className="text-slate-500">{posLocalT.bankLabel[currentLang]}</span>
                <span className="font-bold text-slate-600">{bankName}</span>
              </div>
              <div className="flex justify-between border-b border-purple-950/20 pb-1">
                <span className="text-slate-500">{posLocalT.accountLabel[currentLang]}</span>
                <span className="font-mono font-bold text-white selection:bg-purple-600">{bankAccount}</span>
              </div>
              {iban && (
                <div className="text-right border-b border-purple-950/20 pb-1">
                  <span className="text-slate-500 block">IBAN:</span>
                  <span className="font-mono font-bold text-white text-[9px] block selection:bg-purple-600">{iban}</span>
                </div>
              )}
              {paymentInstructions && (
                <p className="text-slate-500 italic mt-1">{paymentInstructions}</p>
              )}
            </div>
          )}
        </div>

        {/* Totals aggregate block panel with rich icons */}
        <div className="p-4 border-t border-slate-200 bg-bg-card/40 text-xs space-y-2 shrink-0">
          <div className="flex justify-between items-center text-slate-600 hover:text-slate-800 transition-colors select-none">
            <span className="flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-slate-500" />
              <span>{posLocalT.subtotal[currentLang]}</span>
            </span>
            <span className="font-extrabold font-mono ltr text-slate-700">{totals.sub.toFixed(2)} {translatedCurrency}</span>
          </div>

          {totals.discAmt > 0 && (
            <div className="flex justify-between items-center text-emerald-400 font-bold">
              <span className="flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-emerald-500" />
                <span>{posLocalT.discountLabel[currentLang]}</span>
              </span>
              <span className="font-mono ltr">- {totals.discAmt.toFixed(2)} {translatedCurrency}</span>
            </div>
          )}

          <div className="flex justify-between items-center text-slate-600">
            <span className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>{posLocalT.vat[currentLang]}</span>
            </span>
            <span className="font-extrabold font-mono ltr text-slate-600">{totals.tax.toFixed(2)} {translatedCurrency}</span>
          </div>

          <div className="flex justify-between items-center font-black text-sm text-slate-800 pt-2.5 border-t border-slate-500 font-mono">
            <span className="flex items-center gap-1.5 text-orange-400">
              <Coins className="w-4 h-4 text-orange-500 animate-pulse" />
              <span>{posLocalT.grandTotal[currentLang]}</span>
            </span>
            <span className="text-base text-orange-500 font-extrabold ltr drop-shadow-sm">{totals.total.toFixed(2)} {translatedCurrency}</span>
          </div>
        </div>

        {/* Primary Checkout visual triggers */}
        <div className="p-3 border-t border-slate-200 bg-white space-y-2 shrink-0">
          <div className="grid grid-cols-3 gap-1.5 text-xs">
            <button
              onClick={handleSuspendSubmit}
              className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold py-2 px-1 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer active:scale-97 transition-all"
              title={posLocalT.suspend[currentLang]}
            >
              <Pause size={13} />
              <span>{posLocalT.suspend[currentLang]}</span>
            </button>
            <button
              onClick={handlePreviewSubmit}
              className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold py-2 px-1 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer active:scale-97 transition-all"
              title={posLocalT.preview[currentLang]}
            >
              <Printer size={13} />
              <span>{posLocalT.preview[currentLang]}</span>
            </button>
            <button
              onClick={handleDirectPrint}
              className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold py-2 px-1 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer active:scale-97 transition-all shadow-inner"
              title={posLocalT.print[currentLang]}
            >
              <Printer size={13} />
              <span>{posLocalT.print[currentLang]}</span>
            </button>
          </div>

          <button
            onClick={handleCheckoutSubmit}
            className="w-full py-4 bg-teal-600 hover:bg-teal-700 text-white font-black text-base rounded-xl flex items-center justify-center gap-2 hover:brightness-105 active:scale-98 transition-all cursor-pointer"
          >
            <CheckCircle size={15} />
            <span>{posLocalT.checkoutBtn[currentLang]}</span>
          </button>
        </div>

      </div>

      {/* ==================== SHIFT MANAGEMENT MODALS ==================== */}

      {/* 1. Shift Open Modal - Vibrant, Bright, Ultra-Readable */}
      {isShiftOpenModalOpen && (
        <div 
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 no-print select-none animate-fade-in"
          dir={currentLang === "ar" ? "rtl" : "ltr"}
        >
          <div className="bg-white border-2 border-emerald-500 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden text-right flex flex-col text-slate-800 animate-scale-up">
            
            {/* Header Banner - Bright Emerald Green */}
            <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-5 text-white flex items-center justify-between shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-slate-800 text-2xl shadow-inner shrink-0">
                  <Unlock size={24} className="text-slate-800" />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-wide text-slate-800">
                    {currentLang === "ar" ? "فتح الوردية الافتتاحية للمبيعات" : "Open Sales Shift"}
                  </h3>
                  <p className="text-xs text-emerald-100 font-bold mt-0.5">
                    {currentLang === "ar" 
                      ? "إدخال العهدة النقدية التأسيسية وتحديد ساعات العمل للانطلاق" 
                      : "Set starting cash drawer balance and shift duration"}
                  </p>
                </div>
              </div>

              <button 
                type="button"
                onClick={() => setIsShiftOpenModalOpen(false)}
                className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-slate-800 flex items-center justify-center transition-all cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleOpenShiftSubmit} className="p-6 space-y-4.5 bg-white">
              
              {/* Cashier Name */}
              <div>
                <label className="block text-xs font-black text-slate-700 mb-1.5">
                  {currentLang === "ar" ? "الكاشير المسؤول عن الصندوق:" : "Responsible Cashier:"}
                </label>
                <input
                  type="text"
                  disabled
                  value={cashierName || "كاشير النظام"}
                  className="w-full text-right bg-slate-100 border-2 border-slate-200 rounded-2xl px-4 py-3 text-sm font-extrabold text-slate-800 select-none cursor-not-allowed"
                />
              </div>

              {/* Starting Cash */}
              <div>
                <label className="block text-xs font-black text-slate-900 mb-1.5 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span>{currentLang === "ar" ? "رصيد افتتاح عهدة الدرج المالي (كاش نقدي):" : "Starting Cash in Drawer:"}</span>
                  <span className="text-rose-600 font-black">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-xs text-emerald-800 bg-emerald-100 border border-emerald-300 px-3 py-1 rounded-xl font-mono">
                    {translatedCurrency}
                  </span>
                  <input
                    type="number"
                    step="any"
                    required
                    min="0"
                    placeholder="0.00"
                    value={openStartingCash}
                    onChange={(e) => setOpenStartingCash(e.target.value)}
                    className="w-full text-right bg-emerald-50/40 border-2 border-emerald-400 focus:border-emerald-600 focus:bg-white rounded-2xl pl-20 pr-4 py-3.5 text-xl font-black text-emerald-950 font-mono shadow-inner outline-none transition-all placeholder-slate-400"
                  />
                </div>
                
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-900 font-bold leading-relaxed flex items-start gap-2 mt-2">
                  <span className="text-base shrink-0 mt-0.5">⚠️</span>
                  <span>
                    {currentLang === "ar" 
                      ? "الرصيد الافتتاحي هو النقدية التأسيسية التي تبدأ بها درج الكاشير لإعطاء المتبقي (الفكة) للعملاء." 
                      : "Starting cash is the initial drawer balance used to provide change for cash sales."}
                  </span>
                </div>
              </div>

              {/* Handover Time & Duration Selector Box */}
              <div className="bg-gradient-to-br from-emerald-50/80 via-teal-50/50 to-emerald-50/80 border-2 border-emerald-300 p-4 rounded-2xl space-y-3.5 shadow-sm">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-emerald-950 flex items-center gap-2">
                    <Clock size={17} className="text-emerald-700" />
                    <span>{currentLang === "ar" ? "ساعات الدوام وموعد التسليم:" : "Shift Duration & Handover:"}</span>
                  </label>
                  <span className="text-xs font-mono font-black text-emerald-950 bg-emerald-200/90 px-3 py-1 rounded-xl border border-emerald-400 shadow-2xs">
                    {formatTime12h(openShiftEndTime)}
                  </span>
                </div>

                {/* Preset Duration Chips */}
                <div className="space-y-1.5">
                  <div className="text-xs text-emerald-900 font-black">
                    {currentLang === "ar" ? "اختر ساعات الوردية مباشرة:" : "Choose Shift Hours Preset:"}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {[
                      { hours: 4, labelAr: "4 ساعات", subAr: "نصف دوام", labelEn: "4h Part" },
                      { hours: 6, labelAr: "6 ساعات", subAr: "قصير", labelEn: "6h Short" },
                      { hours: 8, labelAr: "8 ساعات", subAr: "كامل (أساسي)", labelEn: "8h Full" },
                      { hours: 10, labelAr: "10 ساعات", subAr: "ممتد", labelEn: "10h Ext" },
                      { hours: 12, labelAr: "12 ساعة", subAr: "طويل", labelEn: "12h Long" },
                    ].map((item) => {
                      const isSelected = openShiftDuration === String(item.hours);
                      return (
                        <button
                          key={item.hours}
                          type="button"
                          onClick={() => handleSelectShiftDuration(item.hours)}
                          className={`py-2 px-1 rounded-xl border-2 text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                            isSelected
                              ? "bg-emerald-600 text-white border-emerald-700 font-black shadow-md ring-2 ring-emerald-400 scale-102"
                              : "bg-white border-slate-200 text-slate-800 hover:border-emerald-400 hover:bg-emerald-50 font-bold shadow-2xs"
                          }`}
                        >
                          <span className="text-xs font-black">
                            {currentLang === "ar" ? item.labelAr : item.labelEn}
                          </span>
                          <span className={`text-[10px] font-bold ${isSelected ? "text-emerald-100" : "text-slate-500"}`}>
                            {currentLang === "ar" ? item.subAr : `${item.hours} hrs`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Fine-tuning exact time */}
                <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-emerald-200">
                  <div className="text-xs text-slate-800 font-black flex items-center gap-1">
                    <span>{currentLang === "ar" ? "أو حدد الوقت بدقة:" : "Or specific time:"}</span>
                  </div>
                  <input
                    type="time"
                    required
                    value={openShiftEndTime}
                    onChange={(e) => {
                      setOpenShiftEndTime(e.target.value);
                      setOpenShiftDuration("custom");
                    }}
                    className="w-36 text-center bg-white border-2 border-emerald-400 focus:border-emerald-600 rounded-xl px-3 py-1.5 text-sm font-black text-emerald-950 font-mono shadow-sm outline-none"
                  />
                </div>

                {/* Live handover notification preview badge */}
                <div className="p-3 bg-white border-2 border-emerald-300 rounded-xl text-xs text-emerald-950 font-bold flex items-start gap-2.5 shadow-2xs leading-relaxed">
                  <span className="text-base shrink-0 mt-0.5">🔔</span>
                  <div>
                    <div className="font-black text-emerald-900">
                      {currentLang === "ar"
                        ? `ينتهي الدوام الساعة ${formatTime12h(openShiftEndTime)} (${openShiftDuration === "custom" ? "وقت محدد" : `مدة ${openShiftDuration} ساعات`})`
                        : `Shift ends at ${formatTime12h(openShiftEndTime)}`}
                    </div>
                    <div className="text-[11px] text-slate-600 font-medium mt-0.5">
                      {currentLang === "ar"
                        ? "سيظهر تنبيه صوتي ومرئي قبل انتهاء الوقت بساعة لتسليم الدرج أو تمديد الشفت."
                        : "Visual & audio alert triggers 1 hour prior to handover."}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsShiftOpenModalOpen(false)}
                  className="py-3.5 px-6 text-xs font-black text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-2xl transition-all cursor-pointer border border-slate-300"
                >
                  {currentLang === "ar" ? "إلغاء التنشيط" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-800 text-white font-black text-sm rounded-2xl transition-all shadow-lg shadow-emerald-700/25 cursor-pointer flex items-center justify-center gap-2 active:scale-98"
                >
                  <Unlock size={18} />
                  <span>{currentLang === "ar" ? "بدء الوردية الآن ✅" : "Start Shift Now ✅"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Blind Close Shift Modal - Clean, Bright, Ultra-Readable */}
      {isBlindCloseModalOpen && (
        <div 
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 no-print select-none animate-fade-in"
          dir={currentLang === "ar" ? "rtl" : "ltr"}
        >
          <div className="bg-white border-2 border-rose-500 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden text-right flex flex-col text-slate-800 animate-scale-up">
            
            {/* Header Banner - Rose / Red */}
            <div className="bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 p-5 text-white flex items-center justify-between shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-slate-800 text-2xl shadow-inner shrink-0">
                  <Lock size={24} className="text-slate-800" />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-wide text-slate-800">
                    {currentLang === "ar" ? "إغلاق الوردية وجرد الصندوق المالي" : "Close Shift & Audit"}
                  </h3>
                  <p className="text-xs text-rose-100 font-bold mt-0.5">
                    {currentLang === "ar" 
                      ? "جرد النقدية الموجودة في الدرج ومطابقة الحسابات وإصدار التقرير" 
                      : "Count physical cash and reconcile sales transactions"}
                  </p>
                </div>
              </div>

              <button 
                type="button"
                onClick={() => setIsBlindCloseModalOpen(false)}
                className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-slate-800 flex items-center justify-center transition-all cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleBlindCloseSubmit} className="p-6 space-y-4.5 bg-white">
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-950 leading-relaxed font-bold flex items-start gap-2.5">
                <span className="text-base shrink-0 mt-0.5">🔒</span>
                <div>
                  {currentLang === "ar" 
                    ? "لإتمام عملية إغلاق الوردية ومطابقة الحسابات، يرجى عد النقدية الفعلية الموجودة في درج الكاشير وإدخالها أدناه." 
                    : "For end-of-shift reconciliation, please count all physical cash inside your drawer and input it below."}
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-900 mb-1.5 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                  <span>{currentLang === "ar" ? "الرصيد النقدي الفعلي بالدرج (العد الحسي):" : "Physical Cash Counted in Drawer:"}</span>
                  <span className="text-rose-600 font-black">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-xs text-rose-800 bg-rose-100 border border-rose-300 px-3 py-1 rounded-xl font-mono">
                    {translatedCurrency}
                  </span>
                  <input
                    type="number"
                    step="any"
                    required
                    min="0"
                    placeholder="0.00"
                    value={blindCountedCash}
                    onChange={(e) => setBlindCountedCash(e.target.value)}
                    className="w-full text-right bg-rose-50/40 border-2 border-rose-400 focus:border-rose-600 focus:bg-white rounded-2xl pl-20 pr-4 py-3.5 text-xl font-black text-rose-950 font-mono shadow-inner outline-none transition-all placeholder-slate-400"
                  />
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-900 font-bold leading-relaxed flex items-start gap-2 mt-2">
                  <span className="text-base shrink-0 mt-0.5">⚠️</span>
                  <span>
                    {currentLang === "ar" 
                      ? "أدخل المبلغ الإجمالي الفعلي الموجود بالدرج. سيقوم النظام بحساب المطابقة تلقائياً وإصدار تقرير الفروقات (العجز أو الزيادة)." 
                      : "Enter the total physical cash on-hand. The system will compare it against expected sales automatically."}
                  </span>
                </div>
              </div>

              <div className="flex gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsBlindCloseModalOpen(false)}
                  className="py-3.5 px-6 text-xs font-black text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-2xl transition-all cursor-pointer border border-slate-300"
                >
                  {currentLang === "ar" ? "إلغاء وإكمال المبيعات" : "Cancel & Return"}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3.5 bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:from-rose-700 hover:to-red-800 text-white font-black text-sm rounded-2xl transition-all shadow-lg shadow-rose-700/25 cursor-pointer flex items-center justify-center gap-2 active:scale-98"
                >
                  <Lock size={18} />
                  <span>{currentLang === "ar" ? "إغلاق الوردية والمطابقة 🔒" : "Reconcile & Close Shift 🔒"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Z-Report Sheet Modal */}
      {isZReportModalOpen && selectedZShift && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white text-neutral-950 w-full max-w-md rounded-2xl shadow-2xl p-6 relative text-right flex flex-col my-8 border border-neutral-300 no-print">
            <button 
              onClick={() => {
                setIsZReportModalOpen(false);
                setSelectedZShift(null);
              }}
              className="absolute top-4 left-4 text-slate-600 hover:text-neutral-900 p-1.5 rounded-lg hover:bg-neutral-100 cursor-pointer"
            >
              <X size={18} />
            </button>

            {/* Print Header banner */}
            <div className="text-center pb-4 border-b border-neutral-200 mb-4">
              <span className="text-[10px] font-black tracking-widest text-brand-primary uppercase block mb-1">
                {storeType === "pharmacy" ? "🔴 Z-Report الصيدلية" : "☕ Z-Report مالي يومي موحد"}
              </span>
              <h2 className="text-base font-black text-neutral-950">{storeName}</h2>
              <p className="text-[10px] text-slate-500 mt-1">{address}</p>
              <p className="text-[10px] font-bold text-neutral-600 mt-1">الرقم الضريبي: {vatNum}</p>
            </div>

            {/* Z-Report Title */}
            <div className="text-center py-2 bg-neutral-100 border border-neutral-200 rounded-xl mb-4">
              <h3 className="text-xs font-black text-neutral-900 font-sans">تقرير نهاية الوردية اليومي (Z-Report)</h3>
              <p className="text-[9px] font-bold text-slate-500 mt-0.5">الحالة: مغلق وتم جرد ومطابقة النقدية</p>
            </div>

            {/* Shift Context details */}
            <div className="text-xs space-y-1.5 border-b pb-4 mb-4 text-slate-500">
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">معرف الوردية</span>
                <span className="font-mono font-bold text-neutral-900">SHF-{selectedZShift.id.toString().slice(-6)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">الكاشير المسؤول</span>
                <span className="font-bold text-neutral-900 font-sans">{selectedZShift.cashierName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">وقت تفعيل الوردية</span>
                <span className="font-bold text-neutral-900 font-sans">{selectedZShift.openTime ? new Date(selectedZShift.openTime).toLocaleString("ar-SA") : "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">وقت إغلاق الوردية</span>
                <span className="font-bold text-neutral-900 font-sans">{selectedZShift.closeTime ? new Date(selectedZShift.closeTime).toLocaleString("ar-SA") : "-"}</span>
              </div>
            </div>

            {/* Financial breakdown */}
            <div className="space-y-2 border-b pb-4 mb-4">
              <h4 className="text-xs font-black text-neutral-900 mb-2 font-sans">📊 الخلاصة والتدفقات المالية للوردية:</h4>
              
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-sans">الرصيد الافتتاحي للدرج (بداية اليوم)</span>
                <span className="font-bold font-mono text-neutral-950">+{selectedZShift.startingCash.toFixed(2)} {translatedCurrency}</span>
              </div>

              <div className="flex justify-between text-xs text-emerald-700">
                <span className="font-sans">المبيعات الكاش والمقبوضات المضافة (+)</span>
                <span className="font-bold font-mono">
                  +{(selectedZShift.expectedCash !== undefined ? (selectedZShift.expectedCash - selectedZShift.startingCash) : 0).toFixed(2)} {translatedCurrency}
                </span>
              </div>

              <div className="flex justify-between text-xs text-red-650">
                <span className="font-sans font-sans">المصروفات وعهد التشغيل المدفوعة (-)</span>
                <span className="font-bold font-mono">-0.00 {translatedCurrency}</span>
              </div>

              <div className="flex justify-between text-xs font-black text-neutral-950 pt-2 border-t border-dashed border-slate-200">
                <span className="font-sans">الرصيد الدفتري المتوقع بالدرج</span>
                <span className="font-mono">{selectedZShift.expectedCash?.toFixed(2)} {translatedCurrency}</span>
              </div>
            </div>

            {/* Reconciliation section */}
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-2xl space-y-2 mb-5">
              <h4 className="text-xs font-black text-neutral-900 font-sans">🔒 المطابقة الفعلية لنهاية اليوم:</h4>
              
              <div className="flex justify-between text-xs">
                <span className="text-neutral-600 font-sans">الرصيد الفعلي المعدود بالدرج</span>
                <span className="font-black font-mono text-neutral-950 text-sm">
                  {selectedZShift.countedCash?.toFixed(2)} {translatedCurrency}
                </span>
              </div>

              <div className="flex justify-between text-xs">
                <span className="text-neutral-600 font-sans">الرصيد المتوقع بالدفاتر</span>
                <span className="font-bold font-mono text-slate-500">
                  {selectedZShift.expectedCash?.toFixed(2)} {translatedCurrency}
                </span>
              </div>

              <div className="flex justify-between text-xs pt-2 border-t border-dashed border-neutral-300">
                <span className="font-bold font-sans">فروقات الصندوق والمطابقة (Discrepancy)</span>
                {selectedZShift.discrepancy !== undefined && (
                  <span className={`font-black font-mono text-sm px-2.5 py-0.5 rounded-lg ${
                    selectedZShift.discrepancy === 0 
                      ? "text-emerald-700 bg-emerald-100 border border-emerald-200" 
                      : selectedZShift.discrepancy > 0 
                        ? "text-blue-700 bg-blue-100 border border-blue-200" 
                        : "text-red-700 bg-red-100 border border-red-200"
                  }`}>
                    {selectedZShift.discrepancy === 0 ? "طابق تماماً (0.00)" : `${selectedZShift.discrepancy > 0 ? "+" : ""}${selectedZShift.discrepancy.toFixed(2)}`} {translatedCurrency}
                  </span>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-3 mt-auto pt-4 border-t border-neutral-200">
              <button
                onClick={() => {
                  setIsZReportModalOpen(false);
                  setSelectedZShift(null);
                }}
                className="flex-1 py-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-extrabold text-xs rounded-xl transition-all cursor-pointer font-sans"
              >
                إغلاق النافذة
              </button>
              <button
                onClick={handlePrintZReport}
                className="flex-1 py-3 bg-white hover:bg-slate-50 text-slate-800 font-black text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-neutral-350 font-sans"
              >
                <Printer size={14} />
                <span>طباعة الـ Z-Report 🖨️</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Area Z-Report Sheet (visible only during print) */}
      {selectedZShift && (
        <div className="hidden print:block text-neutral-950 font-sans p-6 text-right leading-relaxed select-none" style={{ direction: "rtl" }}>
          <div className="text-center pb-4 border-b border-neutral-400 mb-4">
            <p className="text-[11px] font-black tracking-wider uppercase">Z-Report تقرير نهاية يوم الكاشير</p>
            <h2 className="text-xl font-black">{storeName}</h2>
            <p className="text-xs">{address}</p>
            <p className="text-xs font-bold">الرقم الضريبي: {vatNum}</p>
          </div>

          <div className="text-center py-2 bg-neutral-100 border border-neutral-300 rounded-lg mb-4">
            <h3 className="text-sm font-black font-sans">تقرير إغلاق الوردية ومطابقة النقدية</h3>
            <p className="text-[10px] font-bold text-neutral-600 mt-0.5">من كاشير المبيعات بنقاط البيع</p>
          </div>

          <div className="text-xs space-y-2 border-b border-neutral-300 pb-4 mb-4">
            <div className="flex justify-between">
              <span>رقم الوردية:</span>
              <span className="font-mono font-bold">SHF-{selectedZShift.id.toString().slice(-6)}</span>
            </div>
            <div className="flex justify-between">
              <span>الكاشير المسؤول:</span>
              <span className="font-bold">{selectedZShift.cashierName}</span>
            </div>
            <div className="flex justify-between">
              <span>وقت فتح الوردية:</span>
              <span className="font-bold">{selectedZShift.openTime ? new Date(selectedZShift.openTime).toLocaleString("ar-SA") : "-"}</span>
            </div>
            <div className="flex justify-between">
              <span>وقت إغلاق الوردية:</span>
              <span className="font-bold">{selectedZShift.closeTime ? new Date(selectedZShift.closeTime).toLocaleString("ar-SA") : "-"}</span>
            </div>
          </div>

          <div className="text-xs space-y-2 border-b border-neutral-300 pb-4 mb-4">
            <h4 className="font-black text-neutral-900 mb-1">الرصيد والحركة المالية بالدرج:</h4>
            <div className="flex justify-between">
              <span>الرصيد النقدي الافتتاحي:</span>
              <span className="font-mono font-bold">+{selectedZShift.startingCash.toFixed(2)} {translatedCurrency}</span>
            </div>
            <div className="flex justify-between">
              <span>مبيعات النقدية المقبوضة (+):</span>
              <span className="font-mono font-bold">
                +{(selectedZShift.expectedCash !== undefined ? (selectedZShift.expectedCash - selectedZShift.startingCash) : 0).toFixed(2)} {translatedCurrency}
              </span>
            </div>
            <div className="flex justify-between font-bold border-t border-dashed border-neutral-300 pt-1">
              <span>الرصيد الدفتري المتوقع بالدرج:</span>
              <span className="font-mono">{selectedZShift.expectedCash?.toFixed(2)} {translatedCurrency}</span>
            </div>
          </div>

          <div className="text-xs p-3 bg-neutral-50 border border-neutral-300 rounded-lg space-y-2 mb-4">
            <h4 className="font-black text-neutral-900 mb-1">المطابقة الفعلية والمطابقة:</h4>
            <div className="flex justify-between">
              <span>الرصيد الفعلي المعدود بالدرج:</span>
              <span className="font-mono font-black">{selectedZShift.countedCash?.toFixed(2)} {translatedCurrency}</span>
            </div>
            <div className="flex justify-between">
              <span>الرصيد المتوقع بالدفاتر:</span>
              <span className="font-mono font-bold">{selectedZShift.expectedCash?.toFixed(2)} {translatedCurrency}</span>
            </div>
            <div className="flex justify-between font-black border-t border-dashed border-neutral-300 pt-1">
              <span>الفروقات المالية:</span>
              <span className="font-mono">
                {selectedZShift.discrepancy === 0 ? "طابق تماماً (0.00)" : `${selectedZShift.discrepancy && selectedZShift.discrepancy > 0 ? "+" : ""}${selectedZShift.discrepancy?.toFixed(2)}`} {translatedCurrency}
              </span>
            </div>
          </div>

          <div className="text-center pt-8 border-t border-dashed border-neutral-300 mt-8 text-[11px]">
            <p>تم استخراج التقرير وطباعته بنجاح</p>
            <p className="font-black mt-2">توقيع المسؤول: _______________________</p>
          </div>
        </div>
      )}

      {/* 4. Reprint Invoice Retrieval Modal */}
      {isReprintModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 no-print select-none">
          <div className="bg-white border border-slate-500 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden p-6 text-right flex flex-col h-[520px]">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3.5 mb-4 shrink-0">
              <button 
                onClick={() => setIsReprintModalOpen(false)}
                className="text-slate-600 hover:text-slate-800 p-1 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <X size={16} />
              </button>
              <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                <Printer size={16} className="text-brand-primary animate-pulse" />
                <span>{currentLang === "ar" ? "استرجاع وإعادة طباعة فواتير المبيعات الصادرة" : "Retrieve & Reprint Issued Sales Invoices"}</span>
              </h3>
            </div>

            {/* Reassuring notice to user */}
            <div className="bg-blue-950/20 border border-blue-900/40 px-3.5 py-2.5 rounded-xl mb-3.5 shrink-0 text-right">
              <span className="text-[11px] font-black text-blue-400 block">💡 {currentLang === "ar" ? "أمان وحفظ البيانات المكتسبة" : "Data Safety & Security"}</span>
              <span className="text-[10px] text-slate-500 block mt-0.5 leading-relaxed font-bold">
                {currentLang === "ar" 
                  ? "جميع الفواتير الصادرة محفوظة ومؤمنة في الذاكرة الدائمة ولا يتم مسحها نهائياً عند إغلاق الوردية اليومية أو ترحيل صندوق النقود، مما يتيح لك إعادة طباعتها في أي وقت بسلامة تامة." 
                  : "All issued invoices are securely saved in non-volatile memory and are never deleted when closing the daily shift or reconciling the drawer, allowing you to reprint them anytime."}
              </span>
            </div>

            {/* Quick search input */}
            <div className="relative mb-4 shrink-0">
              <input
                type="text"
                placeholder={currentLang === "ar" ? "ابحث برقم الفاتورة، اسم العميل، أو وسيلة الدفع..." : "Search by invoice number, customer, method..."}
                value={reprintSearchQuery}
                onChange={(e) => setReprintSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-500 focus:border-brand-primary rounded-xl px-4 py-2.5 pr-10 text-xs font-bold text-slate-800 outline-none"
              />
              <Search size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-600" />
            </div>

            {/* Invoices List Table */}
            <div className="flex-grow overflow-y-auto border border-slate-200 rounded-xl bg-white">
              <table className="w-full text-xs text-right divide-y divide-neutral-900/40">
                <thead className="bg-slate-50 text-slate-600 sticky top-0 text-[10px] font-bold">
                  <tr>
                    <th className="p-3 text-right">{currentLang === "ar" ? "رقم الفاتورة" : "Invoice No."}</th>
                    <th className="p-3 text-right">{currentLang === "ar" ? "العميل" : "Customer"}</th>
                    <th className="p-3 text-right">{currentLang === "ar" ? "طريقة الدفع" : "Payment"}</th>
                    <th className="p-3 text-center">{currentLang === "ar" ? "القطع" : "Items"}</th>
                    <th className="p-3 text-left">{currentLang === "ar" ? "الإجمالي" : "Total"}</th>
                    <th className="p-3 text-center">{currentLang === "ar" ? "إجراء" : "Action"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-900/40 text-slate-600">
                  {sales && sales
                    .filter((s) => {
                      const query = reprintSearchQuery.toLowerCase().trim();
                      if (!query) return true;
                      return (
                        s.num.toLowerCase().includes(query) ||
                        s.customer.toLowerCase().includes(query) ||
                        s.method.toLowerCase().includes(query)
                      );
                    })
                    .slice()
                    .reverse()
                    .map((s, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="p-2.5 font-bold text-brand-primary">{s.num}</td>
                        <td className="p-2.5 truncate max-w-[120px]">{s.customer}</td>
                        <td className="p-2.5">
                          <span className="px-1.5 py-0.5 rounded bg-slate-50 border border-slate-500 text-slate-600 text-[10px]">
                            {s.method === "cash" ? (currentLang === "ar" ? "نقداً" : "Cash") : s.method === "card" ? (currentLang === "ar" ? "شبكة" : "Card") : s.method === "transfer" ? (currentLang === "ar" ? "تحويل" : "Transfer") : (currentLang === "ar" ? "مختلط" : "Mixed")}
                          </span>
                        </td>
                        <td className="p-2.5 text-center text-slate-500 font-bold">{s.items.reduce((sum, item) => sum + item.qty, 0)}</td>
                        <td className="p-2.5 text-left font-black text-brand-emerald font-mono">{s.total.toFixed(2)} {translatedCurrency}</td>
                        <td className="p-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              if (onReprintReceipt) {
                                onReprintReceipt(s);
                              }
                            }}
                            className="px-2.5 py-1.5 bg-brand-primary/10 hover:bg-brand-primary text-brand-primary hover:text-neutral-950 rounded-lg text-[10px] font-black cursor-pointer transition-all flex items-center gap-1 mx-auto"
                          >
                            <Printer size={10} />
                            <span>{currentLang === "ar" ? "طباعة" : "Print"}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  {(!sales || sales.length === 0) && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-500 font-medium">
                        {currentLang === "ar" ? "لا توجد فواتير صادرة مسجلة بالنظام حتى الآن." : "No issued invoices recorded yet."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="pt-4 border-t border-slate-200 text-left shrink-0">
              <button
                type="button"
                onClick={() => setIsReprintModalOpen(false)}
                className="px-4 py-2 bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-800 text-xs font-bold rounded-xl cursor-pointer"
              >
                {currentLang === "ar" ? "إغلاق النافذة" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Smart Scale Weighing Modal */}
      <SmartScaleModal
        isOpen={isScaleOpen}
        product={scaleProduct}
        currency={currency}
        currentLang={currentLang}
        onConfirm={(prod, weight, unit) => {
          onAddToInvoice(prod.id, weight, unit);
          setIsScaleOpen(false);
          setScaleProduct(null);
        }}
        onClose={() => {
          setIsScaleOpen(false);
          setScaleProduct(null);
        }}
      />

    </div>
  );
};
