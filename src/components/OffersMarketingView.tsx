/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * OffersMarketingView.tsx - Offers, Promotions, Customer Hub & WhatsApp Broadcast Marketing
 */

import React, { useState, useMemo } from "react";
import { 
  Sparkles, 
  Tag, 
  Percent, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Plus, 
  Trash2, 
  Edit3, 
  Share2, 
  MessageSquare, 
  Phone, 
  Users, 
  Search, 
  Copy, 
  Send, 
  FileSpreadsheet, 
  TrendingDown, 
  Award, 
  Calendar,
  AlertCircle
} from "lucide-react";
import { Product, SpecialOffer, StoreCustomer, Settings } from "../types";
import { LanguageCode } from "../translations";
import { isOfferCurrentlyValid } from "../utils/offers";

interface OffersMarketingViewProps {
  products: Product[];
  offers: SpecialOffer[];
  onSaveOffers: (newOffers: SpecialOffer[]) => void;
  customers: StoreCustomer[];
  onSaveCustomers: (newCustomers: StoreCustomer[]) => void;
  settings?: Settings;
  storeName?: string;
  currency?: string;
  currentLang: LanguageCode;
  onNavigate?: (page: string) => void;
}

export const OffersMarketingView: React.FC<OffersMarketingViewProps> = ({
  products = [],
  offers = [],
  onSaveOffers,
  customers = [],
  onSaveCustomers,
  settings,
  storeName,
  currency,
  currentLang = "ar",
  onNavigate
}) => {
  const currentStoreName = storeName || settings?.storeName || "متجرنا";
  const currentCurrency = currency || settings?.currency || "ر.س";
  const currentAddress = settings?.address || "";

  const [activeTab, setActiveTab] = useState<"offers" | "customers" | "broadcast">("offers");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  /* =========================================================================
   * 1. OFFERS MANAGEMENT LOGIC
   * ========================================================================= */
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);

  // Form states for Offer Modal
  const [offerTitle, setOfferTitle] = useState("");
  const [offerType, setOfferType] = useState<"percentage" | "fixed_price" | "discount_amount">("percentage");
  const [offerValue, setOfferValue] = useState<number>(15);
  const [offerAppliesTo, setOfferAppliesTo] = useState<"all" | "category" | "specific_products">("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [offerBadgeText, setOfferBadgeText] = useState("⚡ عرض خاص");
  const [offerStartDate, setOfferStartDate] = useState<string>("");
  const [offerEndDate, setOfferEndDate] = useState<string>("");
  const [offerActive, setOfferActive] = useState<boolean>(true);
  const [offerNotes, setOfferNotes] = useState<string>("");

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category && !p.is_deleted) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  const openCreateOffer = () => {
    setEditingOfferId(null);
    setOfferTitle("");
    setOfferType("percentage");
    setOfferValue(15);
    setOfferAppliesTo("all");
    setSelectedCategory(categories[0] || "عام");
    setSelectedProductIds([]);
    setOfferBadgeText("⚡ عرض خاص");
    setOfferStartDate("");
    setOfferEndDate("");
    setOfferActive(true);
    setOfferNotes("");
    setShowOfferModal(true);
  };

  const openEditOffer = (offer: SpecialOffer) => {
    setEditingOfferId(offer.id);
    setOfferTitle(offer.title);
    setOfferType(offer.type);
    setOfferValue(offer.discountValue);
    setOfferAppliesTo(offer.appliesTo);
    setSelectedCategory(offer.category || categories[0] || "");
    setSelectedProductIds(offer.productIds || []);
    setOfferBadgeText(offer.badgeText || "⚡ عرض خاص");
    setOfferStartDate(offer.startDate || "");
    setOfferEndDate(offer.endDate || "");
    setOfferActive(offer.active);
    setOfferNotes(offer.notes || "");
    setShowOfferModal(true);
  };

  const handleSaveOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerTitle.trim()) {
      alert(currentLang === "ar" ? "يرجى كتابة عنوان أو اسم العرض" : "Please provide an offer title");
      return;
    }

    if (offerValue <= 0) {
      alert(currentLang === "ar" ? "يرجى تحديد قيمة الخصم بشكل صحيح" : "Please enter a valid discount amount");
      return;
    }

    if (offerAppliesTo === "specific_products" && selectedProductIds.length === 0) {
      alert(currentLang === "ar" ? "يرجى تحديد منتج واحد على الأقل للعرض" : "Please select at least one product for this offer");
      return;
    }

    const offerData: SpecialOffer = {
      id: editingOfferId || `offer_${Date.now()}`,
      title: offerTitle.trim(),
      type: offerType,
      discountValue: Number(offerValue),
      appliesTo: offerAppliesTo,
      category: offerAppliesTo === "category" ? selectedCategory : undefined,
      productIds: offerAppliesTo === "specific_products" ? selectedProductIds : undefined,
      badgeText: offerBadgeText.trim() || "⚡ عرض خاص",
      startDate: offerStartDate || undefined,
      endDate: offerEndDate || undefined,
      active: offerActive,
      createdAt: new Date().toISOString(),
      notes: offerNotes.trim() || undefined
    };

    let updated: SpecialOffer[];
    if (editingOfferId) {
      updated = offers.map((o) => (o.id === editingOfferId ? offerData : o));
    } else {
      updated = [offerData, ...offers];
    }

    onSaveOffers(updated);
    setShowOfferModal(false);
    showToast(currentLang === "ar" ? "✅ تم حفظ وتفعيل العرض بنجاح وسيتعرف عليه الكاشير فوراً!" : "✅ Offer saved & synced with POS!");
  };

  const handleDeleteOffer = (id: string) => {
    if (confirm(currentLang === "ar" ? "هل أنت متأكد من حذف هذا العرض نهائياً؟" : "Are you sure you want to delete this offer?")) {
      const updated = offers.filter((o) => o.id !== id);
      onSaveOffers(updated);
      showToast(currentLang === "ar" ? "تم حذف العرض" : "Offer deleted");
    }
  };

  const handleToggleOfferActive = (id: string) => {
    const updated = offers.map((o) => {
      if (o.id === id) {
        return { ...o, active: !o.active };
      }
      return o;
    });
    onSaveOffers(updated);
  };

  /* =========================================================================
   * 2. CUSTOMERS MANAGEMENT LOGIC
   * ========================================================================= */
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerFilter, setCustomerFilter] = useState<"all" | "targeted">("all");
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);

  // Customer Form states
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custEmail, setCustEmail] = useState("");
  const [custNotes, setCustNotes] = useState("");
  const [custTargetForOffers, setCustTargetForOffers] = useState(true);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return customers.filter((c) => {
      const matchQ = !q || c.name.toLowerCase().includes(q) || c.phone.includes(q) || (c.notes && c.notes.toLowerCase().includes(q));
      const matchFilter = customerFilter === "all" || (customerFilter === "targeted" && c.targetForOffers);
      return matchQ && matchFilter;
    });
  }, [customers, customerSearch, customerFilter]);

  const openCreateCustomer = () => {
    setEditingCustomerId(null);
    setCustName("");
    setCustPhone("");
    setCustEmail("");
    setCustNotes("");
    setCustTargetForOffers(true);
    setShowCustomerModal(true);
  };

  const openEditCustomer = (c: StoreCustomer) => {
    setEditingCustomerId(c.id);
    setCustName(c.name);
    setCustPhone(c.phone);
    setCustEmail(c.email || "");
    setCustNotes(c.notes || "");
    setCustTargetForOffers(c.targetForOffers);
    setShowCustomerModal(true);
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = custPhone.replace(/[^\d+]/g, "").trim();
    if (!cleanPhone || cleanPhone.length < 7) {
      alert(currentLang === "ar" ? "يرجى إدخال رقم جوال صحيح للعميل" : "Please input a valid phone number");
      return;
    }

    const name = custName.trim() || `عميل (${cleanPhone.slice(-4)})`;
    const now = new Date().toISOString();

    let updated: StoreCustomer[];
    if (editingCustomerId) {
      updated = customers.map((c) => {
        if (c.id === editingCustomerId) {
          return {
            ...c,
            name,
            phone: cleanPhone,
            email: custEmail.trim() || undefined,
            notes: custNotes.trim() || undefined,
            targetForOffers: custTargetForOffers
          };
        }
        return c;
      });
    } else {
      const existing = customers.find((c) => c.phone === cleanPhone);
      if (existing) {
        alert(currentLang === "ar" ? "هذا الرقم مسجل مسبقاً في دليل العملاء" : "This phone is already registered");
        return;
      }
      const newCust: StoreCustomer = {
        id: `cust_${Date.now()}`,
        name,
        phone: cleanPhone,
        email: custEmail.trim() || undefined,
        totalOrders: 0,
        totalSpent: 0,
        lastPurchaseDate: now,
        firstVisitDate: now,
        targetForOffers: custTargetForOffers,
        notes: custNotes.trim() || undefined
      };
      updated = [newCust, ...customers];
    }

    onSaveCustomers(updated);
    setShowCustomerModal(false);
    showToast(currentLang === "ar" ? "✅ تم حفظ العميل بنجاح!" : "✅ Customer saved!");
  };

  const handleDeleteCustomer = (id: string) => {
    if (confirm(currentLang === "ar" ? "هل أنت متأكد من حذف العميل؟" : "Delete customer?")) {
      const updated = customers.filter((c) => c.id !== id);
      onSaveCustomers(updated);
      showToast(currentLang === "ar" ? "تم حذف العميل" : "Customer removed");
    }
  };

  const handleToggleCustomerTarget = (id: string) => {
    const updated = customers.map((c) => {
      if (c.id === id) {
        return { ...c, targetForOffers: !c.targetForOffers };
      }
      return c;
    });
    onSaveCustomers(updated);
  };

  /* =========================================================================
   * 3. WHATSAPP BROADCAST MARKETING LOGIC
   * ========================================================================= */
  const [selectedOfferForBroadcast, setSelectedOfferForBroadcast] = useState<string>(offers[0]?.id || "");
  const [customBroadcastMsg, setCustomBroadcastMsg] = useState("");

  const activeOfferObj = useMemo(() => {
    return offers.find((o) => o.id === selectedOfferForBroadcast) || offers[0] || null;
  }, [offers, selectedOfferForBroadcast]);

  // Construct standard formatted WhatsApp message
  const generatedWhatsAppTemplate = useMemo(() => {
    if (customBroadcastMsg.trim()) return customBroadcastMsg;
    
    if (!activeOfferObj) {
      return `مرحباً بك عميلنا العزيز من ${currentStoreName}! يسعدنا إبلاغك بوجود تخفيضات وعروض حصرية مميزة بمناسبة الموسم. تفضل بزيارتنا للاستفادة منها!`;
    }

    let discountDesc = "";
    if (activeOfferObj.type === "percentage") {
      discountDesc = `خصم خاص بقيمة ${activeOfferObj.discountValue}%`;
    } else if (activeOfferObj.type === "fixed_price") {
      discountDesc = `سعر ترويجي مخفض بقيمة ${activeOfferObj.discountValue} ${currentCurrency}`;
    } else {
      discountDesc = `خصم فوري بقيمة ${activeOfferObj.discountValue} ${currentCurrency}`;
    }

    let targetDesc = "على تشكيلة واسعة من منتجاتنا";
    if (activeOfferObj.appliesTo === "category" && activeOfferObj.category) {
      targetDesc = `على قسم: ${activeOfferObj.category}`;
    } else if (activeOfferObj.appliesTo === "specific_products" && activeOfferObj.productIds) {
      const sampleNames = products
        .filter((p) => activeOfferObj.productIds?.includes(p.id))
        .slice(0, 3)
        .map((p) => p.name)
        .join("، ");
      if (sampleNames) targetDesc = `على أصناف تشمل (${sampleNames})`;
    }

    return `مرحباً بك عميلنا العزيز من *${currentStoreName}* 🌸\n` +
      `يسرنا إبلاغك ببدء أقوى عروضنا وتخفيضاتنا الحصرية! 🎉\n` +
      `🔥 *${activeOfferObj.title}* (${discountDesc})\n` +
      `📍 العرض سارٍ: ${targetDesc}\n` +
      `${activeOfferObj.endDate ? `⏰ ينتهي العرض في: ${new Date(activeOfferObj.endDate).toLocaleDateString("ar-SA")}\n` : ""}` +
      `نرحب بكم ونسعد دائماً بخدمتكم! ✨\n` +
      `📞 للتواصل والطلب: ${currentAddress}`;
  }, [activeOfferObj, customBroadcastMsg, currentStoreName, currentCurrency, currentAddress, products]);

  const targetedCustomers = useMemo(() => {
    return customers.filter((c) => c.targetForOffers && c.phone && c.phone.length >= 7);
  }, [customers]);

  const copyAllTargetedPhones = () => {
    if (targetedCustomers.length === 0) {
      alert(currentLang === "ar" ? "لا يوجد عملاء مستهدفين بالعروض حالياً" : "No targeted customers");
      return;
    }
    const phoneList = targetedCustomers.map((c) => c.phone).join("\n");
    navigator.clipboard.writeText(phoneList);
    showToast(currentLang === "ar" ? `📋 تم نسخ ${targetedCustomers.length} رقم جوال للحافظة بنجاح!` : `Copied ${targetedCustomers.length} numbers!`);
  };

  const openWhatsAppDirect = (customer: StoreCustomer) => {
    let cleanPhone = customer.phone.replace(/\D/g, "");
    if (cleanPhone.startsWith("0")) cleanPhone = cleanPhone.slice(1);
    // Add default country code if missing
    if (cleanPhone.length === 9) cleanPhone = (settings.countryCode?.replace(/\D/g, "") || "966") + cleanPhone;
    else if (cleanPhone.length === 10 && cleanPhone.startsWith("1")) cleanPhone = "20" + cleanPhone; // Egypt

    const personalized = generatedWhatsAppTemplate.replace("عميلنا العزيز", customer.name || "عميلنا العزيز");
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(personalized)}`;
    window.open(url, "_blank");
  };

  /* =========================================================================
   * STATS CALCULATIONS
   * ========================================================================= */
  const activeOffersCount = useMemo(() => {
    const now = Date.now();
    return offers.filter((o) => isOfferCurrentlyValid(o, now)).length;
  }, [offers]);

  const totalDiscountedProductsCount = useMemo(() => {
    const now = Date.now();
    const valid = offers.filter((o) => isOfferCurrentlyValid(o, now));
    if (valid.some((o) => o.appliesTo === "all")) return products.filter((p) => !p.is_deleted).length;
    const prodIdSet = new Set<number>();
    valid.forEach((o) => {
      if (o.appliesTo === "category" && o.category) {
        products.forEach((p) => {
          if (!p.is_deleted && p.category === o.category) prodIdSet.add(p.id);
        });
      } else if (o.appliesTo === "specific_products" && o.productIds) {
        o.productIds.forEach((id) => prodIdSet.add(id));
      }
    });
    return prodIdSet.size;
  }, [offers, products]);

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-bg-deep text-slate-700 select-none" dir={currentLang === "ar" ? "rtl" : "ltr"}>
      {/* Top Header */}
      <div className="px-4 sm:px-6 pt-4 pb-0 border-b border-slate-200 bg-white shrink-0">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0"><Tag size={20} /></div>
          <div className="min-w-0">
            <h2 className="text-lg font-black text-slate-800">{currentLang === "ar" ? "العروض والحملات" : "Offers & campaigns"}</h2>
            <p className="text-xs text-slate-500 font-bold mt-0.5">
              {currentLang === "ar" ? "عروض أسعار تلقائية في الكاشير، وحملات واتساب لعملائك." : "Automatic POS offers and WhatsApp campaigns for your customers."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {([
            { k: "offers", ar: "العروض والتخفيضات", en: "Offers", n: offers.length, I: Sparkles },
            { k: "broadcast", ar: "حملات الواتساب", en: "WhatsApp campaigns", n: targetedCustomers.length, I: MessageSquare }
          ] as const).map((t) => (
            <button key={t.k} type="button" onClick={() => setActiveTab(t.k)}
              className={`px-4 py-2.5 text-xs font-black border-b-2 cursor-pointer flex items-center gap-1.5 transition-colors ${activeTab === t.k ? "border-teal-600 text-teal-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
              <t.I size={14} />
              <span>{currentLang === "ar" ? t.ar : t.en}</span>
              <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 rounded-full">{t.n}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        
        {/* =========================================================================
         * TAB 1: OFFERS AND DEALS
         * ========================================================================= */}
        {activeTab === "offers" && (
          <div className="space-y-6">
            {/* Top KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-50 border border-amber-500/20 p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10.5px] font-bold text-slate-600 block">
                    {currentLang === "ar" ? "العروض النشطة الحالية" : "Active Offers"}
                  </span>
                  <span className="text-2xl font-black text-amber-600">{activeOffersCount}</span>
                  <span className="text-[9px] text-slate-500 block">من إجمالي {offers.length} عروض مسجلة</span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 flex items-center justify-center">
                  <Sparkles size={24} />
                </div>
              </div>

              <div className="bg-slate-50 border border-teal-500/20 p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10.5px] font-bold text-slate-600 block">
                    {currentLang === "ar" ? "المنتجات المشمولة بالتخفيض" : "Products on Sale"}
                  </span>
                  <span className="text-2xl font-black text-teal-600">{totalDiscountedProductsCount}</span>
                  <span className="text-[9px] text-slate-500 block">تتعدل أسعارها تلقائياً عند الكاشير</span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-600 flex items-center justify-center">
                  <Tag size={24} />
                </div>
              </div>

              <div className="bg-slate-50 border border-emerald-500/20 p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10.5px] font-bold text-slate-600 block">
                    {currentLang === "ar" ? "ربط فوري بالشبكة ونقاط البيع" : "POS Realtime Sync"}
                  </span>
                  <span className="text-sm font-black text-emerald-600 flex items-center gap-1.5 mt-1">
                    <CheckCircle2 size={16} />
                    <span>مفعل ومحدث تلقائياً</span>
                  </span>
                  <span className="text-[9px] text-slate-500 block">يتعرف الكود فوراً على السعر المخفض</span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center">
                  <Award size={24} />
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 p-3.5 rounded-2xl">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-slate-800">
                  {currentLang === "ar" ? "قائمة العروض والخصومات المعتمدة" : "Configured Promotional Offers"}
                </span>
                <span className="text-[10px] text-slate-600">({offers.length})</span>
              </div>

              <button
                type="button"
                onClick={openCreateOffer}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
              >
                <Plus size={15} />
                <span>{currentLang === "ar" ? "إنشاء عرض تخفيض جديد +" : "Create New Offer +"}</span>
              </button>
            </div>

            {/* Offers Cards Grid */}
            {offers.length === 0 ? (
              <div className="p-12 text-center bg-slate-50 border border-slate-200 rounded-3xl space-y-3">
                <div className="w-16 h-16 rounded-3xl bg-amber-500/10 text-amber-600 flex items-center justify-center text-3xl mx-auto border border-amber-500/20">
                  🏷️
                </div>
                <h3 className="text-base font-black text-slate-800">
                  {currentLang === "ar" ? "لم تقم بإنشاء أي عروض تخفيضات بعد" : "No active promotional deals yet"}
                </h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                  {currentLang === "ar"
                    ? "يمكنك إنشاء عروض بنسب مئوية (مثل 20%)، أو أسعار محددة، أو خصم مباشر على منتجات محددة أو أقسام كاملة، وسيتعرف عليها الكاشير فوراً."
                    : "Create special offers and discounts. The cashier will detect discounted prices automatically upon checkout."}
                </p>
                <button
                  type="button"
                  onClick={openCreateOffer}
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-md cursor-pointer transition-all"
                >
                  {currentLang === "ar" ? "إنشاء أول عرض الآن ⚡" : "Create First Offer Now"}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {offers.map((offer) => {
                  const isValidNow = isOfferCurrentlyValid(offer);
                  let scopeLabel = "جميع المنتجات بالمحل";
                  if (offer.appliesTo === "category") scopeLabel = `قسم: ${offer.category}`;
                  else if (offer.appliesTo === "specific_products") scopeLabel = `${offer.productIds?.length || 0} منتجات محددة`;

                  return (
                    <div
                      key={offer.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 relative overflow-hidden ${
                        isValidNow && offer.active
                          ? "bg-slate-50 border-amber-500/30 shadow-lg shadow-amber-500/5"
                          : "bg-white border-slate-200 opacity-70"
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[9px] font-black px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 border border-amber-500/30 inline-block mb-1">
                              {offer.badgeText || "⚡ عرض خاص"}
                            </span>
                            <h4 className="text-sm font-black text-slate-800 leading-tight">{offer.title}</h4>
                          </div>

                          {/* Toggle Active status */}
                          <button
                            type="button"
                            onClick={() => handleToggleOfferActive(offer.id)}
                            className={`px-2 py-1 rounded-lg text-[9px] font-bold border transition-all cursor-pointer ${
                              offer.active
                                ? "bg-emerald-500/20 text-emerald-600 border-emerald-500/30"
                                : "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                          >
                            {offer.active ? "نشط ✓" : "معطل ✕"}
                          </button>
                        </div>

                        {/* Discount Banner */}
                        <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-between">
                          <span className="text-[11px] text-slate-600 font-bold">
                            {offer.type === "percentage" ? "نسبة الخصم:" : offer.type === "fixed_price" ? "سعر العرض الثابت:" : "خصم نقدي مباشر:"}
                          </span>
                          <span className="text-base font-black text-amber-600 font-mono">
                            {offer.type === "percentage" ? `${offer.discountValue}%` : `${offer.discountValue} ${currentCurrency}`}
                          </span>
                        </div>

                        {/* Offer Scope & Details */}
                        <div className="text-[10px] space-y-1 text-slate-600">
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-500">نطاق العرض:</span>
                            <span className="text-slate-700 font-bold">{scopeLabel}</span>
                          </div>
                          {offer.startDate && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-slate-500">البداية:</span>
                              <span className="text-slate-600 font-mono">{offer.startDate}</span>
                            </div>
                          )}
                          {offer.endDate && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-slate-500">النهاية:</span>
                              <span className="text-slate-600 font-mono">{offer.endDate}</span>
                            </div>
                          )}
                          {offer.notes && <p className="text-[9.5px] text-slate-500 italic">{offer.notes}</p>}
                        </div>
                      </div>

                      {/* Card Actions */}
                      <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOfferForBroadcast(offer.id);
                            setActiveTab("broadcast");
                          }}
                          className="px-2.5 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 border border-emerald-500/30 text-[10px] font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <Send size={12} />
                          <span>إرسال للعملاء عبر واتساب</span>
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditOffer(offer)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-all cursor-pointer"
                            title="تعديل"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteOffer(offer.id)}
                            className="p-1.5 bg-red-500/15 hover:bg-red-500/25 text-red-600 rounded-lg transition-all cursor-pointer"
                            title="حذف"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
         * TAB 2: CUSTOMERS DIRECTORY
         * ========================================================================= */}
        {activeTab === "customers" && (
          <div className="space-y-6">
            {/* Auto Capture Alert Banner */}
            <div className="bg-gradient-to-r from-teal-950/40 via-emerald-950/30 to-slate-50 border border-teal-500/30 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-500/30 text-teal-600 flex items-center justify-center shrink-0">
                  <Users size={20} />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-800">
                    {currentLang === "ar" ? "🤖 ميزة الحفظ التلقائي للعملاء عند إصدار الفاتورة" : "Auto Customer Capture"}
                  </h4>
                  <p className="text-[10px] text-teal-600/80 font-bold leading-relaxed">
                    {currentLang === "ar"
                      ? "بمجرد كتابة رقم جوال العميل في شاشة الكاشير، يقوم النظام بحفظه وتحديث عدد طلباته ومشترياته آلياً ليصبح مستهدفاً في العروض والتخفيضات!"
                      : "Entering customer phone on POS invoice automatically saves and updates their spending record for targeted campaigns."}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={copyAllTargetedPhones}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-teal-600 border border-teal-500/30 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Copy size={13} />
                  <span>نسخ أرقام المستهدفين ({targetedCustomers.length})</span>
                </button>

                <button
                  type="button"
                  onClick={openCreateCustomer}
                  className="px-3.5 py-2 bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
                >
                  <Plus size={14} />
                  <span>إضافة عميل يدوياً +</span>
                </button>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 p-3 rounded-2xl">
              <div className="relative flex-1 max-w-md">
                <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600" />
                <input
                  type="text"
                  placeholder={currentLang === "ar" ? "بحث باسم العميل أو رقم الجوال..." : "Search by name or phone..."}
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className="w-full bg-white border border-slate-200 pl-3 pr-9 py-2 rounded-xl text-xs text-slate-800 placeholder-neutral-500 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCustomerFilter("all")}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                    customerFilter === "all" ? "bg-teal-500/20 text-teal-600 border border-teal-500/30" : "text-slate-600 hover:text-white"
                  }`}
                >
                  جميع العملاء ({customers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCustomerFilter("targeted")}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                    customerFilter === "targeted" ? "bg-amber-500/20 text-amber-600 border border-amber-500/30" : "text-slate-600 hover:text-white"
                  }`}
                >
                  المستهدفين بالعروض فقط ({targetedCustomers.length})
                </button>
              </div>
            </div>

            {/* Customers Table */}
            {filteredCustomers.length === 0 ? (
              <div className="p-12 text-center bg-slate-50 border border-slate-200 rounded-3xl space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center text-2xl mx-auto">
                  👥
                </div>
                <h4 className="text-sm font-black text-slate-800">لا توجد سجلات عملاء تطابق البحث</h4>
                <p className="text-[11px] text-slate-600">
                  يمكنك كتابة رقم العميل في الفاتورة عند الكاشير ليتم حفظه تلقائياً أو إضافته يدوياً بالضغط على زر الإضافة أعلاه.
                </p>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden shadow-lg">
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="bg-white border-b border-slate-200 text-slate-600 font-bold">
                        <th className="p-3">اسم العميل</th>
                        <th className="p-3">رقم الجوال</th>
                        <th className="p-3">عدد الطلبات</th>
                        <th className="p-3">إجمالي الإنفاق</th>
                        <th className="p-3">آخر شراء</th>
                        <th className="p-3 text-center">مستهدف بالعروض</th>
                        <th className="p-3 text-center">دردشة واتساب</th>
                        <th className="p-3 text-center">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-medium">
                      {filteredCustomers.map((cust) => (
                        <tr key={cust.id} className="hover:bg-slate-100 transition-colors">
                          <td className="p-3">
                            <span className="font-black text-slate-800 block">{cust.name}</span>
                            {cust.notes && <span className="text-[9px] text-slate-500 block truncate max-w-[150px]">{cust.notes}</span>}
                          </td>
                          <td className="p-3 font-mono text-teal-600 font-bold" dir="ltr">
                            {cust.phone}
                          </td>
                          <td className="p-3 font-mono text-slate-600">
                            {cust.totalOrders || 0} عملية
                          </td>
                          <td className="p-3 font-mono text-emerald-600 font-bold">
                            {(cust.totalSpent || 0).toFixed(2)} {settings.currency}
                          </td>
                          <td className="p-3 text-slate-600 text-[10px]">
                            {cust.lastPurchaseDate ? new Date(cust.lastPurchaseDate).toLocaleDateString("ar-SA") : "-"}
                          </td>
                          <td className="p-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleCustomerTarget(cust.id)}
                              className={`px-2 py-0.5 rounded-full text-[9px] font-black border transition-all cursor-pointer ${
                                cust.targetForOffers
                                  ? "bg-amber-500/20 text-amber-600 border-amber-500/40"
                                  : "bg-slate-100 text-slate-500 border-slate-200"
                              }`}
                            >
                              {cust.targetForOffers ? "✓ نعم مستهدف" : "✕ مستثنى"}
                            </button>
                          </td>
                          <td className="p-3 text-center">
                            <button
                              type="button"
                              onClick={() => openWhatsAppDirect(cust)}
                              className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-600 border border-emerald-500/30 rounded-lg text-[10px] font-bold flex items-center gap-1 mx-auto transition-all cursor-pointer shadow-sm"
                            >
                              <MessageSquare size={11} />
                              <span>واتساب ↗</span>
                            </button>
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditCustomer(cust)}
                                className="p-1 hover:bg-slate-100 text-slate-600 hover:text-slate-800 rounded transition-colors"
                              >
                                <Edit3 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCustomer(cust.id)}
                                className="p-1 hover:bg-red-500/20 text-slate-600 hover:text-red-600 rounded transition-colors"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
         * TAB 3: WHATSAPP BROADCAST TOOL
         * ========================================================================= */}
        {activeTab === "broadcast" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Message Customizer & Offer Selector */}
            <div className="lg:col-span-2 space-y-5">
              <div className="bg-slate-50 border border-emerald-500/20 p-5 rounded-3xl space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-600 flex items-center justify-center">
                    <MessageSquare size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-800">إعداد وتخصيص رسالة الحملة التسويقية</h3>
                    <p className="text-[10px] text-slate-600">اختر العرض الترويجي المطلوب وصياغة الرسالة المناسبة للعملاء</p>
                  </div>
                </div>

                {/* Offer Selection */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-600 block">اختر العرض الترويجي المراد إرساله:</label>
                  <select
                    value={selectedOfferForBroadcast}
                    onChange={(e) => {
                      setSelectedOfferForBroadcast(e.target.value);
                      setCustomBroadcastMsg(""); // reset to auto template
                    }}
                    className="w-full bg-white border border-slate-200 px-3 py-2.5 rounded-xl text-xs text-slate-800 font-bold cursor-pointer focus:border-emerald-500"
                  >
                    {offers.length === 0 && <option value="">لا توجد عروض منشأة حالياً (سيتم استخدام رسالة عامة)</option>}
                    {offers.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title} - ({o.type === "percentage" ? `خصم ${o.discountValue}%` : `${o.discountValue} ${currentCurrency}`})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Editable Message Box */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-[11px]">
                    <label className="font-bold text-slate-600">نص الرسالة المرسلة للعميل عبر الواتساب:</label>
                    <button
                      type="button"
                      onClick={() => setCustomBroadcastMsg("")}
                      className="text-[10px] text-teal-600 hover:underline cursor-pointer"
                    >
                      استعادة الصياغة التلقائية
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={generatedWhatsAppTemplate}
                    onChange={(e) => setCustomBroadcastMsg(e.target.value)}
                    className="w-full bg-white border border-slate-200 p-3 rounded-xl text-xs text-slate-700 font-mono leading-relaxed focus:border-emerald-500 focus:outline-none"
                    placeholder="اكتب رسالة العرض المخصصة..."
                  />
                  <span className="text-[9.5px] text-slate-500 block">
                    💡 سيقوم النظام تلقائياً باستبدال كلمة "عميلنا العزيز" باسم العميل الفعلي لزيادة التفاعل والإقبال.
                  </span>
                </div>

                {/* Quick Copy / Bulk Actions */}
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(generatedWhatsAppTemplate);
                      showToast(currentLang === "ar" ? "📋 تم نسخ نص الرسالة للحافظة بنجاح!" : "Copied message to clipboard!");
                    }}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Copy size={13} />
                    <span>نسخ نص الرسالة</span>
                  </button>

                  <button
                    type="button"
                    onClick={copyAllTargetedPhones}
                    className="px-4 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-600 border border-emerald-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Phone size={13} />
                    <span>نسخ أرقام العملاء المستهدفين ({targetedCustomers.length})</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Targeted Audience Preview & 1-Click Senders */}
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-3xl space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="text-xs font-black text-slate-800">العملاء المستهدفين ({targetedCustomers.length})</span>
                  <span className="text-[9.5px] text-amber-600 font-bold">جاهز للإرسال الفوري</span>
                </div>

                <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
                  {targetedCustomers.length === 0 ? (
                    <div className="p-6 text-center text-slate-500 text-xs">
                      لا يوجد عملاء مستهدفين حالياً. قم بإصدار فاتورة جديدة أو إضافة عملاء من تبويب دليل العملاء.
                    </div>
                  ) : (
                    targetedCustomers.map((cust) => (
                      <div
                        key={cust.id}
                        className="p-3 bg-white border border-slate-200 rounded-2xl flex items-center justify-between gap-2 hover:border-emerald-500/30 transition-all"
                      >
                        <div className="truncate">
                          <span className="text-xs font-bold text-slate-800 block truncate">{cust.name}</span>
                          <span className="text-[10px] text-teal-600 font-mono block" dir="ltr">{cust.phone}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => openWhatsAppDirect(cust)}
                          className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-[10.5px] rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-950/40 cursor-pointer shrink-0 transition-all active:scale-95"
                        >
                          <Send size={11} />
                          <span>إرسال ↗</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
       * OFFER MODAL (CREATE / EDIT)
       * ========================================================================= */}
      {showOfferModal && (
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-50 border border-amber-500/30 rounded-3xl max-w-lg w-full p-6 text-slate-800 shadow-2xl space-y-4 animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Tag size={18} className="text-amber-600" />
                <h3 className="text-sm font-black text-slate-800">
                  {editingOfferId ? "تعديل بيانات العرض الترويجي" : "إنشاء عرض تخفيض جديد"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowOfferModal(false)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-xs text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveOffer} className="space-y-3.5">
              {/* Offer Title */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">عنوان أو مسمى العرض *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: خصم نهاية الأسبوع، تصفية الموسم، عرض قهوة الصباح..."
                  value={offerTitle}
                  onChange={(e) => setOfferTitle(e.target.value)}
                  className="w-full bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs text-slate-800 focus:border-amber-500 focus:outline-none font-bold"
                />
              </div>

              {/* Discount Type & Value */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 block">نوع التخفيض *</label>
                  <select
                    value={offerType}
                    onChange={(e) => setOfferType(e.target.value as any)}
                    className="w-full bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs text-slate-800 cursor-pointer font-bold"
                  >
                    <option value="percentage">نسبة مئوية (%) خصم</option>
                    <option value="fixed_price">سعر بيع مخفض ثابت</option>
                    <option value="discount_amount">خصم مبلغ مالي مباشر</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 block">
                    {offerType === "percentage" ? "نسبة الخصم المئوية (%):" : `قيمة التخفيض (${settings.currency}):`}
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={offerValue}
                    onChange={(e) => setOfferValue(parseFloat(e.target.value) || 0)}
                    className="w-full bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs text-amber-600 font-mono font-bold focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Applies To */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">تطبيق العرض على: *</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setOfferAppliesTo("all")}
                    className={`py-2 px-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                      offerAppliesTo === "all" ? "bg-amber-500/20 border-amber-500 text-amber-600" : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    جميع المنتجات 🏬
                  </button>
                  <button
                    type="button"
                    onClick={() => setOfferAppliesTo("category")}
                    className={`py-2 px-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                      offerAppliesTo === "category" ? "bg-amber-500/20 border-amber-500 text-amber-600" : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    قسم محدد 📂
                  </button>
                  <button
                    type="button"
                    onClick={() => setOfferAppliesTo("specific_products")}
                    className={`py-2 px-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                      offerAppliesTo === "specific_products" ? "bg-amber-500/20 border-amber-500 text-amber-600" : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    أصناف محددة 🎯
                  </button>
                </div>
              </div>

              {/* Category selector */}
              {offerAppliesTo === "category" && (
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 block">اختر القسم المستهدف:</label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs text-slate-800 cursor-pointer"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Specific products multi selector */}
              {offerAppliesTo === "specific_products" && (
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="font-bold text-slate-600">حدد الأصناف المشمولة بالعرض:</span>
                    <span className="text-amber-600 font-bold">{selectedProductIds.length} محددة</span>
                  </div>
                  <div className="max-h-36 overflow-y-auto bg-white border border-slate-200 rounded-xl p-2 space-y-1">
                    {products.filter((p) => !p.is_deleted).map((p) => {
                      const isChecked = selectedProductIds.includes(p.id);
                      return (
                        <label key={p.id} className="flex items-center gap-2 p-1.5 hover:bg-slate-50 rounded-lg cursor-pointer text-xs">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedProductIds([...selectedProductIds, p.id]);
                              else setSelectedProductIds(selectedProductIds.filter((id) => id !== p.id));
                            }}
                            className="rounded accent-amber-500"
                          />
                          <span className="font-bold text-slate-700">{p.name}</span>
                          <span className="text-[10px] text-slate-500 font-mono">({p.price} {settings.currency})</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Badge text & Expiry */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 block">نص البادج الترويجي:</label>
                  <input
                    type="text"
                    value={offerBadgeText}
                    onChange={(e) => setOfferBadgeText(e.target.value)}
                    placeholder="⚡ عرض خاص"
                    className="w-full bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs text-slate-800"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 block">تاريخ الانتهاء (اختياري):</label>
                  <input
                    type="date"
                    value={offerEndDate}
                    onChange={(e) => setOfferEndDate(e.target.value)}
                    className="w-full bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs text-slate-800"
                  />
                </div>
              </div>

              {/* Active Toggle */}
              <div className="flex items-center justify-between p-2.5 bg-white border border-slate-200 rounded-xl">
                <span className="text-xs font-bold text-slate-600">تفعيل العرض فوراً على الكاشير:</span>
                <input
                  type="checkbox"
                  checked={offerActive}
                  onChange={(e) => setOfferActive(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 cursor-pointer"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowOfferModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 text-xs font-bold rounded-xl cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 cursor-pointer"
                >
                  حفظ وتفعيل العرض ⚡
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
       * CUSTOMER MODAL (CREATE / EDIT)
       * ========================================================================= */}
      {showCustomerModal && (
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-50 border border-teal-500/30 rounded-3xl max-w-md w-full p-6 text-slate-800 shadow-2xl space-y-4 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-black text-slate-800">
                {editingCustomerId ? "تعديل بيانات العميل" : "إضافة عميل جديد للدليل التسويقي"}
              </h3>
              <button
                type="button"
                onClick={() => setShowCustomerModal(false)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-xs text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">اسم العميل *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: أحمد عبد الله، سارة محمد..."
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  className="w-full bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs text-slate-800 font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">رقم الجوال (مع كود الدولة) *</label>
                <input
                  type="tel"
                  required
                  placeholder="مثال: +966501234567 أو 01012345678"
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  className="w-full bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs text-teal-600 font-mono font-bold"
                  dir="ltr"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">البريد الإلكتروني (اختياري):</label>
                <input
                  type="email"
                  value={custEmail}
                  onChange={(e) => setCustEmail(e.target.value)}
                  placeholder="customer@example.com"
                  className="w-full bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs text-slate-800 font-mono"
                  dir="ltr"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">ملاحظات / اهتمامات العميل:</label>
                <input
                  type="text"
                  value={custNotes}
                  onChange={(e) => setCustNotes(e.target.value)}
                  placeholder="عميل دائم، يفضل منتجات القهوة، إلخ..."
                  className="w-full bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs text-slate-800"
                />
              </div>

              <div className="flex items-center justify-between p-2.5 bg-white border border-slate-200 rounded-xl">
                <span className="text-xs font-bold text-slate-600">استهداف في حملات العروض والتخفيضات:</span>
                <input
                  type="checkbox"
                  checked={custTargetForOffers}
                  onChange={(e) => setCustTargetForOffers(e.target.checked)}
                  className="w-4 h-4 accent-teal-500 cursor-pointer"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCustomerModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 text-xs font-bold rounded-xl cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 font-black text-xs rounded-xl shadow-lg cursor-pointer"
                >
                  حفظ العميل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[99999] bg-slate-50 border border-teal-500/40 text-slate-800 px-5 py-2.5 rounded-2xl shadow-2xl text-xs font-black flex items-center gap-2 animate-fade-in">
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
