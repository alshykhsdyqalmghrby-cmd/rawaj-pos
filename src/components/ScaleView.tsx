/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from "react";
import { 
  Scale, 
  Plus, 
  Search, 
  ShoppingCart, 
  Printer, 
  RefreshCw, 
  Check, 
  Edit3, 
  Trash2, 
  Sparkles, 
  TrendingUp, 
  Boxes, 
  Coins, 
  Receipt, 
  ArrowRight, 
  Tag, 
  Percent, 
  X,
  AlertTriangle,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  Zap,
  ShoppingBag,
  Info,
  Usb,
  Bluetooth,
  Unlink,
  Settings,
  HelpCircle,
  Layers,
  ExternalLink
} from "lucide-react";
import { Product, Sale, InvoiceItem } from "../types";
import { LanguageCode, getTranslatedCurrency } from "../translations";
import { scaleManager, ScaleReading, SCALE_PROFILES, SerialProfile } from "../utils/scaleManager";
import { ScaleTroubleshootModal } from "./ScaleTroubleshootModal";

interface ScaleViewProps {
  products: Product[];
  sales: Sale[];
  invoice?: InvoiceItem[];
  currency: string;
  currentLang: LanguageCode;
  onSaveProduct: (id: number | null, data: Partial<Product>) => void;
  onAddToInvoice: (productId: number, customQty?: number, customUnit?: string) => void;
  onRemoveInvoiceItem?: (index: number) => void;
  onChInvoiceQty?: (index: number, newQty: number) => void;
  onClearInvoice?: () => void;
  onReprintReceipt?: (sale: Sale) => void;
  onNavigateToPos?: () => void;
}

export const ScaleView: React.FC<ScaleViewProps> = ({
  products,
  sales,
  invoice = [],
  currency,
  currentLang = "ar",
  onSaveProduct,
  onAddToInvoice,
  onRemoveInvoiceItem,
  onChInvoiceQty,
  onClearInvoice,
  onReprintReceipt,
  onNavigateToPos
}) => {
  const isRtl = currentLang === "ar";
  const translatedCurrency = getTranslatedCurrency(currency, currentLang);

  // Active weighted products list
  const weightedProducts = useMemo(() => {
    return products.filter((p) => !p.is_deleted && p.isWeighted);
  }, [products]);

  // Live Scale Station State
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(
    weightedProducts.length > 0 ? weightedProducts[0] : null
  );
  const [unitPrice, setUnitPrice] = useState<number>(
    weightedProducts.length > 0 ? weightedProducts[0].price : 100
  );
  const [weightKg, setWeightKg] = useState<number>(0.000);
  const [tareGrams, setTareGrams] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [addedToast, setAddedToast] = useState<{ name: string; weight: number; price: number } | null>(null);

  // Hardware Scale State
  const [isScaleConnected, setIsScaleConnected] = useState<boolean>(scaleManager.getIsConnected());
  const [scaleDeviceName, setScaleDeviceName] = useState<string>(scaleManager.getActiveDeviceName());
  const [isWeightStable, setIsWeightStable] = useState<boolean>(true);
  const [isConnectingScale, setIsConnectingScale] = useState<boolean>(false);
  const [isRequestingWeight, setIsRequestingWeight] = useState<boolean>(false);
  const [scaleError, setScaleError] = useState<string | null>(null);
  const [showHardwareSettings, setShowHardwareSettings] = useState<boolean>(false);
  const [showTroubleshootModal, setShowTroubleshootModal] = useState<boolean>(false);
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    scaleManager.getConfig().profileId || "avery_9600_7e1"
  );
  const [rawLogs, setRawLogs] = useState<string[]>(scaleManager.getRawLogs());

  // Subscribe to hardware scale
  useEffect(() => {
    const unsubWeight = scaleManager.subscribeWeight((reading: ScaleReading) => {
      if (scaleManager.getIsConnected() || reading.source !== "manual") {
        setWeightKg(reading.weightKg);
        setKgInput(reading.weightKg.toFixed(3));
        setGramsInput(String(reading.weightGrams));
        setIsWeightStable(reading.isStable);
      }
    });

    const unsubStatus = scaleManager.subscribeStatus((connected, name, err) => {
      setIsScaleConnected(connected);
      setScaleDeviceName(name);
      setScaleError(err || null);
    });

    const unsubLogs = scaleManager.subscribeRawLogs((logs) => {
      setRawLogs(logs);
    });

    scaleManager.tryAutoReconnectSerial();

    return () => {
      unsubWeight();
      unsubStatus();
      unsubLogs();
    };
  }, []);
  const [activeBarcodeSticker, setActiveBarcodeSticker] = useState<{
    name: string;
    weight: number;
    pricePerKg: number;
    total: number;
    plu: string;
    barcode: string;
    date: string;
  } | null>(null);

  // Manual Input Modes
  const [gramsInput, setGramsInput] = useState<string>("0");
  const [kgInput, setKgInput] = useState<string>("0.000");

  // Modal Form State
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("خضروات وفواكه");
  const [formPrice, setFormPrice] = useState("10");
  const [formCost, setFormCost] = useState("7");
  const [formQty, setFormQty] = useState("50");
  const [formMinQty, setFormMinQty] = useState("5");
  const [formPlu, setFormPlu] = useState("");
  const [formTare, setFormTare] = useState("0");
  const [formEmoji, setFormEmoji] = useState("⚖️");

  // Effective net weight (minus tare)
  const netWeight = Math.max(0, Number((weightKg - tareGrams / 1000).toFixed(3)));
  const finalPrice = Math.round(netWeight * unitPrice * 100) / 100;

  // Sync inputs with weightKg state
  const handleSetWeight = (newWeightKg: number) => {
    const clamped = Math.max(0, Number(newWeightKg.toFixed(3)));
    setWeightKg(clamped);
    setKgInput(clamped.toFixed(3));
    setGramsInput(String(Math.round(clamped * 1000)));
  };

  const handleGramsChange = (valStr: string) => {
    setGramsInput(valStr);
    const g = parseFloat(valStr);
    if (!isNaN(g) && g >= 0) {
      const kg = g / 1000;
      setWeightKg(kg);
      setKgInput(kg.toFixed(3));
    }
  };

  const handleKgChange = (valStr: string) => {
    setKgInput(valStr);
    const kg = parseFloat(valStr);
    if (!isNaN(kg) && kg >= 0) {
      setWeightKg(kg);
      setGramsInput(String(Math.round(kg * 1000)));
    }
  };

  const handleAdjustWeight = (deltaKg: number) => {
    const nextVal = Math.max(0, Number((weightKg + deltaKg).toFixed(3)));
    handleSetWeight(nextVal);
  };

  // Calculate total weight sold & sales per weighted product across all sales
  const productSalesMap = useMemo(() => {
    const map: Record<number, { totalSoldWeight: number; totalRevenue: number; ordersCount: number }> = {};
    
    sales.forEach((s) => {
      s.items.forEach((item) => {
        if (item.isWeighted || item.unit === "kg" || (item.qty % 1 !== 0)) {
          if (!map[item.id]) {
            map[item.id] = { totalSoldWeight: 0, totalRevenue: 0, ordersCount: 0 };
          }
          map[item.id].totalSoldWeight += item.qty;
          map[item.id].totalRevenue += item.qty * item.price;
          map[item.id].ordersCount += 1;
        }
      });
    });

    return map;
  }, [sales]);

  // Total summary metrics
  const totalStats = useMemo(() => {
    let totalKgSold = 0;
    let totalRevenue = 0;
    Object.values(productSalesMap).forEach((st: { totalSoldWeight: number; totalRevenue: number; ordersCount: number }) => {
      totalKgSold += st.totalSoldWeight;
      totalRevenue += st.totalRevenue;
    });

    let topProduct: { name: string; kg: number } | null = null;
    let maxKg = 0;
    weightedProducts.forEach((p) => {
      const sold = productSalesMap[p.id]?.totalSoldWeight || 0;
      if (sold > maxKg) {
        maxKg = sold;
        topProduct = { name: p.name, kg: sold };
      }
    });

    return {
      totalProducts: weightedProducts.length,
      totalKgSold,
      totalRevenue,
      topProduct
    };
  }, [productSalesMap, weightedProducts]);

  // Recent weighted sales list
  const recentWeightedSales = useMemo(() => {
    return sales
      .filter((s) => s.items.some((item) => item.isWeighted || item.unit === "kg" || item.qty % 1 !== 0))
      .slice(0, 15);
  }, [sales]);

  // Filtered weighted products
  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return weightedProducts;
    const q = searchQuery.toLowerCase().trim();
    return weightedProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.scalePlu && p.scalePlu.includes(q))
    );
  }, [weightedProducts, searchQuery]);

  // Select a product into the live terminal
  const handleSelectProduct = (p: Product) => {
    setSelectedProduct(p);
    setUnitPrice(p.price);
    setTareGrams(p.tareWeight || 0);
  };

  // Simulate reading from physical scale
  const handleSimulateScale = () => {
    setIsSimulating(true);
    const weights = [0.245, 0.350, 0.480, 0.650, 0.820, 0.950, 1.150, 1.340, 1.750, 2.100];
    const picked = weights[Math.floor(Math.random() * weights.length)];
    setTimeout(() => {
      handleSetWeight(picked);
      setIsSimulating(false);
    }, 350);
  };

  // Add weighted item to POS invoice
  const handleAddToCart = () => {
    if (!selectedProduct) {
      alert(isRtl ? "⚠️ يرجى اختيار صنف موزون أولاً!" : "⚠️ Please select a weighted item first!");
      return;
    }
    if (netWeight <= 0) {
      alert(isRtl ? "⚠️ الرجاء إدخال وزن صحيح أكبر من الصفر!" : "⚠️ Please enter a valid weight!");
      return;
    }

    onAddToInvoice(selectedProduct.id, netWeight, "kg");
    
    setAddedToast({
      name: selectedProduct.name,
      weight: netWeight,
      price: finalPrice
    });

    setTimeout(() => setAddedToast(null), 4000);
  };

  // Generate Scale Barcode (Highest GS1 EAN-13 Standards: Prefix 20 + 5 digit PLU + 5 digit weight in grams + Checksum)
  const handleGenerateScaleBarcode = () => {
    if (!selectedProduct) return;
    const plu = selectedProduct.scalePlu || String(selectedProduct.id);
    const standardEan13 = scaleManager.generateScaleBarcode(plu, netWeight);
    
    setActiveBarcodeSticker({
      name: selectedProduct.name,
      weight: netWeight,
      pricePerKg: unitPrice,
      total: finalPrice,
      plu: String(plu).padStart(5, "0").slice(-5),
      barcode: standardEan13,
      date: new Date().toLocaleDateString(isRtl ? "ar-SA" : "en-US") + " " + new Date().toLocaleTimeString(isRtl ? "ar-SA" : "en-US", { hour: "2-digit", minute: "2-digit" })
    });
  };

  // Open modal for editing
  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setFormName(p.name);
    setFormCategory(p.category);
    setFormPrice(String(p.price));
    setFormCost(String(p.cost || ""));
    setFormQty(String(p.qty));
    setFormMinQty(String(p.minQty || 5));
    setFormPlu(p.scalePlu || "");
    setFormTare(String(p.tareWeight || 0));
    setFormEmoji(p.emoji || "⚖️");
    setShowAddModal(true);
  };

  // Open modal for new
  const handleOpenNew = () => {
    setEditingProduct(null);
    setFormName("");
    setFormCategory(isRtl ? "خضروات وفواكه" : "Vegetables & Fruits");
    setFormPrice("10");
    setFormCost("7");
    setFormQty("50");
    setFormMinQty("5");
    setFormPlu("");
    setFormTare("0");
    setFormEmoji("⚖️");
    setShowAddModal(true);
  };

  // Save product from modal
  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert(isRtl ? "⚠️ يرجى كتابة اسم الصنف!" : "⚠️ Please enter item name!");
      return;
    }
    const price = parseFloat(formPrice);
    if (isNaN(price) || price < 0) {
      alert(isRtl ? "⚠️ الرجاء إدخال سعر بيع صحيح!" : "⚠️ Please enter a valid price!");
      return;
    }

    const qty = parseFloat(formQty) || 0;
    const minQty = parseFloat(formMinQty) || 5;

    const payload: Partial<Product> = {
      name: formName.trim(),
      category: formCategory.trim() || (isRtl ? "عام" : "General"),
      price,
      cost: parseFloat(formCost) || 0,
      qty,
      minQty,
      isWeighted: true,
      unit: "kg",
      scalePlu: formPlu.trim() || undefined,
      tareWeight: parseFloat(formTare) || 0,
      emoji: formEmoji
    };

    onSaveProduct(editingProduct ? editingProduct.id : null, payload);
    setShowAddModal(false);

    if (qty <= minQty) {
      alert(
        isRtl 
          ? `⚠️ تنبيه مخزون: تم حفظ المنتج "${formName}" ولكن الكمية المدخلة (${qty} كجم) مساوية أو أقل من حد التنبيه (${minQty} كجم)!` 
          : `⚠️ Stock Alert: Saved "${formName}" with qty (${qty} KG) at or below alert limit (${minQty} KG)!`
      );
    }
  };

  // Invoice calculations
  const invoiceTotal = useMemo(() => {
    return invoice.reduce((acc, item) => acc + item.price * item.qty, 0);
  }, [invoice]);

  const invoiceItemsCount = useMemo(() => {
    return invoice.reduce((acc, item) => acc + (item.isWeighted ? 1 : item.qty), 0);
  }, [invoice]);

  return (
    <div 
      className={`min-h-full bg-slate-50 text-slate-800 p-4 sm:p-6 flex flex-col space-y-5 select-none pb-28 notranslate ${isRtl ? "text-right" : "text-left"}`} 
      dir={isRtl ? "rtl" : "ltr"}
      translate="no"
    >
      {/* Toast Alert for Cart Addition */}
      {addedToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-bounce border-2 border-emerald-400">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-black">✓</div>
          <div>
            <div className="text-xs font-bold text-emerald-100">
              {isRtl ? "تمت إضافة الصنف الموزون للفاتورة بنجاح!" : "Item added to cart!"}
            </div>
            <div className="text-sm font-black">
              {addedToast.name} • {addedToast.weight.toFixed(3)} كجم = {addedToast.price.toFixed(2)} {translatedCurrency}
            </div>
          </div>
          {onNavigateToPos && (
            <button
              onClick={onNavigateToPos}
              className="px-3 py-1.5 bg-yellow-400 text-slate-900 font-black text-xs rounded-xl hover:bg-yellow-300 transition-all cursor-pointer shadow-md mr-2"
            >
              {isRtl ? "عرض الفاتورة والكاشير ←" : "View POS Cart →"}
            </button>
          )}
        </div>
      )}

      {/* TOP HEADER: White Card with Green/Yellow Accents */}
      <div className="bg-white border-2 border-emerald-500/20 rounded-3xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Scale className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">
                {isRtl ? "الميزان" : "Scale"}
              </h1>
              <span className="bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-600" />
                <span>{isRtl ? "متصل مباشرة بالفاتورة" : "Live POS Linked"}</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              {isRtl 
                ? "اربط الميزان، اختر الصنف، وأضف الوزن للفاتورة مباشرة" 
                : "Connect the scale, pick an item, add the weight to the invoice"}
            </p>
          </div>
        </div>

        {/* Action Controls & POS Switcher */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleOpenNew}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-black transition-all cursor-pointer shadow-md shadow-emerald-600/20 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>{isRtl ? "إضافة صنف موزون جديد" : "New Weighed Item"}</span>
          </button>

          {onNavigateToPos && (
            <button
              onClick={onNavigateToPos}
              className="flex items-center gap-2 px-4 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-slate-950 rounded-2xl text-xs font-black transition-all cursor-pointer shadow-md shadow-yellow-400/20 active:scale-95"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>{isRtl ? "الذهاب إلى شاشة الكاشير (POS)" : "Open POS Register"}</span>
              {invoice.length > 0 && (
                <span className="bg-slate-950 text-yellow-400 px-1.5 py-0.5 rounded-full text-[10px] font-mono">
                  {invoice.length}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* LIVE INVOICE PREVIEW BAR (When Cart has items) */}
      {invoice.length > 0 && (
        <div className="bg-gradient-to-r from-emerald-50 via-white to-amber-50 border-2 border-emerald-400/40 rounded-3xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-slate-900 flex items-center gap-2">
                <span>{isRtl ? "الفاتورة النشطة الحالية للعميل:" : "Current Active POS Cart:"}</span>
                <span className="bg-emerald-600 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                  {invoiceItemsCount} {isRtl ? "أصناف" : "Items"}
                </span>
              </div>
              <div className="text-xs text-slate-600 mt-0.5 flex items-center gap-2">
                <span>{isRtl ? "إجمالي الفاتورة حتى الآن:" : "Total Cart Value:"}</span>
                <span className="text-emerald-700 font-mono font-black text-sm">
                  {invoiceTotal.toFixed(2)} {translatedCurrency}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 max-w-md overflow-x-auto py-1">
              {invoice.map((item, idx) => (
                <div key={idx} className="bg-white border border-slate-200 px-2.5 py-1 rounded-xl text-[11px] font-bold text-slate-700 flex items-center gap-1.5 shrink-0 shadow-2xs">
                  <span>{item.emoji || "🏷️"}</span>
                  <span className="max-w-[100px] truncate">{item.name}</span>
                  <span className="font-mono text-emerald-600 text-[10px]">
                    ({item.qty} {item.isWeighted ? (isRtl ? "كجم" : "kg") : (isRtl ? "ق" : "pcs")})
                  </span>
                  {onRemoveInvoiceItem && (
                    <button
                      onClick={() => onRemoveInvoiceItem(idx)}
                      className="text-slate-400 hover:text-red-500 p-0.5 rounded-md cursor-pointer"
                      title={isRtl ? "حذف من الفاتورة" : "Remove"}
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {onNavigateToPos && (
              <button
                onClick={onNavigateToPos}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl transition-all cursor-pointer shadow-sm shrink-0 flex items-center gap-1"
              >
                <span>{isRtl ? "متابعة الحساب" : "Checkout"}</span>
                <ArrowRight size={14} className={isRtl ? "rotate-180" : ""} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* STATS OVERVIEW CARDS: White Cards with Green/Yellow Badges */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 block">
              {isRtl ? "الأصناف الموزونة" : "Weighted Items"}
            </span>
            <span className="text-xl font-black text-slate-900 font-mono mt-0.5 block">
              {totalStats.totalProducts}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <Boxes className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 block">
              {isRtl ? "إجمالي الوزن المباع" : "Total Sold Weight"}
            </span>
            <span className="text-xl font-black text-emerald-700 font-mono mt-0.5 block">
              {totalStats.totalKgSold.toFixed(2)} <span className="text-xs text-slate-500 font-sans">{isRtl ? "كجم" : "KG"}</span>
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-yellow-100 text-yellow-800 flex items-center justify-center">
            <Scale className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 block">
              {isRtl ? "عائد مبيعات الميزان" : "Scale Sales Revenue"}
            </span>
            <span className="text-xl font-black text-emerald-700 font-mono mt-0.5 block">
              {totalStats.totalRevenue.toFixed(2)} <span className="text-xs text-slate-500 font-sans">{translatedCurrency}</span>
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <Coins className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 block">
              {isRtl ? "الأكثر طلباً بالوزن" : "Top Weighed Item"}
            </span>
            <span className="text-sm font-black text-slate-900 mt-0.5 truncate block max-w-[140px]">
              {totalStats.topProduct ? `${totalStats.topProduct.name}` : (isRtl ? "لا يوجد بعد" : "None")}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>


      {/* MAIN TWO-COLUMN WORKSPACE: Scale Terminal & Products Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* LEFT COLUMN: LIVE SCALE TERMINAL (5 Cols) */}
        <div className="lg:col-span-5 bg-white border-2 border-emerald-500/30 rounded-3xl p-5 shadow-md flex flex-col space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
              <h2 className="text-sm font-black text-slate-900">
                {isRtl ? "محطة الوزن والاحتساب الحي" : "Live Weighing Station"}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {!isScaleConnected ? (
                <button
                  type="button"
                  onClick={async () => {
                    setIsConnectingScale(true);
                    setScaleError(null);
                    try {
                      const prof = SCALE_PROFILES.find((p) => p.id === selectedProfileId) || SCALE_PROFILES[0];
                      const res = await scaleManager.connectSerial(prof);
                      if (!res.success) setScaleError(res.message);
                    } catch (err: any) {
                      setScaleError(err.message || "خطأ أثناء ربط كابل الميزان التسلسلي");
                    } finally {
                      setIsConnectingScale(false);
                    }
                  }}
                  disabled={isConnectingScale}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-xs active:scale-95"
                  title={isRtl ? "ربط ميزان كاشير إلكتروني بكابل تسلسلي (RS232 إلى USB)" : "Connect RS232 / USB Serial Scale"}
                >
                  <Usb size={14} />
                  <span>{isConnectingScale ? (isRtl ? "جاري الاتصال..." : "Connecting...") : (isRtl ? "🔌 ربط الميزان (Avery Berkel / USB)" : "Connect Scale")}</span>
                </button>
              ) : (
                <>
                  <span className="text-[11px] font-black text-emerald-700 bg-emerald-100 border border-emerald-300 px-2 py-1 rounded-xl flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>{scaleDeviceName || (isRtl ? "ميزان متصل" : "Connected")}</span>
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      setIsRequestingWeight(true);
                      await scaleManager.requestWeightFromScale();
                      setTimeout(() => setIsRequestingWeight(false), 500);
                    }}
                    disabled={isRequestingWeight}
                    className="px-2.5 py-1.5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                    title={isRtl ? "قراءة الوزن الآن من الميزان" : "Read Weight"}
                  >
                    <Zap size={13} className={isRequestingWeight ? "animate-spin" : ""} />
                    <span>{isRtl ? "قراءة الوزن" : "Read"}</span>
                  </button>
                  <button
                    onClick={async () => {
                      await scaleManager.disconnect();
                      setIsScaleConnected(false);
                      setScaleDeviceName("");
                    }}
                    title={isRtl ? "فصل اتصال الميزان" : "Disconnect"}
                    className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg cursor-pointer border border-red-200"
                  >
                    <Unlink size={13} />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setShowTroubleshootModal(true)}
                title={isRtl ? "مساعد فحص وحل مشاكل كابل الميزان والتعريفات" : "Scale Troubleshoot & Drivers"}
                className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer shadow-2xs transition-all"
              >
                <HelpCircle size={13} className="text-amber-700" />
                <span>{isRtl ? "مساعد الميزان 🛠️" : "Help 🛠️"}</span>
              </button>

              <button
                onClick={handleSimulateScale}
                disabled={isSimulating}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                title={isRtl ? "تجربة قراءة وزن عشوائي" : "Simulate Weight"}
              >
                <RefreshCw size={12} className={isSimulating ? "animate-spin text-emerald-600" : ""} />
                <span>{isRtl ? "تجربة" : "Test"}</span>
              </button>

              <button
                onClick={() => setShowHardwareSettings(!showHardwareSettings)}
                title={isRtl ? "إعدادات الميزان" : "Scale Settings"}
                className={`p-1.5 rounded-lg border text-slate-600 hover:text-slate-900 cursor-pointer ${showHardwareSettings ? "bg-slate-200 border-slate-300" : "bg-white border-slate-200"}`}
              >
                <Settings size={13} />
              </button>
            </div>
          </div>

          {/* Scale Error Feedback with Actionable Troubleshooting */}
          {scaleError && (
            <div className="bg-gradient-to-r from-rose-50 via-amber-50 to-white border-2 border-rose-300 p-3 rounded-2xl text-xs space-y-2 shadow-xs animate-fade-in">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 text-rose-950 font-bold">
                  <AlertTriangle className="text-rose-600 mt-0.5 shrink-0" size={16} />
                  <div>
                    <span className="font-black text-rose-950 block">{scaleError}</span>
                    <span className="text-[11px] text-slate-700 font-medium block mt-0.5">
                      💡 تأكد من النقر على اسم المنفذ في القائمة المنسدلة بأعلى المتصفح لتحديده أولاً ثم الضغط على "اتصال".
                    </span>
                  </div>
                </div>
                <button onClick={() => setScaleError(null)} className="text-slate-400 hover:text-slate-700 p-1">✕</button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-rose-200">
                <button
                  type="button"
                  onClick={() => setShowTroubleshootModal(true)}
                  className="px-3 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer transition-all"
                >
                  <HelpCircle size={13} className="text-amber-300" />
                  <span>فتح مساعد فحص الميزان والتعريفات 🛠️</span>
                </button>

                {typeof window !== "undefined" && window.self !== window.top && (
                  <a
                    href={typeof window !== "undefined" ? window.location.href : "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer no-underline"
                  >
                    <ExternalLink size={13} />
                    <span>فتح في نافذة متصفح مستقلة للاتصال الفوري ↗️</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Hardware Configuration Panel */}
          {showHardwareSettings && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs space-y-2">
              <div className="font-black text-slate-800 flex items-center gap-1.5">
                <Settings size={13} className="text-emerald-600" />
                <span>{isRtl ? "إعدادات الربط المباشر مع ميزان الكاشير:" : "Hardware Scale Setup:"}</span>
              </div>
              <div className="space-y-2 text-[11px]">
                <div>
                  <label className="text-slate-600 font-bold block mb-1">
                    {isRtl ? "طراز الميزان وإعدادات المنفذ التسلسلي:" : "Scale Model & Port Profile:"}
                  </label>
                  <select
                    value={selectedProfileId}
                    onChange={(e) => {
                      const newId = e.target.value;
                      setSelectedProfileId(newId);
                      const prof = SCALE_PROFILES.find((p) => p.id === newId);
                      if (prof) {
                        scaleManager.saveConfig({
                          profileId: prof.id,
                          baudRate: prof.baudRate,
                          dataBits: prof.dataBits,
                          parity: prof.parity,
                          stopBits: prof.stopBits
                        });
                      }
                    }}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800"
                  >
                    {SCALE_PROFILES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="text-[10px] text-slate-600 bg-white p-2 rounded-lg border border-slate-200">
                  💡 {isRtl ? "ميزان Avery Berkel IX 202 يستخدم عادةً بروتوكول 9600 - 7,E,1 أو 8,N,1. عند الضغط على زر الربط، سيتم استخدام هذا الإعداد تلقائياً." : "Direct reading from Avery Berkel, CAS, Toledo scales."}
                </div>
              </div>
            </div>
          )}

          {/* Selected Product Banner */}
          {selectedProduct ? (
            <div className="bg-gradient-to-r from-emerald-50 via-white to-amber-50 border border-emerald-300/60 p-3.5 rounded-2xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white border border-emerald-200 flex items-center justify-center text-2xl shadow-2xs">
                  {selectedProduct.emoji || "⚖️"}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-black text-slate-900">{selectedProduct.name}</span>
                    <span className="bg-emerald-100 text-emerald-800 text-[9px] font-black px-2 py-0.5 rounded-full">
                      {selectedProduct.category}
                    </span>
                  </div>
                  <div className="text-xs font-mono font-black text-emerald-700 mt-0.5">
                    {unitPrice.toFixed(2)} {translatedCurrency} / {isRtl ? "كيلوجرام" : "KG"}
                  </div>
                </div>
              </div>

              {/* Stock Warning Badge */}
              <div className="text-left">
                {selectedProduct.qty <= 0 ? (
                  <span className="bg-red-100 border border-red-300 text-red-700 text-[10px] font-black px-2 py-1 rounded-xl flex items-center gap-1">
                    <AlertTriangle size={12} />
                    <span>{isRtl ? "المخزون: نفد" : "Out of stock"}</span>
                  </span>
                ) : selectedProduct.qty <= (selectedProduct.minQty || 5) ? (
                  <span className="bg-amber-100 border border-amber-300 text-amber-800 text-[10px] font-black px-2 py-1 rounded-xl flex items-center gap-1">
                    <AlertTriangle size={12} />
                    <span>{isRtl ? `تنبيه: متبقي ${selectedProduct.qty} كجم` : `Low: ${selectedProduct.qty} kg`}</span>
                  </span>
                ) : (
                  <span className="bg-emerald-100 border border-emerald-300 text-emerald-800 text-[10px] font-black px-2 py-1 rounded-xl">
                    {isRtl ? `المتاح: ${selectedProduct.qty} كجم` : `Stock: ${selectedProduct.qty} kg`}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2">
              <Info size={16} className="text-amber-600 shrink-0" />
              <span>{isRtl ? "الرجاء اختيار صنف من قائمة الأصناف الموزونة على اليسار." : "Please select an item from the list."}</span>
            </div>
          )}

          {/* MAIN DIGITAL SCALE LCD SCREEN (High Contrast Green/Yellow) */}
          <div className="bg-gradient-to-b from-emerald-50/90 to-white border-2 border-emerald-500 rounded-3xl p-5 shadow-inner flex flex-col items-center justify-center relative overflow-hidden">
            <div className="w-full flex items-center justify-between text-[11px] font-bold text-slate-500 mb-1">
              <span className="flex items-center gap-1 text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>{isRtl ? "مؤشر الوزن الصافي" : "Net Weight LCD"}</span>
              </span>
              {tareGrams > 0 && (
                <span className="text-amber-700 font-bold bg-amber-100 px-2 py-0.5 rounded-md">
                  {isRtl ? `خصم العلبة: -${tareGrams}غ` : `Tare: -${tareGrams}g`}
                </span>
              )}
            </div>

            {/* Huge Weight Digits */}
            <div className="my-2 flex items-baseline gap-2 text-emerald-800 font-mono select-all">
              <span className="text-5xl sm:text-6xl font-black tracking-tight">{netWeight.toFixed(3)}</span>
              <span className="text-base sm:text-lg font-bold text-emerald-600 font-sans">
                {isRtl ? "كجم (KG)" : "KG"}
              </span>
            </div>

            {/* Calculated Final Price Display */}
            <div className="w-full mt-2 pt-3 border-t-2 border-dashed border-emerald-200 flex items-center justify-between">
              <div className="text-xs font-bold text-slate-600">
                {isRtl ? "الحساب النهائي المطلوب:" : "Total Item Price:"}
              </div>
              <div className="bg-amber-100 border border-amber-300 px-3.5 py-1 rounded-xl text-xl font-black text-amber-900 font-mono shadow-2xs">
                {finalPrice.toFixed(2)} <span className="text-xs text-amber-800 font-sans">{translatedCurrency}</span>
              </div>
            </div>

            {/* Real-time Hardware Avery Berkel Trigger Actions */}
            {!isScaleConnected ? (
              <button
                type="button"
                onClick={async () => {
                  setIsConnectingScale(true);
                  setScaleError(null);
                  try {
                    const prof = SCALE_PROFILES.find((p) => p.id === selectedProfileId) || SCALE_PROFILES[0];
                    const res = await scaleManager.connectSerial(prof);
                    if (!res.success) setScaleError(res.message);
                  } catch (err: any) {
                    setScaleError(err.message || "خطأ أثناء ربط كابل الميزان");
                  } finally {
                    setIsConnectingScale(false);
                  }
                }}
                disabled={isConnectingScale}
                className="w-full mt-3 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-2xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-98 transition-all"
              >
                <Usb size={16} />
                <span>{isConnectingScale ? (isRtl ? "جاري الاتصال بالميزان..." : "Connecting...") : (isRtl ? "🔌 ربط ميزان Avery Berkel (كابل RS232 / USB)" : "Connect Scale")}</span>
              </button>
            ) : (
              <div className="w-full mt-3 space-y-2">
                <button
                  type="button"
                  onClick={async () => {
                    setIsRequestingWeight(true);
                    await scaleManager.requestWeightFromScale();
                    setTimeout(() => setIsRequestingWeight(false), 500);
                  }}
                  disabled={isRequestingWeight}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 rounded-2xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-98 transition-all"
                >
                  <Zap size={16} className={isRequestingWeight ? "animate-spin" : ""} />
                  <span>{isRtl ? "⚡ قراءة الوزن الآن من الميزان (أو اضغط زر * في الميزان)" : "⚡ Read Weight Now from Scale"}</span>
                </button>

                <div className="bg-emerald-100/80 border border-emerald-300 rounded-xl px-3 py-1.5 text-[11px] text-emerald-950 font-bold flex items-center justify-between">
                  <span className="flex items-center gap-1.5 truncate">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                    <span className="truncate">{scaleDeviceName}</span>
                  </span>
                  <button
                    onClick={async () => {
                      await scaleManager.disconnect();
                      setIsScaleConnected(false);
                    }}
                    className="text-red-700 hover:underline shrink-0 text-[10px] font-black cursor-pointer mr-1"
                  >
                    {isRtl ? "فصل" : "Disconnect"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* USER REQUESTED: DIRECT EASY WEIGHT INPUT (Grams & KG inputs + Quick Steppers) */}
          <div className="bg-slate-100/80 border border-slate-200 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-600" />
                <span>{isRtl ? "كتابة الوزن المطلوب بسهولة (جرامات أو كيلو):" : "Manual Weight Entry (Grams or KG):"}</span>
              </span>
              <button
                onClick={() => handleSetWeight(0)}
                className="text-[10px] font-bold text-slate-500 hover:text-red-600 flex items-center gap-1 cursor-pointer"
                title={isRtl ? "تصفير" : "Zero"}
              >
                <RotateCcw size={11} />
                <span>{isRtl ? "تصفير" : "Zero"}</span>
              </button>
            </div>

            {/* Dual Inputs: Grams Input + KG Input */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-1">
                  {isRtl ? "✍️ اكتب بالجرامات (غ)" : "✍️ Enter in Grams (g)"}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="1"
                    min="1"
                    value={gramsInput}
                    onChange={(e) => handleGramsChange(e.target.value)}
                    placeholder="مثال: 350"
                    className="w-full bg-white border-2 border-emerald-400 focus:border-emerald-600 rounded-xl px-3 py-2 text-sm font-black font-mono text-slate-900 outline-none shadow-2xs"
                  />
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                    {isRtl ? "جرام" : "g"}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-1">
                  {isRtl ? "✍️ اكتب بالكيلو (كجم)" : "✍️ Enter in KG"}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    value={kgInput}
                    onChange={(e) => handleKgChange(e.target.value)}
                    placeholder="مثال: 0.350"
                    className="w-full bg-white border-2 border-amber-400 focus:border-amber-600 rounded-xl px-3 py-2 text-sm font-black font-mono text-slate-900 outline-none shadow-2xs"
                  />
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                    {isRtl ? "كجم" : "kg"}
                  </span>
                </div>
              </div>
            </div>

            {/* Fast Steppers (+/- 50g, 100g, 250g, 500g, 1kg) */}
            <div>
              <span className="text-[10px] font-bold text-slate-500 block mb-1.5">
                {isRtl ? "⚡ أزرار الزيادة والنقصان السريعة:" : "⚡ Fast Increments / Decrements:"}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: "-250غ", delta: -0.250 },
                  { label: "-100غ", delta: -0.100 },
                  { label: "-50غ", delta: -0.050 },
                  { label: "+50غ", delta: 0.050 },
                  { label: "+100غ", delta: 0.100 },
                  { label: "+250غ", delta: 0.250 },
                  { label: "+500غ", delta: 0.500 },
                  { label: "+1 كجم", delta: 1.000 },
                ].map((step, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleAdjustWeight(step.delta)}
                    className="px-2.5 py-1.5 bg-white hover:bg-emerald-50 border border-slate-300 hover:border-emerald-400 text-slate-800 text-[11px] font-bold rounded-lg transition-all cursor-pointer shadow-2xs active:scale-95"
                  >
                    {step.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Weight Presets Buttons */}
            <div>
              <span className="text-[10px] font-bold text-slate-500 block mb-1.5">
                {isRtl ? "📌 أوزان نموذجية جاهزة:" : "📌 Standard Weight Presets:"}
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: isRtl ? "ربع كيلو (0.25)" : "0.25 KG", val: 0.25 },
                  { label: isRtl ? "نصف كيلو (0.50)" : "0.50 KG", val: 0.5 },
                  { label: isRtl ? "3 أرباع (0.75)" : "0.75 KG", val: 0.75 },
                  { label: isRtl ? "1 كجم (كيلو)" : "1.00 KG", val: 1.0 },
                  { label: isRtl ? "1.5 كجم" : "1.50 KG", val: 1.5 },
                  { label: isRtl ? "2 كجم" : "2.00 KG", val: 2.0 },
                  { label: isRtl ? "3 كجم" : "3.00 KG", val: 3.0 },
                  { label: isRtl ? "5 كجم" : "5.00 KG", val: 5.0 },
                ].map((pr) => (
                  <button
                    key={pr.val}
                    type="button"
                    onClick={() => handleSetWeight(pr.val)}
                    className={`py-1.5 px-1 rounded-xl text-[10px] font-black border transition-all cursor-pointer text-center ${
                      Math.abs(weightKg - pr.val) < 0.001
                        ? "bg-emerald-600 text-white border-emerald-700 shadow-sm"
                        : "bg-white border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-300"
                    }`}
                  >
                    {pr.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* MAIN ACTIONS: Add to Invoice & Print Barcode Sticker */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              onClick={handleAddToCart}
              className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm rounded-2xl shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
            >
              <ShoppingCart className="w-5 h-5" />
              <span>{isRtl ? "إضافة الوزن للسلة (الفاتورة)" : "Add Weight to Cart"}</span>
            </button>

            <button
              onClick={handleGenerateScaleBarcode}
              className="py-3 px-4 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-sm rounded-2xl shadow-md shadow-amber-400/20 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 shrink-0"
              title={isRtl ? "توليد ملصق باركود الميزان الذكي" : "Print scale label"}
            >
              <Printer className="w-4 h-4" />
              <span>{isRtl ? "ملصق باركود" : "Scale Label"}</span>
            </button>
          </div>

          {/* Tare settings toggle */}
          <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2">
            <span>{isRtl ? "خصم وزن العلبة/الكيس (Tare):" : "Tare Deductions:"}</span>
            <div className="flex gap-1.5">
              {[0, 15, 25, 50].map((t) => (
                <button
                  key={t}
                  onClick={() => setTareGrams(t)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer ${
                    tareGrams === t 
                      ? "bg-slate-900 text-white border-slate-900" 
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {t === 0 ? (isRtl ? "بدون" : "0g") : `${t}g`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: WEIGHTED PRODUCTS CATALOG & RECENT TRANSACTIONS (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          
          {/* Products Directory Card */}
          <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <span>{isRtl ? "قائمة الأصناف الموزونة بالكيلو" : "Weighted Items Catalog"}</span>
                  <span className="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-0.5 rounded-full font-bold">
                    {filteredProducts.length} {isRtl ? "صنف" : "items"}
                  </span>
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isRtl ? "انقر على أي صنف لوضعه على الميزان واحتساب وزنه مباشرة" : "Click any item to load it into the weighing station"}
                </p>
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  placeholder={isRtl ? "بحث باسم الصنف أو كود PLU..." : "Search item or PLU..."}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 rounded-xl px-3.5 py-2 pr-9 text-xs font-bold text-slate-800 outline-none"
                />
                <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* Products Grid */}
            {filteredProducts.length === 0 ? (
              <div className="py-12 text-center text-slate-400 flex flex-col items-center justify-center">
                <Scale className="w-12 h-12 text-slate-300 mb-2" />
                <p className="text-xs font-bold">{isRtl ? "لا توجد أصناف موزونة مسجلة!" : "No weighted products found."}</p>
                <button
                  onClick={handleOpenNew}
                  className="mt-3 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black cursor-pointer shadow-md"
                >
                  {isRtl ? "إضافة أول صنف بالوزن الآن" : "Add first weighted item"}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[460px] overflow-y-auto p-1">
                {filteredProducts.map((p) => {
                  const isSelected = selectedProduct?.id === p.id;
                  const isOos = p.qty <= 0;
                  const isLow = p.qty > 0 && p.qty <= (p.minQty || 5);
                  const soldStat = productSalesMap[p.id]?.totalSoldWeight || 0;

                  return (
                    <div
                      key={p.id}
                      onClick={() => handleSelectProduct(p)}
                      className={`relative p-3 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between text-center gap-2 group ${
                        isSelected
                          ? "bg-gradient-to-b from-emerald-50 to-white border-emerald-500 shadow-md shadow-emerald-500/10 scale-102"
                          : "bg-white border-slate-200/80 hover:border-emerald-300 hover:bg-emerald-50/30"
                      }`}
                    >
                      {/* Top Action & PLU */}
                      <div className="flex items-center justify-between">
                        {p.scalePlu ? (
                          <span className="bg-slate-100 text-slate-600 font-mono text-[9px] font-black px-1.5 py-0.5 rounded">
                            PLU: {p.scalePlu}
                          </span>
                        ) : <span />}

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEdit(p);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer transition-all"
                          title={isRtl ? "تعديل بيانات الصنف" : "Edit"}
                        >
                          <Edit3 size={13} />
                        </button>
                      </div>

                      {/* Emoji icon */}
                      <div className="w-12 h-12 mx-auto rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                        {p.emoji || "⚖️"}
                      </div>

                      {/* Name */}
                      <div className="text-xs font-black text-slate-900 truncate">
                        {p.name}
                      </div>

                      {/* Price per KG */}
                      <div className="bg-amber-50 border border-amber-200 text-amber-900 font-mono font-black text-xs py-1 px-2 rounded-xl">
                        {p.price.toFixed(2)} <span className="text-[9px] text-amber-700 font-sans">{translatedCurrency}/كجم</span>
                      </div>

                      {/* Stock status badge */}
                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                        <span className={`font-bold px-1.5 py-0.5 rounded-md ${
                          isOos 
                            ? "bg-red-100 text-red-700" 
                            : isLow 
                              ? "bg-amber-100 text-amber-800" 
                              : "bg-emerald-100 text-emerald-800"
                        }`}>
                          {isOos 
                            ? (isRtl ? "نفد" : "OOS") 
                            : isLow 
                              ? (isRtl ? `تنبيه ${p.qty}كجم` : `Low ${p.qty}kg`) 
                              : `${p.qty} كجم`}
                        </span>

                        {soldStat > 0 && (
                          <span className="font-mono text-[9px] text-slate-400">
                            {soldStat.toFixed(1)} كجم بيع
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* RECENT WEIGHTED SALES HISTORY TABLE */}
          <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-600" />
                <span>{isRtl ? "سجل آخر عمليات بيع الأصناف الموزونة" : "Recent Weighted Sales History"}</span>
              </h3>
              <span className="text-[11px] text-slate-500 font-bold">
                {recentWeightedSales.length} {isRtl ? "فاتورة" : "invoices"}
              </span>
            </div>

            {recentWeightedSales.length === 0 ? (
              <div className="py-6 text-center text-slate-400 text-xs font-bold">
                {isRtl ? "لا توجد فواتير مبيعات موزونة سابقة مسجلة." : "No recorded weighed sales yet."}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right divide-y divide-slate-100">
                  <thead className="text-[10px] font-bold text-slate-400 bg-slate-50">
                    <tr>
                      <th className="p-2.5 text-right">{isRtl ? "رقم الفاتورة" : "Invoice"}</th>
                      <th className="p-2.5 text-right">{isRtl ? "العميل" : "Customer"}</th>
                      <th className="p-2.5 text-right">{isRtl ? "الأصناف الموزونة" : "Weighed Items"}</th>
                      <th className="p-2.5 text-left">{isRtl ? "الإجمالي" : "Total"}</th>
                      <th className="p-2.5 text-center">{isRtl ? "إجراء" : "Action"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {recentWeightedSales.map((s, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="p-2.5 font-bold font-mono text-emerald-700">{s.num}</td>
                        <td className="p-2.5 font-bold">{s.customer}</td>
                        <td className="p-2.5">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {s.items
                              .filter((it) => it.isWeighted || it.unit === "kg" || it.qty % 1 !== 0)
                              .map((it, i) => (
                                <span key={i} className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] px-1.5 py-0.5 rounded font-bold">
                                  {it.name} ({it.qty} كجم)
                                </span>
                              ))}
                          </div>
                        </td>
                        <td className="p-2.5 text-left font-mono font-black text-slate-900">
                          {s.total.toFixed(2)} {translatedCurrency}
                        </td>
                        <td className="p-2.5 text-center">
                          {onReprintReceipt && (
                            <button
                              onClick={() => onReprintReceipt(s)}
                              className="px-2 py-1 bg-slate-100 hover:bg-emerald-600 hover:text-white rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                            >
                              {isRtl ? "طباعة" : "Print"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL: ADD / EDIT WEIGHTED PRODUCT */}
      {showAddModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white border-2 border-emerald-500 rounded-3xl w-full max-w-lg shadow-2xl p-6 relative">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Scale className="w-5 h-5 text-emerald-600" />
                <span>{editingProduct ? (isRtl ? "تعديل صنف موزون" : "Edit Weighed Item") : (isRtl ? "إضافة صنف موزون جديد" : "New Weighed Item")}</span>
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isRtl ? "اسم الصنف الموزون *" : "Item Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="مثال: طماطم بلدي طازج، تفاح أحمر..."
                    className="w-full bg-slate-50 border border-slate-300 focus:border-emerald-600 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isRtl ? "التصنيف" : "Category"}
                  </label>
                  <input
                    type="text"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:border-emerald-600 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isRtl ? "رمز الأيقونة / الإيموجي" : "Emoji / Icon"}
                  </label>
                  <input
                    type="text"
                    value={formEmoji}
                    onChange={(e) => setFormEmoji(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:border-emerald-600 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 outline-none text-center text-base"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isRtl ? "سعر بيع الكيلو *" : "Price per KG *"}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:border-emerald-600 rounded-xl px-3.5 py-2 text-xs font-bold font-mono text-slate-900 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isRtl ? "تكلفة شراء الكيلو" : "Cost per KG"}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formCost}
                    onChange={(e) => setFormCost(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:border-emerald-600 rounded-xl px-3.5 py-2 text-xs font-bold font-mono text-slate-900 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isRtl ? "الكمية الحالية في المخزن (كجم)" : "Current Stock (KG)"}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={formQty}
                    onChange={(e) => setFormQty(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:border-emerald-600 rounded-xl px-3.5 py-2 text-xs font-bold font-mono text-slate-900 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isRtl ? "حد التنبيه بنقص المخزون (كجم)" : "Min Stock Alert (KG)"}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={formMinQty}
                    onChange={(e) => setFormMinQty(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:border-emerald-600 rounded-xl px-3.5 py-2 text-xs font-bold font-mono text-slate-900 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isRtl ? "كود الميزان (PLU Code)" : "PLU Code"}
                  </label>
                  <input
                    type="text"
                    value={formPlu}
                    onChange={(e) => setFormPlu(e.target.value)}
                    placeholder="مثال: 101"
                    className="w-full bg-slate-50 border border-slate-300 focus:border-emerald-600 rounded-xl px-3.5 py-2 text-xs font-bold font-mono text-slate-900 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {isRtl ? "وزن العلبة المخصوم (جرام)" : "Tare Weight (g)"}
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={formTare}
                    onChange={(e) => setFormTare(e.target.value)}
                    placeholder="0"
                    className="w-full bg-slate-50 border border-slate-300 focus:border-emerald-600 rounded-xl px-3.5 py-2 text-xs font-bold font-mono text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md cursor-pointer transition-all"
                >
                  {editingProduct ? (isRtl ? "حفظ التعديلات" : "Save Changes") : (isRtl ? "إضافة الصنف" : "Add Item")}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                >
                  {isRtl ? "إلغاء" : "Cancel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SCALE BARCODE STICKER PRINT PREVIEW */}
      {activeBarcodeSticker && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white border-2 border-amber-400 rounded-3xl w-full max-w-sm shadow-2xl p-6 flex flex-col items-center text-center relative">
            <button
              onClick={() => setActiveBarcodeSticker(null)}
              className="absolute top-4 left-4 w-7 h-7 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
            >
              <X size={14} />
            </button>

            <span className="text-xs font-black text-amber-700 bg-amber-100 px-3 py-1 rounded-full mb-3">
              {isRtl ? "ملصق باركود الميزان الإلكتروني" : "Scale Thermal Label Sticker"}
            </span>

            {/* Sticker Canvas Preview */}
            <div className="w-full bg-white border-2 border-dashed border-slate-400 p-4 rounded-xl shadow-sm text-slate-900 font-mono text-xs">
              <div className="font-sans font-black text-sm text-slate-900 border-b border-slate-200 pb-1 mb-2">
                {activeBarcodeSticker.name}
              </div>

              <div className="flex justify-between text-[11px] mb-1">
                <span>سعر الكيلو:</span>
                <span className="font-bold">{activeBarcodeSticker.pricePerKg.toFixed(2)} {translatedCurrency}</span>
              </div>

              <div className="flex justify-between text-[11px] mb-1">
                <span>الوزن الصافي:</span>
                <span className="font-bold text-emerald-700">{activeBarcodeSticker.weight.toFixed(3)} كجم</span>
              </div>

              <div className="flex justify-between text-sm font-black border-t border-slate-200 pt-1.5 my-2 text-slate-950">
                <span>المبلغ الإجمالي:</span>
                <span className="text-amber-800">{activeBarcodeSticker.total.toFixed(2)} {translatedCurrency}</span>
              </div>

              {/* Barcode visual representation */}
              <div className="mt-3 pt-2 border-t border-dashed border-slate-300 flex flex-col items-center">
                <div className="tracking-[4px] font-black text-sm font-mono py-1">
                  |||||||||||||||||||||||||
                </div>
                <div className="text-[10px] tracking-widest text-slate-600 font-mono">
                  {activeBarcodeSticker.barcode}
                </div>
              </div>

              <div className="text-[9px] text-slate-400 mt-2">
                {activeBarcodeSticker.date}
              </div>
            </div>

            <div className="w-full flex gap-2 mt-4">
              <button
                onClick={() => {
                  window.print();
                  setActiveBarcodeSticker(null);
                }}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer size={14} />
                <span>{isRtl ? "طباعة الملصق الآن" : "Print Label"}</span>
              </button>
              <button
                onClick={() => setActiveBarcodeSticker(null)}
                className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                {isRtl ? "إغلاق" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scale Troubleshoot Assistant Modal */}
      {showTroubleshootModal && (
        <ScaleTroubleshootModal
          isOpen={showTroubleshootModal}
          currentLang={currentLang}
          onClose={() => setShowTroubleshootModal(false)}
          onConnected={() => {
            setShowTroubleshootModal(false);
            setScaleError(null);
          }}
        />
      )}
    </div>
  );
};
