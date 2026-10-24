/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Check, CheckCircle2, ChevronRight, Sparkles, Building2, Store, Briefcase } from "lucide-react";
import { STORE_THEMES, QUICK_PRODUCTS } from "../data";
import { ARAB_COUNTRIES, CountryConfig } from "../countries";

interface WelcomeScreenProps {
  storeName: string;
  storeType: string;
  onComplete: (selected: any[], startInProductionMode: boolean, selectedCountry?: CountryConfig) => void;
  onSkip: () => void;
  currentLang?: string;
}

const welcomeT: Record<string, Record<string, string>> = {
  welcome: {
    ar: "أهلاً بك في",
    en: "Welcome to",
    fr: "Bienvenue à",
    de: "Willkommen bei",
    hi: "आपका स्वागत है",
    es: "Bienvenido a"
  },
  registeredAs: {
    ar: "نشاطك مسجل كـ",
    en: "Your business is registered as",
    fr: "Votre activité est enregistrée comme",
    de: "Ihr Unternehmen ist registriert als",
    hi: "आपका व्यवसाय इस रूप में पंजीकृत है",
    es: "Tu negocio está registrado como"
  },
  setupSubtitle: {
    ar: "دعنا نقم بتجهيز متجرك بالخيارات المفضلة لديك.",
    en: "Let's set up your store with your preferred options.",
    fr: "Configurons votre boutique avec vos options préférées.",
    de: "Richten wir Ihren Shop nach Ihren Wünschen ein.",
    hi: "आइए आपके पसंदीदा विकल्पों के साथ आपकी दुकान स्थापित करें।",
    es: "Configuremos tu tienda con tus opciones preferidas."
  },
  importantQuestion: {
    ar: "السؤال الأهم لبدء نظامك المالي:",
    en: "The most important question to start your financial system:",
    fr: "La question la plus importante pour démarrer votre système financier:",
    de: "Die wichtigste Frage für den Start Ihres Finanzsystems:",
    hi: "आपकी वित्तीय प्रणाली शुरू करने के लिए सबसे महत्वपूर्ण प्रश्न:",
    es: "La pregunta más importante para iniciar tu sistema financiero:"
  },
  activeOrScratch: {
    ar: "هل تريد تسجيل منتجات على البرنامج أم تبدأ من الصفر؟",
    en: "Do you want to register products on the app or start from scratch?",
    fr: "Avez-vous une entreprise active ou souhaitez-vous partir de zéro?",
    de: "Haben Sie ein bestehendes Geschäft oder möchten Sie ganz von vorne anfangen?",
    hi: "क्या आपके पास कोई सक्रिय व्यवसाय है, या आप पूरी तरह से नए सिरे से शुरू करना चाहते हैं?",
    es: "¿Tienes un negocio activo o quieres empezar completamente desde cero?"
  },
  startFromScratch: {
    ar: "البدء من الصفر (متجر فارغ)",
    en: "Start from scratch (empty store)",
    fr: "Partir de zéro",
    de: "Ganz von vorne anfangen",
    hi: "पूरी तरह से नए सिरे से शुरू करें",
    es: "Empezar desde cero"
  },
  startFromScratchSub: {
    ar: "لوحة مخازن فارغة تتيح لك إضافة منتجاتك الفعلية بأسمائها وأسعارها بنفسك لاحقاً.",
    en: "An empty inventory workspace to add your own actual items and prices manually later.",
    fr: "Un magasin complètement vide. Vous ajouterez des articles à votre inventaire plus tard.",
    de: "Ein völlig leerer und neuer Shop. Sie werden später Artikel in Ihren Produktkatalog einpflegen.",
    hi: "एक पूरी तरह से खाली और नई दुकान। आप बाद में अपने इन्वेंट्री कैटलॉग को अनुकूलित करेंगे।",
    es: "Una tienda completamente vacía y nueva. Agregarás artículos a tu inventario más tarde."
  },
  haveActiveBusiness: {
    ar: "إضافة منتجاتي يدوياً الآن",
    en: "Add my products manually now",
    fr: "Ajouter mes produits manuellement maintenant",
    de: "Meine Produkte jetzt manuell hinzufügen",
    hi: "अभी मेरे उत्पादों को मैन्युअल रूप से जोड़ें",
    es: "Agregar mis productos manualmente ahora"
  },
  haveActiveBusinessSub: {
    ar: "تسمية المنتجات، تحديد أسعارها، واختيار الأيقونات والرموز بنفسك دون أي أسعار أو أسماء مفروضة.",
    en: "Set names, write prices, and select icons/emojis yourself without any forced preset catalog.",
    fr: "Définissez les noms, écrivez les prix et sélectionnez vous-même les icônes.",
    de: "Namen festlegen, Preise eingeben und Symbole selbst auswählen.",
    hi: "बिक्री और चालान का तुरंत परीक्षण करने के लिए त्वरित स्टार्टअप प्रीसेट के साथ प्रीपॉप्युलेट करें।",
    es: "Defina nombres, escriba precios y seleccione iconos usted mismo."
  },
  confirmCatalog: {
    ar: "تأكيد كاتالوج المنتجات المقترحة لـ",
    en: "Confirm proposed products catalog for",
    fr: "Confirmer le catalogue proposé pour",
    de: "Vorgeschlagenen Produktkatalog bestätigen für",
    hi: "प्रस्तावित उत्पाद सूची की पुष्टि करें",
    es: "Confirmar catálogo propuesto para"
  },
  itemsSelectedCount: {
    ar: "تم تحديد {count} منتج",
    en: "{count} items selected",
    fr: "{count} articles sélectionnés",
    de: "{count} Produkte ausgewählt",
    hi: "{count} उत्पाद चयनित",
    es: "{count} productos seleccionados"
  },
  emptyCleanStart: {
    ar: "ستبدأ بمتجر فارغ ونظيف بالكامل!",
    en: "You are starting with a completely clean and empty store!",
    fr: "Vous commencez avec une boutique entièrement propre et vide!",
    de: "Sie starten mit einem völlig sauberen und leeren Shop!",
    hi: "आप पूरी तरह से साफ और खाली दुकान से शुरुआत कर रहे हैं!",
    es: "¡Comienzas con una tienda completamente limpia y vacía!"
  },
  emptyCleanStartSub: {
    ar: "لقد قررت البدء من الصفر. سيقوم النظام بإنشاء لوحة مخازن فارغة تتيح لك إضافة منتجاتك الفعلية بأسمائها وأسعارها بدقة فائقة.",
    en: "You've decided to start from scratch. The system will build an empty inventory workspace allowing you to add actual items manually and accurately.",
    fr: "Vous avez décidé de partir de zéro. Le système créera un espace de stockage vide vous permettant d’ajouter vos vrais articles de vente.",
    de: "Sie haben beschlossen, von vorne zu beginnen. Das System erstellt ein leeres Lager, in dem Sie Produkte manuell hinzufügen können.",
    hi: "आपने बिल्कुल नए सिरे से शुरुआत करने का फैसला किया है। प्रणाली एक खाली इन्वेंट्री कार्यस्थान का निर्माण करेगी ताकि आप वास्तविक वस्तुओं को मैन्युअल रूप से जोड़ सकें।",
    es: "Has decidido empezar de cero. El sistema creará un inventario vacío para agregar productos reales."
  },
  activateProductionModeLabel: {
    ar: "💼 تفعيل وضع التشغيل والإنتاج الفعلي (الافتراضي للبدء)",
    en: "💼 Activate Live Production Mode (Recommended to start)",
    fr: "💼 Activer le mode de production en direct (Conseillé)",
    de: "💼 Live-Produktionsmodus aktivieren (Empfohlen)",
    hi: "💼 लाइव प्रोडक्शन मोड सक्रिय करें (शुरू करने के लिए अनुशंसित)",
    es: "💼 Activar modo de producción en vivo (Recomendado)"
  },
  activateProductionModeSub: {
    ar: "تصفير كافة الفواتير الوهمية والبيانات التجريبية وجداول الصيانة لتبدأ فوراً بإصدار فواتير حقيقية لعملائك دون أي خلط بالأرقام والتقارير.",
    en: "Purge temporary simulation invoices and maintenance records to directly start issuing compliant, real invoices to actual customers without mixing metrics.",
    fr: "Purger les factures de simulation temporaires pour commencer directement à émettre des factures de vente réelles.",
    de: "Temporäre Testrechnungen und Wartungstabellen zurücksetzen, um echte, konforme Rechnungen direkt auszugeben.",
    hi: "अस्थायी सिमुलेशन चालानों को मिटाएं ताकि वास्तविक ग्राहकों को बिना किसी मीट्रيك मिश्रण के वास्तविक चालान जारी करना सीधे शुरू किया जा सके।",
    es: "Purgar facturas temporales de simulación para comenzar directamente a emitir facturas de venta reales."
  },
  confirmAndSave: {
    ar: "تأكيد الخيار وحفظ إعدادات المتجر",
    en: "Confirm choice & save store settings",
    fr: "Confirmer le choix et enregistrer",
    de: "Auswahl bestätigen & Einstellungen speichern",
    hi: "विकल्प की पुष्टि करें और दुकान सेटिंग सहेजें",
    es: "Confirmar elección y guardar configuración"
  },
  goBack: {
    ar: "الرجوع للخلف",
    en: "Go Back",
    fr: "Retour",
    de: "Zurückgehen",
    hi: "पीछे जाएं",
    es: "Atrás"
  },
  skipToPos: {
    ar: "تخطي، الدخول مباشرة بلوحة المبيعات",
    en: "Skip Onboarding & enter sales terminal",
    fr: "Passer l'introduction et entrer",
    de: "Einführung überspringen & Kasse öffnen",
    hi: "छोड़ें, सीधे बिक्री टर्मिनल में प्रवेश करें",
    es: "Omitir introducción e ingresar a terminal"
  },
  onboardingDisclaimer: {
    ar: "* يمكنك دائماً إضافة وتعديل وحذف كافة المنتجات والمخزون في أي وقت من قسم المخازن لاحقاً.",
    en: "* You can always manually add, edit, or delete items and stock levels at any time from the inventory dashboard later.",
    fr: "* Vous pouvez toujours ajouter, modifier ou supprimer des articles plus tard depuis l'inventaire.",
    de: "* Sie können Produkte und Bestände später jederzeit im Lagerbereich hinzufügen, bearbeiten oder löschen.",
    hi: "* आप बाद में कभी भी इन्वेंट्री डैशबोर्ड से वस्तुओं और स्टॉक स्तरों को मैन्युअल रूप से जोड़, संपादित या हटा सकते हैं।",
    es: "* Siempre puede agregar, editar o eliminar artículos en cualquier momento desde el inventario más tarde."
  }
};

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  storeName,
  storeType,
  onComplete,
  onSkip,
  currentLang = "ar"
}) => {
  const langKey = welcomeT.welcome[currentLang] ? currentLang : "ar";
  const theme = STORE_THEMES[storeType] || STORE_THEMES["أخرى"];
  const productsList = QUICK_PRODUCTS[storeType] || QUICK_PRODUCTS["أخرى"];

  // Step state: "choice" -> "products" (if they chose business and want suggestions) -> done
  const [setupType, setSetupType] = useState<"scratch" | "preset" | null>(null);
  const [productionMode, setProductionMode] = useState<boolean>(true); // Default to Production Mode true on signup
  const [selectedCountry, setSelectedCountry] = useState<CountryConfig>(ARAB_COUNTRIES.find(c => c.code === "SA") || ARAB_COUNTRIES[0]);

  const [customProducts, setCustomProducts] = useState<any[]>([]);
  const [newProdName, setNewProdName] = useState("");
  const [newProdPrice, setNewProdPrice] = useState("");
  const [newProdQty, setNewProdQty] = useState("100");
  const [newProdMinQty, setNewProdMinQty] = useState("5");
  const [newProdCost, setNewProdCost] = useState("");
  const [newProdEmoji, setNewProdEmoji] = useState("☕");
  const [newProdBarcode, setNewProdBarcode] = useState("");
  const [newProdCategory, setNewProdCategory] = useState("");

  const EMOJI_OPTIONS = [
    "☕", "🥐", "🥤", "🍦", "🍔", "🍕", "🍰", "🍩", "🥗", "🍟",
    "🥩", "🍵", "🥖", "🍖", "🍎", "🍊", "🍅", "🥔", "🍌", "🥚",
    "🥛", "🧂", "🛒", "📦", "👔", "👖", "👗", "👟", "👜", "🧥",
    "🔌", "📱", "💻", "🔋", "💡", "🧴", "💊", "🩹", "🩺", "🔑",
    "🌸", "🕯️", "🌹", "🌿", "🧼", "💵", "💳", "🎟️"
  ];

  const addCustomProduct = () => {
    if (!newProdName.trim()) {
      alert(currentLang === "ar" ? "⚠️ يرجى كتابة اسم المنتج!" : "⚠️ Please enter the product name!");
      return;
    }
    const priceNum = parseFloat(newProdPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      alert(currentLang === "ar" ? "⚠️ يرجى كتابة سعر بيع صالح للمنتج!" : "⚠️ Please enter a valid selling price!");
      return;
    }

    const qtyNum = parseInt(newProdQty);
    const finalQty = isNaN(qtyNum) || qtyNum < 0 ? 100 : qtyNum;

    const minQtyNum = parseInt(newProdMinQty);
    const finalMinQty = isNaN(minQtyNum) || minQtyNum < 0 ? 5 : minQtyNum;

    const costNum = parseFloat(newProdCost);
    const finalCost = isNaN(costNum) || costNum < 0 ? Math.round(priceNum * 0.6 * 100) / 100 : costNum;

    const newItem = {
      name: newProdName.trim(),
      price: priceNum,
      emoji: newProdEmoji,
      category: newProdCategory.trim() || (currentLang === "ar" ? "منتجات مخصصة" : "Custom Products"),
      qty: finalQty,
      minQty: finalMinQty,
      cost: finalCost,
      barcode: newProdBarcode.trim(),
    };

    setCustomProducts([...customProducts, newItem]);
    setNewProdName("");
    setNewProdPrice("");
    setNewProdQty("100");
    setNewProdMinQty("5");
    setNewProdCost("");
    setNewProdBarcode("");
    setNewProdCategory("");
  };

  const removeCustomProduct = (idx: number) => {
    setCustomProducts(customProducts.filter((_, i) => i !== idx));
  };

  const handleFinish = () => {
    let chosen: any[] = [];
    if (setupType === "preset") {
      chosen = customProducts;
    }
    onComplete(chosen, productionMode, selectedCountry);
  };

  return (
    <div className="fixed inset-0 z-[8200] bg-[#f0fbf9] flex items-center justify-center p-4 overflow-y-auto select-none text-right">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_50%,rgba(13,180,176,0.1)_0%,transparent_60%),radial-gradient(ellipse_at_80%_20%,rgba(16,185,129,0.1)_0%,transparent_60%)] pointer-events-none" />
      
      <div className="bg-white border-2 border-emerald-100 rounded-3xl p-8 max-w-xl w-full relative z-10 shadow-xl text-neutral-800">
        
        {/* Welcome Header */}
        <div className="text-center mb-6">
          <span className="text-5xl block mb-3 animate-bounce">{theme.icon || "🎉"}</span>
          <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-l from-emerald-600 to-teal-500">
            {welcomeT.welcome[langKey]} {storeName}! 🎉
          </h1>
          <p className="text-xs text-neutral-500 mt-1.5 leading-relaxed font-bold">
            {welcomeT.registeredAs[langKey]} <span className="font-extrabold text-teal-600">«{storeType}»</span>. {welcomeT.setupSubtitle[langKey]}
          </p>
        </div>

        {setupType === null ? (
          /* FIRST SCREEN: Ask if they have an active business or starting from scratch */
          <div className="space-y-5 animate-fade-in">
            <div className="p-4 bg-teal-50 border border-teal-100 rounded-2xl text-center space-y-1.5">
              <span className="text-xs font-black text-teal-800 block">{welcomeT.importantQuestion[langKey]}</span>
              <span className="text-sm font-extrabold text-teal-900 block">{welcomeT.activeOrScratch[langKey]}</span>
            </div>

            {/* Country Selector for Onboarding */}
            <div className="p-4 bg-teal-50 border border-teal-100 rounded-2xl text-center space-y-2">
              <span className="text-xs font-black text-teal-850 block">🌍 {currentLang === "ar" ? "اختر دولتك للتهيئة التلقائية للعملة والضريبة:" : "Select country for currency & tax auto-config:"}</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mt-2">
                {ARAB_COUNTRIES.map((country) => {
                  const isSel = selectedCountry?.code === country.code;
                  return (
                    <button
                      key={country.code}
                      type="button"
                      onClick={() => setSelectedCountry(country)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        isSel 
                          ? "bg-teal-600 text-white border-teal-700 shadow-md scale-[1.02]" 
                          : "bg-white border-neutral-200 text-neutral-600 hover:border-teal-300"
                      }`}
                    >
                      <span>{country.flag}</span>
                      <span>{currentLang === "ar" ? country.nameAr : country.nameEn}</span>
                    </button>
                  );
                })}
              </div>
              <div className="text-[10px] text-teal-700 font-bold mt-1">
                {currentLang === "ar" 
                  ? `تم ضبط العملة على (${selectedCountry?.currency}) والضريبة على (${selectedCountry?.taxRate}%) والربط مع (${selectedCountry?.taxAuthorityAr})`
                  : `Configured currency to (${selectedCountry?.currency}) and VAT to (${selectedCountry?.taxRate}%)`}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Option A: Start from Scratch */}
              <button
                type="button"
                onClick={() => setSetupType("scratch")}
                className="p-5 rounded-2xl border-2 border-neutral-100 hover:border-teal-500 hover:bg-teal-50/50 transition-all text-right flex flex-col items-center justify-center text-center gap-2 cursor-pointer group"
              >
                <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center text-teal-600 group-hover:scale-110 transition-transform">
                  <Store size={22} />
                </div>
                <div className="font-black text-xs text-neutral-800">{welcomeT.startFromScratch[langKey]}</div>
                <div className="text-[10px] text-neutral-400">{welcomeT.startFromScratchSub[langKey]}</div>
              </button>

              {/* Option B: Active Business with presets */}
              <button
                type="button"
                onClick={() => {
                  setSetupType("preset");
                  setCustomProducts([]);
                }}
                className="p-5 rounded-2xl border-2 border-neutral-100 hover:border-emerald-500 hover:bg-emerald-50/50 transition-all text-right flex flex-col items-center justify-center text-center gap-2 cursor-pointer group"
              >
                <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
                  <Briefcase size={22} />
                </div>
                <div className="font-black text-xs text-neutral-800">{welcomeT.haveActiveBusiness[langKey]}</div>
                <div className="text-[10px] text-neutral-400">{welcomeT.haveActiveBusinessSub[langKey]}</div>
              </button>
            </div>
          </div>
        ) : (
          /* SECOND SCREEN: Select presets if they chose "preset" */
          setupType === "preset" ? (
            <div className="bg-teal-50/60 border border-teal-100 p-5 rounded-2xl mb-6 animate-fade-in text-right">
              <div className="flex items-center justify-between mb-4 border-b border-teal-100 pb-2.5">
                <span className="text-xs font-black text-teal-950 flex items-center gap-1.5">
                  <Sparkles size={14} className="text-emerald-500" />
                  <span>{currentLang === "ar" ? "قائمة المنتجات المخصصة لمتجرك" : "Your Custom Store Products"}</span>
                </span>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                  {currentLang === "ar" ? `تمت إضافة ${customProducts.length} منتج` : `${customProducts.length} added`}
                </span>
              </div>

              {/* PRODUCT MANUAL CREATOR FORM */}
              <div className="bg-white border border-teal-100 rounded-xl p-4.5 space-y-3 shadow-sm mb-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-black text-neutral-500 mb-1">
                      {currentLang === "ar" ? "اسم المنتج *" : "Product Name *"}
                    </label>
                    <input
                      type="text"
                      value={newProdName}
                      onChange={(e) => setNewProdName(e.target.value)}
                      placeholder={currentLang === "ar" ? "قهوة، عباية، عطر، إلخ..." : "Item name..."}
                      className="w-full bg-neutral-50 border border-neutral-200 px-3 py-2 rounded-xl text-xs font-bold text-neutral-800 focus:outline-none focus:border-teal-500 text-right"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-neutral-500 mb-1">
                      {currentLang === "ar" ? "سعر بيع التجزئة *" : "Retail Price *"}
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={newProdPrice}
                      onChange={(e) => setNewProdPrice(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-neutral-50 border border-neutral-200 px-3 py-2 rounded-xl text-xs font-extrabold text-neutral-800 focus:outline-none focus:border-teal-500 text-center font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-black text-neutral-500 mb-1">
                      {currentLang === "ar" ? "الكمية الابتدائية *" : "Initial Stock *"}
                    </label>
                    <input
                      type="number"
                      value={newProdQty}
                      onChange={(e) => setNewProdQty(e.target.value)}
                      placeholder="100"
                      className="w-full bg-neutral-50 border border-neutral-200 px-2 py-2 rounded-xl text-xs font-extrabold text-neutral-800 focus:outline-none focus:border-teal-500 text-center font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-amber-600 mb-1">
                      {currentLang === "ar" ? "حد التنبيه *" : "Alert Min *"}
                    </label>
                    <input
                      type="number"
                      value={newProdMinQty}
                      onChange={(e) => setNewProdMinQty(e.target.value)}
                      placeholder="5"
                      className="w-full bg-amber-50/50 border border-amber-300 px-2 py-2 rounded-xl text-xs font-extrabold text-amber-900 focus:outline-none focus:border-amber-500 text-center font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-neutral-500 mb-1">
                      {currentLang === "ar" ? "سعر التكلفة" : "Cost Price"}
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={newProdCost}
                      onChange={(e) => setNewProdCost(e.target.value)}
                      placeholder={currentLang === "ar" ? "تلقائي 60%" : "Auto 60%"}
                      className="w-full bg-neutral-50 border border-neutral-200 px-2 py-2 rounded-xl text-xs font-extrabold text-neutral-800 focus:outline-none focus:border-teal-500 text-center font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-black text-neutral-500 mb-1">
                      {currentLang === "ar" ? "الباركود (اختياري)" : "Barcode (Optional)"}
                    </label>
                    <input
                      type="text"
                      value={newProdBarcode}
                      onChange={(e) => setNewProdBarcode(e.target.value)}
                      placeholder={currentLang === "ar" ? "أدخل رقم الباركود..." : "Barcode..."}
                      className="w-full bg-neutral-50 border border-neutral-200 px-3 py-2 rounded-xl text-xs font-bold text-neutral-800 focus:outline-none focus:border-teal-500 text-right font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-neutral-500 mb-1">
                      {currentLang === "ar" ? "التصنيف (مثال: مشروبات، عبايات)" : "Category (e.g. Hot Drinks)"}
                    </label>
                    <input
                      type="text"
                      value={newProdCategory}
                      onChange={(e) => setNewProdCategory(e.target.value)}
                      placeholder={currentLang === "ar" ? "عام" : "General"}
                      className="w-full bg-neutral-50 border border-neutral-200 px-3 py-2 rounded-xl text-xs font-bold text-neutral-800 focus:outline-none focus:border-teal-500 text-right"
                    />
                  </div>
                </div>

                {/* EMOJI ICON SELECTION GRID */}
                <div>
                  <label className="block text-[10px] font-black text-neutral-500 mb-1">
                    {currentLang === "ar" ? "اختر الأيقونة / الرمز المفصل للمنتج:" : "Select product icon:"}
                  </label>
                  <div className="flex gap-1.5 overflow-x-auto py-1.5 scrollbar-thin max-w-full">
                    {EMOJI_OPTIONS.map((emo) => (
                      <button
                        key={emo}
                        type="button"
                        onClick={() => setNewProdEmoji(emo)}
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-lg transition-all border shrink-0 cursor-pointer ${
                          newProdEmoji === emo
                            ? "bg-emerald-500 border-emerald-600 text-white scale-110 shadow-sm shadow-emerald-500/20"
                            : "bg-neutral-50 border-neutral-100 hover:bg-neutral-100 text-neutral-800"
                        }`}
                      >
                        {emo}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Add button */}
                <button
                  type="button"
                  onClick={addCustomProduct}
                  className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white font-black text-xs rounded-xl flex items-center justify-center gap-1.5 shadow transition-all cursor-pointer"
                >
                  <span>{currentLang === "ar" ? "إضافة المنتج للقائمة ➕" : "Add Product to List ➕"}</span>
                </button>
              </div>

              {/* LIST OF CURRENTLY ADDED PRODUCTS */}
              <div className="space-y-1.5">
                <span className="block text-[10px] font-black text-neutral-500 mb-1">
                  {currentLang === "ar" ? "المنتجات التي قمت بتجهيزها:" : "Items you prepared:"}
                </span>

                {customProducts.length === 0 ? (
                  <div className="text-center py-4 bg-white/70 border border-dashed border-teal-200 rounded-xl">
                    <span className="text-[10px] font-bold text-neutral-510 block">
                      {currentLang === "ar"
                        ? "⚠️ لم تقم بإضافة أي منتج مخصص بعد. اكتب بيانات منتجك الأول أعلاه وانقر إضافة!"
                        : "⚠️ No custom products added yet. Enter details above and click add!"}
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                    {customProducts.map((p, idx) => (
                      <div
                        key={idx}
                        className="bg-white border border-teal-100 rounded-xl p-2.5 flex items-center justify-between gap-1.5 text-right relative group shadow-xs"
                      >
                        <div className="flex items-center gap-2 overflow-hidden">
                          <span className="text-xl shrink-0">{p.emoji}</span>
                          <div className="overflow-hidden">
                            <div className="text-[10px] font-black text-neutral-800 truncate leading-tight">{p.name}</div>
                            <div className="text-[9px] font-extrabold text-teal-600 font-mono leading-none flex items-center gap-1 mt-0.5">
                              <span>{p.price} {currentLang === "ar" ? "ر.س" : "SAR"}</span>
                              <span className="text-neutral-300">|</span>
                              <span className="text-neutral-500 font-normal">{currentLang === "ar" ? `مخزون: ${p.qty}` : `Qty: ${p.qty}`}</span>
                            </div>
                            {(p.barcode || p.category) && (
                              <div className="text-[8px] text-neutral-400 font-semibold mt-0.5 truncate flex flex-wrap gap-1">
                                {p.category && <span className="bg-neutral-100 px-1 rounded">{p.category}</span>}
                                {p.barcode && <span className="font-mono bg-teal-50 px-1 rounded">{p.barcode}</span>}
                              </div>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeCustomProduct(idx)}
                          className="w-5 h-5 rounded-full bg-red-50 hover:bg-red-500 text-red-500 hover:text-white flex items-center justify-center text-[10px] font-black cursor-pointer transition-colors"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-6 bg-teal-50/40 border border-teal-100 rounded-2xl mb-6 text-center space-y-2 animate-fade-in">
              <span className="text-4xl block">✨</span>
              <span className="font-extrabold text-sm text-teal-950 block">{welcomeT.emptyCleanStart[langKey]}</span>
              <p className="text-[11px] text-neutral-500 leading-relaxed max-w-sm mx-auto">
                {welcomeT.emptyCleanStartSub[langKey]}
              </p>
            </div>
          )
        )}

        {/* ACTIVE OPERATION MODE CHOICE FOR BOTH TYPES */}
        <div className="bg-emerald-500/10 border-2 border-emerald-500/25 p-4 rounded-2xl mb-5 space-y-2 text-right mt-4">
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="op_mode"
              checked={productionMode}
              onChange={(e) => setProductionMode(e.target.checked)}
              className="w-5 h-5 accent-emerald-600 mt-0.5 cursor-pointer rounded"
            />
            <label htmlFor="op_mode" className="cursor-pointer block flex-grow select-none">
              <span className="text-xs font-black text-emerald-900 block flex items-center gap-1.5 justify-end">
                {welcomeT.activateProductionModeLabel[langKey]}
              </span>
              <span className="text-[10px] text-emerald-700/85 block leading-relaxed mt-0.5">
                {welcomeT.activateProductionModeSub[langKey]}
              </span>
            </label>
          </div>
        </div>

        {/* Actions bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          {setupType !== null && (
            <button
              onClick={handleFinish}
              className="flex-grow py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10 active:scale-98 transition-all cursor-pointer"
            >
              <CheckCircle2 size={16} />
              <span>{welcomeT.confirmAndSave[langKey]}</span>
            </button>
          )}

          {setupType !== null && (
            <button
              onClick={() => setSetupType(null)}
              className="px-4 py-3.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl text-xs font-black transition-all cursor-pointer text-center"
            >
              {welcomeT.goBack[langKey]}
            </button>
          )}
          
          {setupType === null && (
            <button
              onClick={onSkip}
              className="w-full py-3.5 bg-neutral-100 border border-neutral-250 rounded-xl text-neutral-600 hover:text-neutral-800 hover:bg-neutral-200 text-xs font-black transition-all cursor-pointer text-center"
            >
              {welcomeT.skipToPos[langKey]}
            </button>
          )}
        </div>

        <p className="text-[9px] text-neutral-500 text-center mt-4">
          {welcomeT.onboardingDisclaimer[langKey]}
        </p>
      </div>
    </div>
  );
};
