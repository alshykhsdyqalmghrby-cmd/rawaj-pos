/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from "react";
import { PlusCircle, Search, FileDown, Trash2, Edit2, AlertCircle, Sparkles, Check, X, ArrowLeft, ArrowRight, Boxes, Camera, CameraOff, QrCode, Zap, CheckCircle2, FileSpreadsheet, Upload } from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";
import { Product, TaxClass, normalizeBarcode } from "../types";
import { ProductEditModal } from "./ProductEditModal";
import { ExcelProductImportModal } from "./ExcelProductImportModal";
import { exportProductsToExcel } from "../utils/excelManager";

const convertArabicNumerals = (str: string): string => {
  return str.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
            .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776));
};

const sanitizeDecimalInput = (str: string): string => {
  let converted = convertArabicNumerals(str);
  converted = converted.replace(/،/g, ".").replace(/,/g, ".");
  return converted;
};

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

interface InventoryViewProps {
  products: Product[];
  taxClasses: TaxClass[];
  currency: string;
  defaultTaxRate: number;
  lowStockAlertLimit: number;
  onSaveProduct: (id: number | null, data: Partial<Product>) => void;
  onDeleteProduct: (id: number) => void;
  onExportCSV: () => void;
  onImportSamples: () => void;
  currentLang?: string;
  onNavigate?: (page: string) => void;
  onBulkImportProducts?: (imported: Product[], mode: "merge" | "replace") => void;
  storeName?: string;
}

const PRESET_EMOJIS = [
  "☕", "🥐", "🥤", "🍦", "🍔", "🍕", "🍰", "🥞", "🍩", "🥗", 
  "🍟", "🥩", "🧃", "🍵", "🧊", "🍪", "🍎", "🛒", "📦", "👔", 
  "👟", "🔌", "📱", "💻", "🔑", "🎁", "🔋", "💡", "🧴", "💊", 
  "🍽️", "🍧", "🥖", "🍖"
];

const inventoryLocalT: Record<string, Record<string, string>> = {
  ar: {
    title: "إدارة المخازن والمستودعات",
    subTitle: "تتبع مستويات المخزون، حدود التنبيه، وإدارة الهوامش الضريبية",
    exportCsv: "تصدير البيانات CSV",
    addProduct: "إضافة منتج جديد",
    totalProducts: "إجمالي أصناف المنتجات",
    totalValue: "إجمالي القيمة التقديرية",
    lowStock: "الأصناف منخفضة المخزون",
    outOfStock: "منتجات نفد مخزونها",
    searchPlaceholder: "بحث سريع بالمخزن...",
    allCategories: "كل التصنيفات",
    allStockStatus: "كل حالات المخزون",
    inStockStatus: "📦 متوفر",
    lowStockStatus: "⚠️ منخفض",
    outStockStatus: "🛑 نفد كلياً",
    sortName: "ترتيب بالاسم",
    sortPriceAsc: "السعر: من الأقل للأعلى",
    sortPriceDesc: "السعر: من الأعلى للأقل",
    sortQtyAsc: "الكمية: الأقل أولاً",
    emptyTitle: "المستودع خالي تماماً مسبقاً",
    emptySub: "ابدأ الآن بإضافة منتجاتك الخاصة يدوياً! يمكنك كتابة أي اسم واختيار الأيقونة والأسعار المناسبة لك بحرية تامة دون أي قيود.",
    importDemo: "تحميل المنتجات التجريبية",
    addManual: "إضافة منتج يدوي الآن",
    thProduct: "المنتج",
    thBarcode: "الباركود",
    thCategory: "الفئة",
    thPrice: "سعر البيع",
    thCost: "تكلفة الشراء",
    thTax: "الضريبية",
    thStock: "المخزون الحالي",
    thActions: "التحكم",
    statOut: "نفد",
    statLow: "متدني",
    statSafe: "آمن",
    btnEditTitle: "تعديل تفاصيل الملف",
    btnDeleteTitle: "إزالة صنف",
    default: "افتراضي",
    alertNameRequired: "الرجاء إدخال اسم المنتج!",
    alertInvalidPrice: "الطلب غير صحيح: يرجى كتابة سعر بيع صالح",
    confirmDelete: "هل تريد حذف هذا المنتج نهائياً من الكتالوج؟",
    modalEditTitle: "تعديل تفاصيل المنتج",
    modalAddTitle: "إضافة صنف جديد للمستودع",
    modalSub: "أدخل البيانات الأساسية وقم بتهيئة الضريبة والمخزون البدئي",
    lblProductName: "اسم المنتج بالكامل *",
    phProductName: "مثال: دبل اسبريسو بخلطة كولومبية",
    lblEmoji: "الأيقونة (رمز)",
    lblBarcode: "الباركود (ID)",
    lblCategory: "فئة التصنيف (الجروب)",
    phCategory: "مثال: مشروبات ساخنة",
    lblPrice: "سعر مبيع التجزئة *",
    lblCost: "تكلفة الشراء الأصلية",
    lblQty: "الكمية البدئية المتوفرة",
    lblMinQty: "حد تنبيه متدني للمخزن",
    lblTaxClass: "الفئة الضريبية المعتمدة",
    customTaxOption: "أخرى (نسبة مخصصة %)",
    lblCustomTax: "النسبة المخصصة المحددة (%)",
    lblDesc: "ملاحظات للتصنيع والمطبخ",
    phDesc: "خياري...",
    btnSave: "💾 حفظ الصنف والمزامنة",
    btnCancel: "إلغاء",
    selectEmoji: "اختر أيقونة",
    close: "إغلاق",
    lblProductionDate: "تاريخ الإنتاج",
    lblExpiryDate: "تاريخ انتهاء الصلاحية 📅",
    lblAlertBeforeDays: "أيام التنبيه قبل الانتهاء",
    phAlertBeforeDays: "مثال: 30 يوم",
    expiredStatus: "🛑 منتهي الصلاحية",
    expiringSoonStatus: "⏳ ينتهي قريباً"
  },
  en: {
    title: "Inventory & Warehouses",
    subTitle: "Track levels, alerts, and tax categories",
    exportCsv: "Export CSV",
    addProduct: "Add Product",
    totalProducts: "Total Items",
    totalValue: "Est Value",
    lowStock: "Low Stock Items",
    outOfStock: "Out of Stock Items",
    searchPlaceholder: "Search inventory...",
    allCategories: "All Categories",
    allStockStatus: "All Stock Statuses",
    inStockStatus: "In Stock",
    lowStockStatus: "Low Stock",
    outStockStatus: "Out of Stock",
    sortName: "Sort by Name",
    sortPriceAsc: "Price: Low to High",
    sortPriceDesc: "Price: High to Low",
    sortQtyAsc: "Qty: Low to High",
    emptyTitle: "No Products Found",
    emptySub: "Start adding your custom products manually now! Choose an icon, write any name and price you want without any restrictions.",
    importDemo: "Load Demo Products",
    addManual: "Add Product Manually",
    thProduct: "Product",
    thBarcode: "Barcode",
    thCategory: "Category",
    thPrice: "Price",
    thCost: "Cost",
    thTax: "Tax rate",
    thStock: "Quantity",
    thActions: "Actions",
    statOut: "Out",
    statLow: "Low",
    statSafe: "Safe",
    btnEditTitle: "Edit product details",
    btnDeleteTitle: "Remove item",
    default: "Default",
    alertNameRequired: "Please enter product name!",
    alertInvalidPrice: "Invalid input: Please enter a valid sale price",
    confirmDelete: "Are you sure you want to permanently delete this product?",
    modalEditTitle: "Edit Product Details",
    modalAddTitle: "Add New Product",
    modalSub: "Enter product parameters, tax overrides, and starting stock level",
    lblProductName: "Full Product Name *",
    phProductName: "e.g. Colombian double espresso",
    lblEmoji: "Emoji / Icon",
    lblBarcode: "Barcode (ID)",
    lblCategory: "Category (Group)",
    phCategory: "e.g. Hot Drinks",
    lblPrice: "Retail Selling Price *",
    lblCost: "Purchase Cost Price",
    lblQty: "Starting Stock In-Hand",
    lblMinQty: "Replenish Alert Limit",
    lblTaxClass: "VAT Status Override",
    customTaxOption: "Custom Override Rate (%)",
    lblCustomTax: "Custom VAT Rate (%)",
    lblDesc: "Recipe or Kitchen Notes",
    phDesc: "Optional details...",
    btnSave: "💾 Save Product details",
    btnCancel: "Cancel",
    selectEmoji: "Select Icon",
    close: "Close",
    lblProductionDate: "Production Date",
    lblExpiryDate: "Expiry Date 📅",
    lblAlertBeforeDays: "Alert Days Before Expiry",
    phAlertBeforeDays: "e.g. 30 days",
    expiredStatus: "🛑 Expired",
    expiringSoonStatus: "⏳ Expiring Soon"
  },
  fr: {
    title: "Inventaire et Entrepôts",
    subTitle: "Suivre les niveaux de stock, les seuils d'alerte et gérer la TVA",
    exportCsv: "Exporter les données CSV",
    addProduct: "Ajouter un produit",
    totalProducts: "Total des articles",
    totalValue: "Valeur estimée",
    lowStock: "Articles à faible stock",
    outOfStock: "Articles en rupture de stock",
    searchPlaceholder: "Rechercher dans l'inventaire...",
    allCategories: "Toutes les catégories",
    allStockStatus: "Tous les statuts de stock",
    inStockStatus: "En stock",
    lowStockStatus: "Stock faible",
    outStockStatus: "Rupture de stock",
    sortName: "Trier par nom",
    sortPriceAsc: "Prix: croissant",
    sortPriceDesc: "Prix: décroissant",
    sortQtyAsc: "Quantité: croissant",
    emptyTitle: "Aucun produit trouvé",
    emptySub: "Chargez les démos par défaut pour initialiser le système ou ajoutez manuellement des articles.",
    importDemo: "Charger les produits d'essai",
    addManual: "Ajouter manuellement",
    thProduct: "Produit",
    thBarcode: "Code-barres",
    thCategory: "Catégorie",
    thPrice: "Sauf de vente",
    thCost: "Coût",
    thTax: "Taux de taxe",
    thStock: "Quantité",
    thActions: "Actions",
    statOut: "Épuisé",
    statLow: "Faible",
    statSafe: "Sûr",
    btnEditTitle: "Modifier les détails",
    btnDeleteTitle: "Supprimer l'article",
    default: "Par défaut",
    alertNameRequired: "Veuillez entrer le nom du produit!",
    alertInvalidPrice: "Saisie invalide: prix de vente incorrect",
    confirmDelete: "Voulez-vous vraiment supprimer définitivement ce produit?",
    modalEditTitle: "Modifier les détails du produit",
    modalAddTitle: "Ajouter un produit",
    modalSub: "Saisissez les paramètres du produit, les taxes et le stock initial",
    lblProductName: "Nom complet du produit *",
    phProductName: "ex: Double Expresso mélange colombien",
    lblEmoji: "Émoticône / Icône",
    lblBarcode: "Code-barres (ID)",
    lblCategory: "Catégorie (Groupe)",
    phCategory: "ex: Boissons chaudes",
    lblPrice: "Prix de vente au détail *",
    lblCost: "Prix coûtant d'achat",
    lblQty: "Stock initial disponible",
    lblMinQty: "Seuil d'alerte réapprovisionnement",
    lblTaxClass: "Statut fiscal exceptionnel",
    customTaxOption: "Taux personnalisé (%)",
    lblCustomTax: "Taux de TVA personnalisé (%)",
    lblDesc: "Notes de recette ou de cuisine",
    phDesc: "Détails facultatifs...",
    btnSave: "💾 Enregistrer",
    btnCancel: "Annuler",
    selectEmoji: "Sélectionner l'icône",
    close: "Fermer"
  },
  de: {
    title: "Lagerverwaltung und Bestände",
    subTitle: "Lagerbestände, Warnschwellen und Mehrwertsteuer verfolgen",
    exportCsv: "Daten als CSV exportieren",
    addProduct: "Produkt hinzufügen",
    totalProducts: "Artikel gesamt",
    totalValue: "Geschätzter Wert",
    lowStock: "Niedriger Bestand",
    outOfStock: "Ausverkaufte Artikel",
    searchPlaceholder: "Lagerbestand durchsuchen...",
    allCategories: "Alle Kategorien",
    allStockStatus: "Alle Lagerstatusse",
    inStockStatus: "Auf Lager",
    lowStockStatus: "Niedriger Bestand",
    outStockStatus: "Ausverkauft",
    sortName: "Nach Name sortieren",
    sortPriceAsc: "Preis: Aufsteigend",
    sortPriceDesc: "Preis: Absteigend",
    sortQtyAsc: "Menge: Aufsteigend",
    emptyTitle: "Keine Produkte gefunden",
    emptySub: "Standard-Demoprodukte laden, um das System sofort mit Produkten zu initialisieren.",
    importDemo: "Demo-Produkte laden",
    addManual: "Manuell hinzufügen",
    thProduct: "Produkt",
    thBarcode: "Barcode",
    thCategory: "Kategorie",
    thPrice: "Verkaufspreis",
    thCost: "Einkaufspreis",
    thTax: "Steuersatz",
    thStock: "Bestand",
    thActions: "Aktionen",
    statOut: "Leer",
    statLow: "Niedrig",
    statSafe: "Sicher",
    btnEditTitle: "Details bearbeiten",
    btnDeleteTitle: "Artikel entfernen",
    default: "Standard",
    alertNameRequired: "Bitte Produktnamen eingeben!",
    alertInvalidPrice: "Ungültige Eingabe: Bitte einen gültigen Verkaufspreis eingeben",
    confirmDelete: "Sind Sie sicher, dass Sie dieses Produkt dauerhaft löschen möchten?",
    modalEditTitle: "Produktdetails bearbeiten",
    modalAddTitle: "Neues Produkt hinzufügen",
    modalSub: "Geben Sie die Parameter des Produkts, Steuern und den Anfangsbestand ein",
    lblProductName: "Vollständiger Name des Produkts *",
    phProductName: "z.B. Espresso Double Kolumbianische Mischung",
    lblEmoji: "Symbol (Emoji)",
    lblBarcode: "Barcode (ID)",
    lblCategory: "Kategorie (Gruppe)",
    phCategory: "z.B. Heiße Getränke",
    lblPrice: "Einzelhandelsverkaufspreis *",
    lblCost: "Einkaufspreis",
    lblQty: "Anfangsbestand",
    lblMinQty: "Warnschwelle für Nachbestellung",
    lblTaxClass: "Steuerklassen-Überschreibung",
    customTaxOption: "Eigener Steuersatz (%)",
    lblCustomTax: "Benutzerdefinierter Steuersatz (%)",
    lblDesc: "Rezepts- oder Küchenhinweise",
    phDesc: "Optional...",
    btnSave: "💾 Produkt details speichern",
    btnCancel: "Abbrechen",
    selectEmoji: "Symbol auswählen",
    close: "Schließen"
  },
  es: {
    title: "Gestión de Inventario",
    subTitle: "Niveles de stock, alertas de stock mínimo y tasas de impuestos",
    exportCsv: "Exportar Datos CSV",
    addProduct: "Añadir Producto",
    totalProducts: "Total de Artículos",
    totalValue: "Valor Estimado",
    lowStock: "Artículos Stock Bajo",
    outOfStock: "Artículos Agotados",
    searchPlaceholder: "Buscar en almacén...",
    allCategories: "Todas las Categorías",
    allStockStatus: "Todos los Estados",
    inStockStatus: "Disponible",
    lowStockStatus: "Stock Bajo",
    outStockStatus: "Agotado",
    sortName: "Ordenar por Nombre",
    sortPriceAsc: "Precio: Menor a Mayor",
    sortPriceDesc: "Precio: Mayor a Menor",
    sortQtyAsc: "Cantidad: Menor primero",
    emptyTitle: "Almacén Vacío",
    emptySub: "Cargue los productos por defecto o agregue artículos manualmente para empezar.",
    importDemo: "Cargar Productos de Prueba",
    addManual: "Añadir Manualmente",
    thProduct: "Producto",
    thBarcode: "Código de Barras",
    thCategory: "Categoría",
    thPrice: "Precio Venta",
    thCost: "Costo de Compra",
    thTax: "Impuestos",
    thStock: "Cantidad",
    thActions: "Acciones",
    statOut: "Agotado",
    statLow: "Bajo",
    statSafe: "Seguro",
    btnEditTitle: "Editar detalles del artículo",
    btnDeleteTitle: "Eliminar artículo",
    default: "Por defecto",
    alertNameRequired: "¡Por favor, introduzca el nombre del producto!",
    alertInvalidPrice: "Precio no válido: escriba un precio de venta correcto",
    confirmDelete: "¿Seguro que desea eliminar permanentemente este producto del almacén?",
    modalEditTitle: "Editar detalles del producto",
    modalAddTitle: "Añadir Artículo al Inventario",
    modalSub: "Introduzca los datos principales, IVA y stock de inicio",
    lblProductName: "Nombre Completo del Producto *",
    phProductName: "ej: Doble Espresso Mezcla Colombiana",
    lblEmoji: "Icono / Emoji",
    lblBarcode: "Código de barras (ID)",
    lblCategory: "Categoría (Grupo)",
    phCategory: "ej: Bebidas calientes",
    lblPrice: "Precio de Venta al Público *",
    lblCost: "Precio Coste de Compra",
    lblQty: "Stock de Inicio",
    lblMinQty: "Límite Alerta Stock",
    lblTaxClass: "Clase de IVA Aplicada",
    customTaxOption: "Otro tipo de IVA mofificado",
    lblCustomTax: "Carga Impositiva Persona del IVA (%)",
    lblDesc: "Notas de Cocina o Receta",
    phDesc: "Opcional...",
    btnSave: "💾 Guardar cambios de artículo",
    btnCancel: "Cancelar",
    selectEmoji: "Seleccionar Icono",
    close: "Cerrar"
  },
  hi: {
    title: "स्टॉक और सूची प्रबंधन",
    subTitle: "इन्वेंट्री स्तर, अलर्ट सीमा और टैक्स सेटिंग ट्रैक करें",
    exportCsv: "CSV डेटा निर्यात करें",
    addProduct: "नया उत्पाद जोड़ें",
    totalProducts: "कुल उत्पाद",
    totalValue: "अनुमानित कुल लागत",
    lowStock: "कम स्टॉक उत्पाद",
    outOfStock: "स्टॉक खत्म उत्पाद",
    searchPlaceholder: "स्टॉक में त्वरित खोज करें...",
    allCategories: "सभी श्रेणियां",
    allStockStatus: "सभी स्टॉक स्थितियां",
    inStockStatus: "स्टॉक में है",
    lowStockStatus: "कम स्टॉक है",
    outStockStatus: "स्टॉक समाप्त",
    sortName: "नाम से छाँटें",
    sortPriceAsc: "कीमत: कम से अधिक",
    sortPriceDesc: "कीमत: अधिक से कम",
    sortQtyAsc: "मात्रा: कम पहले",
    emptyTitle: "स्टॉक खाली है",
    emptySub: "तुरंत बिक्री शुरू करने या कस्टम आइटम जोड़ने के लिए कृपया डेमो उत्पाद लोड करें।",
    importDemo: "चर्चित डेमो उत्पाद लोड करें",
    addManual: "मैन्युअल रूप से जोड़ें",
    thProduct: "उत्पाद",
    thBarcode: "बारकोड",
    thCategory: "श्रेणी",
    thPrice: "बिक्री मूल्य",
    thCost: "क्रय लागत",
    thTax: "कर",
    thStock: "वर्तमान स्टॉक",
    thActions: "नियंत्रण",
    statOut: "समाप्त",
    statLow: "कम",
    statSafe: "सुरक्षित",
    btnEditTitle: "विवरण संपादित करें",
    btnDeleteTitle: "उत्पाद हटाएं",
    default: "डिफ़ॉल्ट",
    alertNameRequired: "कृपया उत्पाद का नाम दर्ज करें!",
    alertInvalidPrice: "अमान्य इनपुट: कृपया एक सही बिक्री मूल्य दर्ज करें",
    confirmDelete: "क्या आप वाकई इस उत्पाद को हमेशा के लिए हटाना चाहते हैं?",
    modalEditTitle: "उत्पाद विवरण संपादित करें",
    modalAddTitle: "स्टॉक में नया उत्पाद जोड़ें",
    modalSub: "मूल डेटा दर्ज करें, टैक्स दर और शुरुआती स्टॉक कॉन्फ़िगर करें",
    lblProductName: "उत्पाद का पूरा नाम *",
    phProductName: "उदा: कोलंबियन मिक्स डबल एस्प्रेसो",
    lblEmoji: "आइकन (प्रतीक)",
    lblBarcode: "बारकोड (ID)",
    lblCategory: "श्रेणी (समूह)",
    phCategory: "उदा: गर्म पेय",
    lblPrice: "खुदरा बिक्री मूल्य *",
    lblCost: "मूल क्रय मूल्य",
    lblQty: "प्रारंभिक स्टॉक उपलब्धता",
    lblMinQty: "कम स्टॉक अलर्ट सीमा",
    lblTaxClass: "अधिकृत कर श्रेणी",
    customTaxOption: "अन्य (कस्टम टैक्स %)",
    lblCustomTax: "निर्धारित कस्टम टैक्स दर (%)",
    lblDesc: "उत्पादन और रसोई नोट्स",
    phDesc: "वैकल्पिक...",
    btnSave: "💾 आइटम सहेजें और सिंक करें",
    btnCancel: "रद्द करें",
    selectEmoji: "आइकन चुनें",
    close: "बंद करें"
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

export const InventoryView: React.FC<InventoryViewProps> = ({
  products,
  taxClasses,
  currency,
  defaultTaxRate,
  lowStockAlertLimit,
  onSaveProduct,
  onDeleteProduct,
  onExportCSV,
  onImportSamples,
  currentLang = "ar",
  onNavigate,
  onBulkImportProducts,
  storeName
}) => {
  const lang = currentLang && inventoryLocalT[currentLang] ? currentLang : "ar";
  const t = inventoryLocalT[lang];

  // Filters State
  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortField, setSortField] = useState("name");

  // Add/Edit Modal controls
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isExcelImportModalOpen, setIsExcelImportModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Camera Scanner States
  const [isSearchCameraOpen, setIsSearchCameraOpen] = useState(false);
  const [scanToast, setScanToast] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  
  const searchScannerRef = useRef<Html5Qrcode | null>(null);
  const sharedAudioRef = useRef<AudioContext | null>(null);

  const playBeep = () => {
    try {
      if (!sharedAudioRef.current) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          sharedAudioRef.current = new AudioContextClass();
        }
      }
      const audioCtx = sharedAudioRef.current;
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

  const handleSearchBarcodeScanned = async (scannedCode: string) => {
    const clean = normalizeBarcode(scannedCode);
    if (!clean) return;

    try { if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(35); } catch (_) {}
    playBeep();

    setQ(clean);

    if (searchScannerRef.current) {
      await stopCameraScanner(searchScannerRef);
    }

    setScanToast(lang === "ar" ? `تم البحث بباركود الكاميرا: ${clean}` : `Filtered by camera barcode: ${clean}`);
    setTimeout(() => setScanToast(null), 3000);
    setIsSearchCameraOpen(false);
  };

  // Search Camera Scanner Lifecycle Effect
  useEffect(() => {
    let isCancelled = false;

    if (isSearchCameraOpen) {
      const timer = setTimeout(async () => {
        try {
          const containerId = "reader-container-inventory-search";
          const container = document.getElementById(containerId);
          if (!container || isCancelled) return;

          if (searchScannerRef.current) {
            await stopCameraScanner(searchScannerRef);
          }
          container.innerHTML = "";

          const scanner = new Html5Qrcode(containerId);
          searchScannerRef.current = scanner;

          try {
            await scanner.start(
              { facingMode: "environment" },
              {
                fps: 15,
                qrbox: (w, h) => ({ width: Math.min(w * 0.8, 280), height: Math.min(h * 0.45, 140) })
              },
              (decodedText) => {
                try {
                  handleSearchBarcodeScanned(decodedText);
                } catch (e) {
                  console.error("Search scan handler error:", e);
                }
              },
              () => {}
            );
          } catch (err) {
            console.warn("Back camera failed, trying front camera...", err);
            if (isCancelled) return;
            await scanner.start(
              { facingMode: "user" },
              {
                fps: 15,
                qrbox: (w, h) => ({ width: Math.min(w * 0.8, 280), height: Math.min(h * 0.45, 140) })
              },
              (decodedText) => {
                try {
                  handleSearchBarcodeScanned(decodedText);
                } catch (e) {
                  console.error("Search scan handler error:", e);
                }
              },
              () => {}
            );
          }
        } catch (e) {
          console.error("Camera scanner error", e);
          if (!isCancelled) {
            setScanError(lang === "ar" ? "تعذر فتح الكاميرا للبحث." : "Camera access denied.");
          }
        }
      }, 300);

      return () => {
        isCancelled = true;
        clearTimeout(timer);
        stopCameraScanner(searchScannerRef);
      };
    } else {
      stopCameraScanner(searchScannerRef);
    }
  }, [isSearchCameraOpen]);

  // Modal editing product
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const activeProducts = useMemo(() => {
    return products.filter((p) => !p.is_deleted);
  }, [products]);

  const categories = useMemo(() => {
    return Array.from(new Set(activeProducts.map((p) => p.category)));
  }, [activeProducts]);

  const stockStatus = (p: Product) => {
    if (p.qty <= 0) return "out";
    const effectiveMin = (p.minQty !== undefined && p.minQty !== null && !isNaN(p.minQty)) ? p.minQty : lowStockAlertLimit;
    if (p.qty <= effectiveMin) return "low";
    return "in";
  };

  const filteredProducts = useMemo(() => {
    const qNorm = q ? normalizeGeneral(normalizeArabic(convertArabicNumerals(q))) : "";

    let list = activeProducts.filter((p) => {
      let matchStatus = true;
      if (statusFilter) {
        if (statusFilter === "expired") {
          const exp = getExpiryStatus(p);
          matchStatus = exp?.status === "expired";
        } else if (statusFilter === "expiring_soon") {
          const exp = getExpiryStatus(p);
          matchStatus = exp?.status === "warning";
        } else {
          matchStatus = stockStatus(p) === statusFilter;
        }
      }

      if (!qNorm) {
        const matchCat = !catFilter || p.category === catFilter;
        return matchCat && matchStatus;
      }
      
      const pNameNorm = normalizeGeneral(normalizeArabic(p.name));
      const pCatNorm = normalizeGeneral(normalizeArabic(p.category || ""));
      const pBarcodeNorm = normalizeBarcode(p.barcode);
      const qBarcodeNorm = normalizeBarcode(qNorm);

      const expiryInfo = getExpiryStatus(p);
      const matchExpirySearch = (qNorm.includes("صلاحية") || qNorm.includes("expire") || qNorm.includes("انته")) && expiryInfo && expiryInfo.status !== "ok";

      const matchSearch =
        pNameNorm.includes(qNorm) ||
        (pBarcodeNorm && qBarcodeNorm && pBarcodeNorm.includes(qBarcodeNorm)) ||
        pCatNorm.includes(qNorm) ||
        !!matchExpirySearch;

      const matchCat = !catFilter || p.category === catFilter;
      return matchSearch && matchCat && matchStatus;
    });

    if (sortField === "price-asc") list.sort((a, b) => a.price - b.price);
    else if (sortField === "price-desc") list.sort((a, b) => b.price - a.price);
    else if (sortField === "stock-asc") list.sort((a, b) => a.qty - b.qty);
    else list.sort((a, b) => a.name.localeCompare(b.name, "ar"));

    return list;
  }, [activeProducts, q, catFilter, statusFilter, sortField, lowStockAlertLimit]);

  const stats = useMemo(() => {
    const total = activeProducts.length;
    const value = activeProducts.reduce((sum, p) => sum + (p.cost || 0) * p.qty, 0);
    const low = activeProducts.filter((p) => {
      const effectiveMin = (p.minQty !== undefined && p.minQty !== null && !isNaN(p.minQty)) ? p.minQty : lowStockAlertLimit;
      return p.qty > 0 && p.qty <= effectiveMin;
    }).length;
    const out = activeProducts.filter((p) => p.qty <= 0).length;

    let expiredCount = 0;
    let warningCount = 0;
    activeProducts.forEach((p) => {
      const exp = getExpiryStatus(p);
      if (exp) {
        if (exp.status === "expired") expiredCount++;
        else if (exp.status === "warning") warningCount++;
      }
    });

    return { total, value, low, out, expiredCount, warningCount };
  }, [activeProducts, lowStockAlertLimit]);

  const openAdd = () => {
    setEditingProduct(null);
    setIsModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setIsModalOpen(true);
  };

  const handleSaveProductFromModal = (id: number | null, payload: Partial<Product>) => {
    onSaveProduct(id, payload);
    setIsModalOpen(false);
  };

  return (
    <div className={`p-6 min-h-full flex flex-col space-y-5 overflow-y-auto select-none pb-24 ${currentLang === "ar" ? "text-right" : "text-left"}`} dir={currentLang === "ar" ? "rtl" : "ltr"}>
      
      {/* Toast Feedback Banners */}
      {scanToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[10000] bg-emerald-950/90 border border-emerald-500/60 text-emerald-200 px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-black animate-bounce no-print">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          <span>{scanToast}</span>
        </div>
      )}

      {scanError && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[10000] bg-rose-950/90 border border-rose-500/60 text-rose-200 px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-black animate-shake no-print">
          <AlertCircle size={16} className="text-rose-400 shrink-0" />
          <span>{scanError}</span>
          <button type="button" onClick={() => setScanError(null)} className="text-rose-400 hover:text-white mr-1">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Title section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h2 className="text-xl font-black bg-gradient-to-l from-white to-neutral-250 bg-clip-text text-transparent">
            {t.title}
          </h2>
          <p className="text-[11px] text-neutral-500 mt-1">{t.subTitle}</p>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          {onNavigate && (
            <button
              onClick={() => onNavigate("pos")}
              className="flex items-center gap-1.5 px-3 py-2 bg-neutral-900 hover:bg-neutral-850 border border-neutral-850 rounded-xl text-xs text-neutral-350 cursor-pointer transition-all active:scale-95"
            >
              {currentLang === "ar" ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
              <span>{currentLang === "ar" ? "الرئيسية" : "Home"}</span>
            </button>
          )}

          {/* BULK IMPORT FROM EXCEL BUTTON */}
          <button
            type="button"
            onClick={() => setIsExcelImportModalOpen(true)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black px-3.5 py-2.5 rounded-xl text-xs shadow-md shadow-emerald-600/20 cursor-pointer transition-all active:scale-95"
            title={lang === "ar" ? "استيراد كتالوج كامل من ملف إكسل (.xlsx أو .csv) يدعم أكثر من 1000 منتج دفعة واحدة" : "Bulk import products from Excel file"}
          >
            <FileSpreadsheet size={15} />
            <span>{lang === "ar" ? "استيراد من إكسل 📥" : "Import Excel 📥"}</span>
          </button>

          {/* EXCEL DIRECT EXPORT BUTTON */}
          <button
            type="button"
            onClick={() => exportProductsToExcel(products, storeName || "المتجر", currency)}
            className="flex items-center gap-2 bg-teal-600 hover:bg-teal-500 text-white font-bold px-3.5 py-2.5 rounded-xl text-xs shadow-md shadow-teal-600/20 cursor-pointer transition-all active:scale-95"
            title={lang === "ar" ? "تصدير كافة المنتجات بأسعارها والمخزون في ملف إكسل رسمي (.xlsx)" : "Export products to Excel file"}
          >
            <FileDown size={15} />
            <span>{lang === "ar" ? "تصدير لإكسل 📗" : "Export Excel 📗"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              openAdd();
            }}
            className="flex items-center gap-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 font-black px-3.5 py-2.5 rounded-xl text-xs cursor-pointer transition-all active:scale-97"
            title={lang === "ar" ? "فتح النافذة مع تشغيل الكاميرا مباشرة لمسح باركود المنتج" : "Scan product barcode with camera to add"}
          >
            <Camera size={15} className="animate-pulse" />
            <span>{lang === "ar" ? "مسح كود 📷" : "Scan Code"}</span>
          </button>
          
          <button
            type="button"
            onClick={openAdd}
            className="flex items-center gap-2 bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-black px-4 py-2.5 rounded-xl text-xs hover:brightness-105 active:scale-97 cursor-pointer transition-all shadow-md"
          >
            <PlusCircle size={15} />
            <span>{t.addProduct}</span>
          </button>
        </div>
      </div>

      {/* Analytics stats metrics row grid with icons */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
        <div className="bg-bg-card border border-neutral-900 duration-150 p-4 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-neutral-500 block mb-0.5 font-bold">{t.totalProducts}</span>
            <span className="text-2xl font-black text-orange-500">{stats.total}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500">
            <Boxes className="w-5 h-5" />
          </div>
        </div>
        
        <div className="bg-bg-card border border-neutral-900 duration-150 p-4 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-neutral-500 block mb-0.5 font-bold">{t.totalValue}</span>
            <span className="text-2xl font-black text-amber-400">{stats.value.toFixed(0)} <span className="text-xs">{currency}</span></span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        <div className={`transition-all duration-300 p-4 rounded-2xl border flex items-center justify-between ${
          stats.low > 0 
            ? "bg-amber-950/20 border-amber-500/70 shadow-[0_0_15px_rgba(245,158,11,0.15)] animate-pulse" 
            : "bg-bg-card border-neutral-900"
        }`}>
          <div>
            <span className="text-[10px] text-neutral-500 block mb-0.5 font-bold flex items-center gap-1.5">
              <span className={stats.low > 0 ? "text-amber-400" : ""}>{t.lowStock}</span>
              {stats.low > 0 && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />}
            </span>
            <span className={`text-2xl font-black ${stats.low > 0 ? "text-amber-400" : "text-amber-400/70"}`}>{stats.low}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-bg-card border border-neutral-900 duration-150 p-4 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-neutral-500 block mb-0.5 font-bold flex items-center gap-1">
              <span>{t.outOfStock}</span>
            </span>
            <span className="text-2xl font-black text-red-500">{stats.out}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500">
            <Trash2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Expiry Warning Alerts Banner */}
      {(stats.expiredCount > 0 || stats.warningCount > 0) && (
        <div className="bg-amber-950/20 border border-amber-500/30 rounded-2xl p-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">⚠️</span>
            <div className="text-start sm:text-left">
              <span className="block text-xs font-black text-amber-200">
                {currentLang === "ar" ? "تنبيه صلاحية المنتجات والمواد" : "Product Expiry Warning Alert"}
              </span>
              <span className="block text-[10px] text-neutral-400 mt-0.5 leading-relaxed">
                {currentLang === "ar" 
                  ? `هناك عدد (${stats.expiredCount}) منتجات منتهية الصلاحية تماماً، وعدد (${stats.warningCount}) منتجات تقترب من تاريخ انتهاء الصلاحية المخطط له.`
                  : `There are (${stats.expiredCount}) fully expired products, and (${stats.warningCount}) products approaching their scheduled expiry dates.`}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setStatusFilter("expired");
            }}
            className="text-[10px] bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-extrabold border border-amber-500/20 rounded-xl px-3 py-1.5 transition-all self-end sm:self-auto cursor-pointer"
          >
            {currentLang === "ar" ? "تصفية المنتجات المنتهية 🔍" : "Filter Expired Items 🔍"}
          </button>
        </div>
      )}

      {/* Filters Area */}
      <div className="bg-white border border-slate-200 p-4 rounded-2xl flex flex-col gap-3 shrink-0 shadow-xs">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-grow max-w-xs flex items-center gap-1.5">
            <div className="relative w-full">
              <input
                type="text"
                placeholder={t.searchPlaceholder}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className={`w-full bg-slate-50 border border-slate-300 py-2 rounded-xl text-xs font-bold text-black outline-none placeholder-slate-400 focus:border-brand-primary focus:bg-white ${currentLang === "ar" ? "pl-3 pr-8" : "pl-8 pr-3"}`}
                style={{ color: "#000000" }}
              />
              <Search size={14} className={`absolute top-1/2 -translate-y-1/2 text-slate-500 ${currentLang === "ar" ? "right-2.5" : "left-2.5"}`} />
            </div>
            
            <button
              type="button"
              onClick={() => setIsSearchCameraOpen(!isSearchCameraOpen)}
              className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-1 shrink-0 ${
                isSearchCameraOpen
                  ? "bg-amber-500 text-black border-amber-400 font-bold"
                  : "bg-slate-50 border-slate-300 text-slate-700 hover:text-amber-700 hover:border-amber-400 font-bold"
              }`}
              title={lang === "ar" ? "مسح باركود المنتج بالكاميرا للبحث السريع" : "Scan product barcode with camera to search"}
            >
              <Camera size={15} />
              <span className="text-[10px] font-bold hidden sm:inline">{lang === "ar" ? "كاميرا" : "Camera"}</span>
            </button>
          </div>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-900 cursor-pointer focus:outline-none focus:bg-white"
            style={{ color: "#0f172a" }}
          >
            <option value="">{t.allCategories}</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-900 cursor-pointer focus:outline-none focus:bg-white"
            style={{ color: "#0f172a" }}
          >
            <option value="">{t.allStockStatus}</option>
            <option value="in">{t.inStockStatus}</option>
            <option value="low">{t.lowStockStatus}</option>
            <option value="out">{t.outStockStatus}</option>
            <option value="expired">{t.expiredStatus || "Expired"}</option>
            <option value="expiring_soon">{t.expiringSoonStatus || "Expiring Soon"}</option>
          </select>

          <select
            value={sortField}
            onChange={(e) => setSortField(e.target.value)}
            className="bg-slate-50 border border-slate-300 px-3 py-2 rounded-xl text-xs font-bold text-slate-900 cursor-pointer focus:outline-none focus:bg-white"
            style={{ color: "#0f172a" }}
          >
            <option value="name">{t.sortName}</option>
            <option value="price-asc">{t.sortPriceAsc}</option>
            <option value="price-desc">{t.sortPriceDesc}</option>
            <option value="stock-asc">{t.sortQtyAsc}</option>
          </select>
        </div>

        {/* Live Search Camera Viewfinder Overlay */}
        {isSearchCameraOpen && (
          <div className="bg-slate-950 border-2 border-amber-500/50 rounded-2xl p-3 space-y-2 relative animate-fade-in text-white">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-amber-400 flex items-center gap-1.5">
                <Camera size={14} className="animate-pulse" />
                <span>{lang === "ar" ? "مسح باركود بالكميرة للبحث عن المنتج بالمخزون" : "Scan product barcode with camera to filter inventory"}</span>
              </span>
              <button
                type="button"
                onClick={() => setIsSearchCameraOpen(false)}
                className="text-neutral-400 hover:text-white bg-neutral-900 p-1 rounded-lg border border-neutral-800"
              >
                <X size={14} />
              </button>
            </div>

            <div className="relative w-full aspect-[21/9] sm:aspect-[24/8] max-h-44 rounded-xl bg-black border border-neutral-800 overflow-hidden flex items-center justify-center">
              <div id="reader-container-inventory-search" className="w-full h-full" />
              <div className="absolute inset-0 pointer-events-none border-2 border-amber-500/30 rounded-xl flex items-center justify-center">
                <div className="w-56 h-20 border-2 border-amber-400 rounded-lg shadow-[0_0_15px_rgba(245,158,11,0.4)] animate-pulse flex items-center justify-center">
                  <div className="w-full h-0.5 bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
                </div>
              </div>
            </div>
            <p className="text-[10px] text-slate-400 text-center font-bold">
              {lang === "ar" ? "وجه كاميرا الهاتف أو الكمبيوتر نحو الباركود لفلترة قائمة المخزون تلقائياً" : "Point camera at product code to filter inventory automatically"}
            </p>
          </div>
        )}
      </div>

      {/* Main Table view of the inventory catalog list */}
      <div className="flex-grow bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col min-h-[450px] lg:h-[600px] shrink-0 shadow-xs">
        {activeProducts.length === 0 ? (
          /* Empty onboarding help guidelines */
          <div className="flex-grow flex flex-col items-center justify-center p-12 text-center animate-none">
            <span className="text-6xl block mb-4 animate-pulse">📦</span>
            <h4 className="font-extrabold text-sm text-slate-900 mb-1">{t.emptyTitle}</h4>
            <p className="text-[11px] text-slate-600 max-w-sm leading-relaxed mb-6">
              {t.emptySub}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={openAdd}
                className="bg-brand-primary text-white border border-brand-primary/30 px-6 py-2.5 rounded-xl text-xs font-bold cursor-pointer hover:bg-brand-primary/90 transition-all text-center animate-none"
              >
                {t.addManual}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-grow overflow-auto">
            <table className={`w-full text-xs ${currentLang === "ar" ? "text-right" : "text-left"}`}>
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-800 text-xs font-black">
                  <th className="p-3.5">{t.thProduct}</th>
                  <th className="p-3.5">{t.thBarcode}</th>
                  <th className="p-3.5">{t.thCategory}</th>
                  <th className={`p-3.5 ${currentLang === "ar" ? "text-center" : "text-left"}`}>{t.thPrice}</th>
                  <th className={`p-3.5 ${currentLang === "ar" ? "text-center" : "text-left"}`}>{t.thCost}</th>
                  <th className={`p-3.5 ${currentLang === "ar" ? "text-center" : "text-left"}`}>{t.thTax}</th>
                  <th className={`p-3.5 ${currentLang === "ar" ? "text-center" : "text-left"}`}>{t.thStock}</th>
                  <th className={`p-3.5 border-l border-slate-200 ${currentLang === "ar" ? "text-center" : "text-left"}`}>{t.thActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredProducts.map((p) => {
                  const stat = stockStatus(p);
                  const tc = p.taxClassId ? taxClasses.find((tcVal) => tcVal.id === p.taxClassId) : null;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50 duration-100 border-b border-slate-200">
                      <td className="p-3 font-bold text-black" style={{ color: "#000000" }}>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-base shrink-0">{p.emoji || "📦"}</span>
                            <span className="text-sm font-black text-black" style={{ color: "#000000" }}>{p.name}</span>
                            {p.isWeighted && (
                              <span className="text-[9px] bg-amber-100 text-amber-900 font-bold px-1.5 py-0.5 rounded border border-amber-300 shrink-0">
                                ⚖️ {p.unit === "g" ? (currentLang === "ar" ? "جرام" : "g") : (currentLang === "ar" ? "كجم" : "kg")}
                              </span>
                            )}
                          </div>
                          
                          {/* Expiry alerts & dates */}
                          {(() => {
                            const expiryInfo = getExpiryStatus(p);
                            if (!expiryInfo) return null;
                            if (expiryInfo.status === "expired") {
                              return (
                                <span className="text-[9px] font-black text-rose-800 bg-rose-100 border border-rose-200 rounded px-1.5 py-0.5 mt-1 w-max flex items-center gap-1">
                                  ⚠️ {currentLang === "ar" ? "منتهي الصلاحية!" : "Expired!"} ({p.expiryDate})
                                </span>
                              );
                            } else if (expiryInfo.status === "warning") {
                              return (
                                <span className="text-[9px] font-black text-amber-900 bg-amber-100 border border-amber-300 rounded px-1.5 py-0.5 mt-1 w-max flex items-center gap-1">
                                  ⏳ {currentLang === "ar" ? `ينتهي خلال ${expiryInfo.days} يوم` : `Expires in ${expiryInfo.days} days`} ({p.expiryDate})
                                </span>
                              );
                            }
                            return (
                              <span className="text-[9px] text-slate-600 mt-1 font-bold">
                                {currentLang === "ar" ? `صلاحية لغاية: ${p.expiryDate}` : `Expires: ${p.expiryDate}`}
                              </span>
                            );
                          })()}
                        </div>
                      </td>
                      <td className="p-3 text-slate-800 font-mono font-bold text-xs select-all" style={{ color: "#1e293b" }}>{p.barcode}</td>
                      <td className="p-3 text-slate-700 font-bold">
                        <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-300 text-xs font-bold whitespace-nowrap" style={{ color: "#1e293b" }}>
                          {p.category}
                        </span>
                      </td>
                      <td className={`p-3 font-black text-emerald-900 font-mono text-sm ltr ${currentLang === "ar" ? "text-center" : "text-left"}`}>{p.price.toFixed(2)}</td>
                      <td className={`p-3 text-slate-700 font-mono font-bold text-xs ltr ${currentLang === "ar" ? "text-center" : "text-left"}`}>{p.cost ? p.cost.toFixed(2) : "—"}</td>
                      <td className={`p-3 ${currentLang === "ar" ? "text-center" : "text-left"}`}>
                        <span className="text-xs px-2 py-0.5 rounded font-bold border" style={{ backgroundColor: tc ? tc.color + "18" : "#f1f5f9", borderColor: tc ? tc.color + "40" : "#cbd5e1", color: tc ? tc.color : "#334155" }}>
                          {tc ? tc.name : p.taxRate !== undefined ? `${p.taxRate}%` : t.default}
                        </span>
                      </td>
                      <td className={`p-3 ${currentLang === "ar" ? "text-center" : "text-left"}`}>
                        <div className={`flex items-center gap-2 ${currentLang === "ar" ? "justify-center" : "justify-start"}`}>
                          <span className={`text-xs font-black w-8 text-center ${stat === "out" ? "text-rose-700" : stat === "low" ? "text-amber-800" : "text-emerald-800"}`}>
                            {p.qty}
                          </span>
                          <span className={`text-[9px] font-black px-1.5 py-0.5 rounded border ${
                            stat === "out" 
                              ? "bg-rose-100 text-rose-800 border-rose-200" 
                              : stat === "low" 
                                ? "bg-amber-100 text-amber-900 border-amber-300" 
                                : "bg-emerald-100 text-emerald-900 border-emerald-300"
                          }`}>
                            {stat === "out" ? t.statOut : stat === "low" ? t.statLow : t.statSafe}
                          </span>
                        </div>
                      </td>
                      <td className={`p-3 ${currentLang === "ar" ? "text-center" : "text-left"}`}>
                        <div className={`flex items-center gap-1 ${currentLang === "ar" ? "justify-center" : "justify-start"}`}>
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="p-1.5 rounded-lg border border-slate-300 hover:border-brand-primary text-slate-700 hover:text-brand-primary bg-slate-50 cursor-pointer animate-none"
                            title={t.btnEditTitle}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(t.confirmDelete)) onDeleteProduct(p.id);
                            }}
                            className="p-1.5 rounded-lg border border-slate-300 hover:border-rose-500 text-slate-700 hover:text-rose-600 bg-slate-50 cursor-pointer animate-none"
                            title={t.btnDeleteTitle}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* PRODUCT FORM MODAL - FAST, ISOLATED, ZERO-LAG */}
      <ProductEditModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        product={editingProduct}
        onSave={handleSaveProductFromModal}
        taxClasses={taxClasses}
        defaultTaxRate={defaultTaxRate}
        lowStockAlertLimit={lowStockAlertLimit}
        existingCategories={categories}
        currentLang={lang}
        t={t}
      />

      {/* BULK EXCEL PRODUCTS IMPORT MODAL (1000+ PRODUCTS) */}
      <ExcelProductImportModal
        isOpen={isExcelImportModalOpen}
        onClose={() => setIsExcelImportModalOpen(false)}
        existingProducts={products}
        onImportComplete={(imported, mode) => {
          if (onBulkImportProducts) {
            onBulkImportProducts(imported, mode);
          }
        }}
        currency={currency}
        currentLang={lang as any}
      />

    </div>
  );
};
