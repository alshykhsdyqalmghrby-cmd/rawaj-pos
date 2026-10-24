/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Product, TaxClass } from "./types";

export const DEFAULT_TAX_CLASSES: TaxClass[] = [
  { id: "tc1", name: "قياسي", rate: 15, desc: "ضريبة القيمة المضافة الأساسية", color: "#00d4ff" },
  { id: "tc2", name: "مخفض", rate: 5, desc: "نسبة مخفضة لبعض السلع", color: "#ffb300" },
  { id: "tc3", name: "معفى", rate: 0, desc: "سلع معفاة من الضريبة", color: "#00e676" },
];

export const STORE_THEMES: Record<string, { color: string; icon: string; navColor: string; stickers: { e: string; n: string }[] }> = {
  "مطعم / كافيه": {
    color: "#0da19c", // Core Turquoise
    icon: "🍽️",
    navColor: "#0da19c",
    stickers: [
      { e: "☕", n: "قهوة" }, { e: "🍵", n: "شاي" }, { e: "🧃", n: "عصير" }, { e: "💧", n: "ماء" },
      { e: "🍔", n: "برغر" }, { e: "🍕", n: "بيتزا" }, { e: "🌮", n: "وجبة" }, { e: "🥗", n: "سلطة" },
      { e: "🍰", n: "كيك" }, { e: "🧁", n: "مافن" }, { e: "🍩", n: "دونات" }, { e: "🍦", n: "آيسكريم" },
      { e: "🥤", n: "مشروب" }, { e: "🧋", n: "بوبا" }, { e: "🍫", n: "شوكولاتة" }, { e: "🥐", n: "معجنات" },
      { e: "🍜", n: "نودلز" }, { e: "🍣", n: "سوشي" }, { e: "🫔", n: "شاورما" }, { e: "🧆", n: "فلافل" },
    ]
  },
  "سوبرماركت / بقالة": {
    color: "#14b8b1", // Bright mint turquoise
    icon: "🛒",
    navColor: "#14b8b1",
    stickers: [
      { e: "🍎", n: "فواكه" }, { e: "🥦", n: "خضار" }, { e: "🥕", n: "جزر" }, { e: "🍌", n: "موز" },
      { e: "🧅", n: "بصل" }, { e: "🥑", n: "أفوكادو" }, { e: "🍅", n: "طماطم" }, { e: "🌽", n: "ذرة" },
      { e: "🥛", n: "أحلبان" }, { e: "🧀", n: "جبن" }, { e: "🥚", n: "بيض" }, { e: "🍞", n: "خبز" },
      { e: "🥩", n: "لحوم" }, { e: "🐟", n: "سمك" }, { e: "🍗", n: "دجاج" }, { e: "🧂", n: "توابل" },
      { e: "🫙", n: "معلبات" }, { e: "🧴", n: "منظفات" }, { e: "🧻", n: "مستلزمات" }, { e: "🛍️", n: "عروض" },
    ]
  },
  "صيدلية": {
    color: "#08b3ac", // Teal-skewed turquoise
    icon: "💊",
    navColor: "#08b3ac",
    stickers: [
      { e: "💊", n: "أدوية" }, { e: "💉", n: "حقن" }, { e: "🩺", n: "فحص" }, { e: "🩹", n: "إسعاف" },
      { e: "🧬", n: "مختبر" }, { e: "🫀", n: "قلب" }, { e: "🧠", n: "مخ" }, { e: "👁️", n: "عيون" },
      { e: "🦷", n: "أسنان" }, { e: "🦴", n: "عظام" }, { e: "💆", n: "مكملات" }, { e: "🌡️", n: "حرارة" },
      { e: "🩻", n: "أشعة" }, { e: "🧪", n: "تحاليل" }, { e: "💪", n: "فيتامينات" }, { e: "🤰", n: "أمومة" },
      { e: "👶", n: "أطفال" }, { e: "🌿", n: "عشبي" }, { e: "😷", n: "وقاية" }, { e: "🏥", n: "رعاية" },
    ]
  },
  "إلكترونيات": {
    color: "#0abab4", // Cyan-shade turquoise
    icon: "📱",
    navColor: "#0abab4",
    stickers: [
      { e: "📱", n: "موبايل" }, { e: "💻", n: "لابتوب" }, { e: "⌨️", n: "كيبورد" }, { e: "🖱️", n: "ماوس" },
      { e: "🖥️", n: "شاشة" }, { e: "🎧", n: "سماعات" }, { e: "📷", n: "كاميرا" }, { e: "🔌", n: "شاحن" },
      { e: "🔋", n: "بطارية" }, { e: "💿", n: "تخزين" }, { e: "📡", n: "شبكة" }, { e: "🎮", n: "ألعاب" },
      { e: "🖨️", n: "طابعة" }, { e: "⌚", n: "ساعة" }, { e: "📺", n: "تلفزيون" }, { e: "🎙️", n: "ميكروفون" },
      { e: "🔧", n: "إكسسوار" }, { e: "💡", n: "إضاءة" }, { e: "🔊", n: "سبيكر" }, { e: "🛜", n: "واي فاي" },
    ]
  },
  "ملابس وأزياء": {
    color: "#08ccbe", // Soft pastel turquoise
    icon: "👗",
    navColor: "#08ccbe",
    stickers: [
      { e: "👗", n: "فساتين" }, { e: "👔", n: "قمصان" }, { e: "👖", n: "بناطيل" }, { e: "👠", n: "أحذية" },
      { e: "👟", n: "سنيكر" }, { e: "👜", n: "حقائب" }, { e: "🧣", n: "إكسسوار" }, { e: "💍", n: "مجوهرات" },
      { e: "🧥", n: "معاطف" }, { e: "🩱", n: "رياضي" }, { e: "🎩", n: "قبعات" }, { e: "🧤", n: "قفازات" },
      { e: "👒", n: "موضة" }, { e: "💎", n: "فاخر" }, { e: "🪡", n: "خياطة" }, { e: "🧵", n: "قماش" },
      { e: "👒", n: "صيفي" }, { e: "🧦", n: "جوارب" }, { e: "💄", n: "جمال" }, { e: "🛍️", n: "تسوق" },
    ]
  },
  "محل عطور": {
    color: "#0bbfae", // Bright deep turquoise
    icon: "🌸",
    navColor: "#0bbfae",
    stickers: [
      { e: "🌸", n: "عطور" }, { e: "🌹", n: "ورد" }, { e: "🌺", n: "زهور" }, { e: "🌿", n: "عشبي" },
      { e: "🧴", n: "كريمات" }, { e: "💆", n: "عناية" }, { e: "✨", n: "مميز" }, { e: "💎", n: "فاخر" },
      { e: "🫧", n: "صابون" }, { e: "🕯️", n: "شموع" }, { e: "🌙", n: "ليلي" }, { e: "☀️", n: "نهاري" },
      { e: "🍋", n: "حمضي" }, { e: "🌲", n: "خشبي" }, { e: "🍦", n: "حلو" }, { e: "🌊", n: "مائي" },
      { e: "👑", n: "ملكي" }, { e: "🦋", n: "خفيف" }, { e: "🎀", n: "هدايا" }, { e: "💝", n: "رومانسي" },
    ]
  },
  "أخرى": {
    color: "#0da19c", // Standard turquoise theme
    icon: "🏪",
    navColor: "#0da19c",
    stickers: [
      { e: "⭐", n: "مميز" }, { e: "🎯", n: "هدف" }, { e: "✅", n: "متاح" }, { e: "🔥", n: "عروض" },
      { e: "💰", n: "أسعار" }, { e: "🎁", n: "هدايا" }, { e: "📦", n: "منتجات" }, { e: "🛍️", n: "تسوق" },
      { e: "🏆", n: "الأفضل" }, { e: "💫", n: "جديد" }, { e: "🔖", n: "تخفيض" }, { e: "📋", n: "قائمة" },
      { e: "🗂️", n: "فئات" }, { e: "🎪", n: "متنوع" }, { e: "🌟", n: "مقترح" }, { e: "💡", n: "أفكار" },
      { e: "🔑", n: "أساسي" }, { e: "🎨", n: "تصميم" }, { e: "🌈", n: "ألوان" }, { e: "🧩", n: "متكامل" },
    ]
  }
};

export const NAV_PRESETS: Record<string, Record<string, { icon: string; name: string }>> = {
  "مطعم / كافيه": {
    pos: { icon: "🍽️", name: "الطلبات" },
    suspended: { icon: "⏸️", name: "طلبات معلقة" },
    inventory: { icon: "🧺", name: "المخزون" },
    reports: { icon: "📊", name: "الإحصائيات" },
    employees: { icon: "👨‍🍳", name: "الطاقم" },
    suppliers: { icon: "🚚", name: "الموردون" },
    debts: { icon: "💳", name: "الذمم" },
    cashbox: { icon: "💵", name: "الصندوق" },
    settings: { icon: "⚙️", name: "الإعدادات" },
  },
  "سوبرماركت / بقالة": {
    pos: { icon: "🛒", name: "الكاشير" },
    suspended: { icon: "🔖", name: "فواتير معلقة" },
    inventory: { icon: "📦", name: "المخزن" },
    reports: { icon: "📈", name: "التقارير" },
    employees: { icon: "👷", name: "الموظفون" },
    suppliers: { icon: "🏭", name: "الموردون" },
    debts: { icon: "💳", name: "الذمم" },
    cashbox: { icon: "🏦", name: "الصندوق" },
    settings: { icon: "⚙️", name: "الإعدادات" },
  },
  "صيدلية": {
    pos: { icon: "💊", name: "المبيعات" },
    suspended: { icon: "📋", name: "وصفات معلقة" },
    inventory: { icon: "🧪", name: "المستودع" },
    reports: { icon: "📊", name: "الإحصائيات" },
    employees: { icon: "👨‍⚕️", name: "الكادر" },
    suppliers: { icon: "🏥", name: "الموردون" },
    debts: { icon: "💳", name: "الذمم" },
    cashbox: { icon: "💵", name: "الصندوق" },
    settings: { icon: "⚙️", name: "الإعدادات" },
  },
  "إلكترونيات": {
    pos: { icon: "🖥️", name: "المبيعات" },
    suspended: { icon: "⏸️", name: "فواتير معلقة" },
    inventory: { icon: "📱", name: "المخزن" },
    reports: { icon: "📊", name: "التقارير" },
    employees: { icon: "👨‍💻", name: "الفريق" },
    suppliers: { icon: "🔌", name: "الموردون" },
    debts: { icon: "💳", name: "الذمم" },
    cashbox: { icon: "💰", name: "الصندوق" },
    settings: { icon: "⚙️", name: "الإعدادات" },
  },
  "ملابس وأزياء": {
    pos: { icon: "🛍️", name: "المبيعات" },
    suspended: { icon: "🔖", name: "فواتير معلقة" },
    inventory: { icon: "👗", name: "المخزن" },
    reports: { icon: "📊", name: "التقارير" },
    employees: { icon: "👩‍🔧", name: "الفريق" },
    suppliers: { icon: "🏭", name: "الموردون" },
    debts: { icon: "💳", name: "الذمم" },
    cashbox: { icon: "💵", name: "الصندوق" },
    settings: { icon: "⚙️", name: "الإعدادات" },
  },
  "محل عطور": {
    pos: { icon: "🌸", name: "المبيعات" },
    suspended: { icon: "⏸️", name: "فواتير معلقة" },
    inventory: { icon: "🧴", name: "المخزن" },
    reports: { icon: "📊", name: "التقارير" },
    employees: { icon: "👥", name: "الفريق" },
    suppliers: { icon: "🚚", name: "الموردون" },
    debts: { icon: "💳", name: "الذمم" },
    cashbox: { icon: "💵", name: "الصندوق" },
    settings: { icon: "⚙️", name: "الإعدادات" },
  },
  "أخرى": {
    pos: { icon: "🏪", name: "الكاشير" },
    suspended: { icon: "⏸️", name: "فواتير معلقة" },
    inventory: { icon: "📦", name: "المخازن" },
    reports: { icon: "📊", name: "التقارير" },
    employees: { icon: "👥", name: "الموظفون" },
    suppliers: { icon: "🚚", name: "الموردون" },
    debts: { icon: "💳", name: "الذمم" },
    cashbox: { icon: "💵", name: "الصندوق" },
    settings: { icon: "⚙️", name: "الإعدادات" },
  },
};

export const QUICK_PRODUCTS: Record<string, Partial<Product>[]> = {
  "مطعم / كافيه": [
    { name: "قهوة عربية", emoji: "☕", price: 15, cost: 5, qty: 999, category: "مشروبات" },
    { name: "شاي أخضر", emoji: "🍵", price: 10, cost: 3, qty: 999, category: "مشروبات" },
    { name: "عصير برتقال", emoji: "🍊", price: 8, cost: 3, qty: 999, category: "مشروبات" },
    { name: "ماء معدني", emoji: "💧", price: 3, cost: 1, qty: 999, category: "مشروبات" },
    { name: "برغر لحم", emoji: "🍔", price: 35, cost: 15, qty: 999, category: "وجبات" },
    { name: "بيتزا مارغريتا", emoji: "🍕", price: 55, cost: 20, qty: 999, category: "وجبات" },
    { name: "شاورما دجاج", emoji: "🫔", price: 25, cost: 10, qty: 999, category: "وجبات" },
    { name: "كيك شوكولاتة", emoji: "🎂", price: 25, cost: 10, qty: 30, category: "حلويات" },
    { name: "مافن بلوبيري", emoji: "🧁", price: 12, cost: 4, qty: 30, category: "حلويات" },
    { name: "شيبس بطاطس", emoji: "🍟", price: 5, cost: 2, qty: 50, category: "وجبات خفيفة" },
    { name: "سلطة يونانية", emoji: "🥗", price: 18, cost: 8, qty: 999, category: "وجبات" },
    { name: "شاي بوبا", emoji: "🧋", price: 20, cost: 8, qty: 999, category: "مشروبات" },
  ],
  "سوبرماركت / بقالة": [
    { name: "أرز بسمتي", emoji: "🍚", price: 25, cost: 12, qty: 50, category: "حبوب" },
    { name: "زيت نباتي", emoji: "🫙", price: 18, cost: 10, qty: 30, category: "زيوت" },
    { name: "سكر ناعم", emoji: "🧂", price: 8, cost: 5, qty: 40, category: "مواد غذائية" },
    { name: "حليب طازج", emoji: "🥛", price: 6, cost: 3, qty: 40, category: "ألبان" },
    { name: "بيض طازج", emoji: "🥚", price: 15, cost: 8, qty: 30, category: "بروتينات" },
    { name: "خبز مفرود", emoji: "🍞", price: 3, cost: 1.5, qty: 20, category: "مخبوزات" },
    { name: "طماطم بلدي", emoji: "🍅", price: 5, cost: 2, qty: 20, category: "خضار" },
    { name: "بطاطس محلي", emoji: "🥔", price: 4, cost: 2, qty: 20, category: "خضار" },
    { name: "تفاح أحمر", emoji: "🍎", price: 12, cost: 6, qty: 30, category: "فواكه" },
    { name: "موز فاخر", emoji: "🍌", price: 8, cost: 4, qty: 30, category: "فواكه" },
    { name: "صدر دجاج", emoji: "🍗", price: 35, cost: 20, qty: 15, category: "بروتينات" },
    { name: "مناديل ورقية", emoji: "🧻", price: 15, cost: 8, qty: 20, category: "منزلية" },
  ],
  "صيدلية": [
    { name: "باراسيتامول", emoji: "💊", price: 8, cost: 4, qty: 50, category: "مسكنات" },
    { name: "فيتامين C", emoji: "🍊", price: 35, cost: 18, qty: 30, category: "فيتامينات" },
    { name: "كريم مبيض", emoji: "🧴", price: 45, cost: 22, qty: 20, category: "عناية" },
    { name: "صابون يدين", emoji: "🫧", price: 12, cost: 6, qty: 30, category: "نظافة" },
    { name: "كمامات طبية", emoji: "😷", price: 15, cost: 7, qty: 50, category: "وقاية" },
    { name: "قياس ضغط الدم", emoji: "🩺", price: 150, cost: 80, qty: 5, category: "أجهزة" },
    { name: "ضمادات طبية", emoji: "🩹", price: 10, cost: 5, qty: 40, category: "إسعاف" },
    { name: "قياس الحرارة", emoji: "🌡️", price: 60, cost: 30, qty: 10, category: "أجهزة" },
    { name: "مكمل غذائي بروتين", emoji: "💪", price: 80, cost: 40, qty: 20, category: "مكملات" },
    { name: "شامبو طبيعي", emoji: "🧴", price: 25, cost: 12, qty: 25, category: "عناية" },
    { name: "حفاضات أطفال", emoji: "👶", price: 55, cost: 30, qty: 15, category: "أطفال" },
    { name: "حبوب كالسيوم", emoji: "🦴", price: 40, cost: 20, qty: 20, category: "فيتامينات" },
  ],
  "إلكترونيات": [
    { name: "شاحن USB-C سريع", emoji: "🔌", price: 45, cost: 20, qty: 15, category: "شواحن" },
    { name: "سماعات بلوتوث ترو", emoji: "🎧", price: 120, cost: 60, qty: 8, category: "سماعات" },
    { name: "كابل شحن جودة عالية", emoji: "🔋", price: 20, cost: 8, qty: 20, category: "كابلات" },
    { name: "حامل هاتف السيارة", emoji: "📱", price: 35, cost: 15, qty: 12, category: "اكسسوارات" },
    { name: "شاشة حماية زجاجية", emoji: "🖥️", price: 15, cost: 6, qty: 25, category: "حماية" },
    { name: "بطارية خارجية 10K", emoji: "⚡", price: 85, cost: 40, qty: 10, category: "شواحن" },
    { name: "ذاكرة فلاش 64 جيجا", emoji: "💾", price: 30, cost: 15, qty: 15, category: "تخزين" },
    { name: "ماوس لاسلكي مريح", emoji: "🖱️", price: 65, cost: 30, qty: 8, category: "محيطيات" },
    { name: "لوحة مفاتيح لاسلكية", emoji: "⌨️", price: 95, cost: 45, qty: 6, category: "محيطيات" },
    { name: "سبيكر بلوتوث خارجي", emoji: "🔊", price: 110, cost: 55, qty: 7, category: "سماعات" },
    { name: "كاميرا ويب 1080P", emoji: "📷", price: 180, cost: 90, qty: 4, category: "كاميرات" },
    { name: "راوتر واي فاي 6", emoji: "📡", price: 220, cost: 110, qty: 5, category: "شبكات" },
  ],
  "ملابس وأزياء": [
    { name: "قميص كلاسيكي رجالي", emoji: "👔", price: 85, cost: 40, qty: 20, category: "رجالي" },
    { name: "بنطلون جينز أزرق", emoji: "👖", price: 120, cost: 60, qty: 15, category: "بناطيل" },
    { name: "فستان بيج سهرة", emoji: "👗", price: 150, cost: 70, qty: 12, category: "نسائي" },
    { name: "حذاء رياضي مريح", emoji: "👟", price: 180, cost: 90, qty: 10, category: "أحذية" },
    { name: "حقيبة كتف جلدية", emoji: "👜", price: 130, cost: 65, qty: 8, category: "حقائب" },
    { name: "عباية سوداء مطرزة", emoji: "🧥", price: 200, cost: 100, qty: 10, category: "عبايات" },
    { name: "تيشيرت كاجوال قطني", emoji: "👕", price: 55, cost: 25, qty: 25, category: "كاجوال" },
    { name: "جوارب طقم ملون", emoji: "🧦", price: 15, cost: 6, qty: 30, category: "إكسسوار" },
    { name: "حزام ذو جودة عالية", emoji: "🔑", price: 60, cost: 28, qty: 15, category: "إكسسوار" },
    { name: "نظارة شمسية كلاسيك", emoji: "🕶️", price: 95, cost: 45, qty: 12, category: "إكسسوار" },
    { name: "ساعة معصم ذكية", emoji: "⌚", price: 250, cost: 120, qty: 6, category: "ساعات" },
    { name: "عطر رذاذ خفيف", emoji: "🌸", price: 180, cost: 85, qty: 8, category: "عطور" },
  ],
  "محل عطور": [
    { name: "عطر رجالي لافندر", emoji: "🌸", price: 250, cost: 120, qty: 10, category: "رجالي" },
    { name: "عطر بريز جاردن نسائي", emoji: "🌹", price: 220, cost: 100, qty: 10, category: "نسائي" },
    { name: "بخور العود والورد", emoji: "🕯️", price: 180, cost: 85, qty: 8, category: "بخور" },
    { name: "دهن عود سيوفي فاخر", emoji: "🌿", price: 350, cost: 170, qty: 5, category: "دهون" },
    { name: "كريم مسك ناعم", emoji: "🧴", price: 85, cost: 40, qty: 15, category: "عناية" },
    { name: "شامبو الصبار الطبيعي", emoji: "💆", price: 95, cost: 45, qty: 12, category: "شعر" },
    { name: "سواك أراك طبيعي", emoji: "🌱", price: 15, cost: 6, qty: 30, category: "طبيعي" },
    { name: "زيت الأرجان العضوي", emoji: "✨", price: 120, cost: 55, qty: 10, category: "زيوت" },
    { name: "صابون زيت زيتون خالص", emoji: "🫧", price: 45, cost: 20, qty: 20, category: "حمام" },
    { name: "لوشن العطور المخملية", emoji: "💝", price: 75, cost: 35, qty: 15, category: "عناية" },
    { name: "ماء الورد المركز", emoji: "🌺", price: 25, cost: 10, qty: 20, category: "طبيعي" },
    { name: "هدايا عطور طقم فاخر", emoji: "🎀", price: 135, cost: 60, qty: 15, category: "هدايا" },
  ],
  "أخرى": [
    { name: "منتج نموذج أ", emoji: "📦", price: 10, cost: 5, qty: 50, category: "عام" },
    { name: "منتج نموذج ب", emoji: "⭐", price: 20, cost: 10, qty: 30, category: "عام" },
    { name: "منتج نموذج ج", emoji: "🔥", price: 30, cost: 15, qty: 20, category: "عام" },
    { name: "خدمة نموذجية د", emoji: "🎯", price: 100, cost: 20, qty: 999, category: "خدمات" },
  ]
};

export const EMOJI_DB: Record<string, string[]> = {
  "⭐ مميز": ["⭐", "🌟", "✨", "💫", "🔥", "❤️", "💯", "🎯", "✅", "🏆", "👑", "💎", "🎁", "🎀", "🎊", "🎉"],
  "🍽️ طعام ومشروبات": [
    "☕", "🍵", "🧃", "💧", "🥤", "🧋", "🍺", "🍷", "🥛", "🍶",
    "🍔", "🍕", "🌮", "🌯", "🥙", "🧆", "🥗", "🥘", "🫕", "🍜",
    "🍝", "🍛", "🍣", "🍱", "🥟", "🍤", "🦞", "🦐", "🐟", "🥩",
    "🍗", "🍖", "🥓", "🥚", "🧀", "🫔", "🥪", "🌭", "🍟", "🍿",
    "🧁", "🎂", "🍰", "🥧", "🍮", "🍭", "🍬", "🍫", "🍩", "🍪",
    "🥐", "🥖", "🍞", "🥨", "🥯", "🪓", "🥞", "🧈", "🍳", "🥥",
    "🍎", "🍊", "🍋", "🍌", "🍇", "🍓", "🫐", "🍒", "🍑", "🥭",
  ],
  "💊 صيدلية وطب": [
    "💊", "💉", "🩺", "🩹", "🩻", "🧬", "🔬", "🏥", "⚕️", "🩼",
    "🦷", "👁️", "👃", "🫀", "🫁", "🧠", "🦴", "💪", "🩸", "🧪",
    "🌡️", "😷", "🥼", "🧤", "🌿", "🌱", "🌾", "🍃", "💆", "🛌",
  ],
  "🛒 سوبرماركت وبقالة": [
    "🛒", "🛍️", "🏪", "📦", "🏷️", "🔖", "💰", "🧾", "📋", "🫙",
    "🥫", "🧂", "🫓", "🍯", "🧴", "🧹", "🧺", "🧻", "🪣", "🧼",
    "🫧", "🪥", "🧽", "🧊", "🍶", "🫖", "🫗", "🥡", "💳", "📌",
  ],
  "👗 ملابس وأزياء": [
    "👗", "👔", "👖", "👠", "👟", "👞", "🥿", "👡", "👢", "🥾",
    "👜", "👝", "💼", "🎒", "🧳", "👒", "🎩", "🧢", "⛑️", "💍",
    "📿", "🧣", "🧤", "🧥", "🥻", "🩱", "🩲", "🩳", "👙", "👚",
  ],
  "📱 إلكترونيات": [
    "📱", "💻", "🖥️", "⌨️", "🖱️", "🖨️", "📷", "📸", "📹", "🎥",
    "📺", "📻", "🎙️", "🎚️", "🎛️", "📡", "🔋", "🔌", "💡", "🔦",
    "🕹️", "🎮", "🖲️", "💿", "📀", "💾", "⌚", "📟", "Fax", "🛜",
  ],
  "🌸 عطور وجمال": [
    "🌸", "🌹", "🌺", "🌻", "🌼", "💐", "🪷", "🌷", "🌿", "🍃",
    "🧴", "💄", "💅", "💋", "🪞", "🛁", "🚿", "🧼", "🫧", "💆",
    "✨", "💎", "💍", "📿", "🌙", "🕯️", "🪔", "🎀", "💝", "👑",
  ]
};

export const STORE_EMOJI_CATS: Record<string, string[]> = {
  "مطعم / كافيه": ["⭐ مميز", "🍽️ طعام ومشروبات", "🛒 سوبرماركت وبقالة"],
  "سوبرماركت / بقالة": ["⭐ مميز", "🛒 سوبرماركت وبقالة", "🍽️ طعام ومشروبات"],
  "صيدلية": ["⭐ مميز", "💊 صيدلية وطب", "🛒 سوبرماركت وبقالة"],
  "إلكترونيات": ["⭐ مميز", "📱 إلكترونيات", "🛒 سوبرماركت وبقالة"],
  "ملابس وأزياء": ["⭐ مميز", "👗 ملابس وأزياء", "🌸 عطور وجمال"],
  "محل عطور": ["⭐ مميز", "🌸 عطور وجمال", "👗 ملابس وأزياء"],
  "أخرى": ["⭐ مميز", "🍽️ طعام ومشروبات", "📱 إلكترونيات", "🛒 سوبرماركت وبقالة"]
};
