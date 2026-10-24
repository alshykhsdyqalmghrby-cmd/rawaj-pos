/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type LanguageCode = "ar" | "en" | "fr" | "de" | "hi" | "es";

export interface TranslationDict {
  nexusPos: string;
  smartCashierDesc: string;
  login: string;
  newStore: string;
  createStore: string;
  phoneNumber: string;
  enterPhone: string;
  activationCode: string;
  hideCode: string;
  showCode: string;
  lockoutSecs: string;
  loginBtn: string;
  storeNameLabel: string;
  storeNamePlaceholder: string;
  businessType: string;
  smsGatewayTitle: string;
  smsNotificationTitle: string;
  smsNotificationBody: string;
  smsDismiss: string;
  smsSendBtn: string;
  smsSentText: string;
  keepCodeWarning: string;
  regenerateCode: string;
  govStandardSub: string;
  pos: string;
  suspended: string;
  inventory: string;
  reports: string;
  employees: string;
  suppliers: string;
  debts: string;
  cashbox: string;
  settings: string;
  total: string;
  subtotal: string;
  tax: string;
  discount: string;
  extraCharges: string;
  cashier: string;
  customer: string;
  paymentMethod: string;
  cash: string;
  card: string;
  bank: string;
  suspendBtn: string;
  receiptBtn: string;
  checkoutBtn: string;
  noProducts: string;
  searchPlaceholder: string;
  viewGrid: string;
  viewList: string;
  logout: string;
  adminTitle: string;
  addressLabel: string;
  vatNumberLabel: string;
  defaultTaxLabel: string;
  currencyLabel: string;
  allowNegStockLabel: string;
  includesTaxLabel: string;
  resetDbBtn: string;
  saveBtn: string;
  cancelBtn: string;
  addQuantity: string;
  addBtn: string;
  productName: string;
  barcode: string;
  price: string;
  cost: string;
  quantity: string;
  category: string;
  emojiIcon: string;
  selectEmoji: string;
  closeBtn: string;
  customTaxOverride: string;
  lowStockLabel: string;
  barcodeScannerEnabled: string;
  exportCsv: string;
  importSamples: string;
  addNewProduct: string;
  deleteBtn: string;
  editBtn: string;
  lowStockAlert: string;
  outOfStock: string;
  employeeName: string;
  employeePin: string;
  employeeRole: string;
  employeeSalary: string;
  shiftHours: string;
  attendancePunch: string;
  checkIn: string;
  checkOut: string;
  advanceAdvance: string;
  addDebt: string;
  debtorName: string;
  amount: string;
  paid: string;
  debtType: string;
  dueDate: string;
  status: string;
  cashIn: string;
  cashOut: string;
  cashboxLedger: string;
  selectLanguage: string;
  multiTenantNote: string;
  generalManager: string;
  salesVolume: string;
  totalSales: string;
  totalProfit: string;
  netRevenue: string;
  recentInvoices: string;
  invoiceNumber: string;
  date: string;
  thermalReceiptTitle: string;
  zatcaQrCheck: string;
  allCategories: string;
  noSuspendedInvoices: string;
  resumeCart: string;
  draftPreview: string;
  hintArrows: string;
  settingsTitle: string;
  settingsSub: string;
  taxIdentitySettings: string;
  zatcaVatNum: string;
  cashierNameLabel: string;
  invoiceAndInvSettings: string;
  taxRateLabel: string;
  allowNegStockSub: string;
  priceIncludesTaxLabel: string;
  priceIncludesTaxSub: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationDict> = {
  ar: {
    nexusPos: "برق كاشير",
    smartCashierDesc: "برق كاشير - نظام الكاشير الذكي المتكامل للمبيعات والمخزون والربط الإلكتروني",
    login: "دخول الحساب",
    newStore: "متجر جديد",
    createStore: "إنشاء متجري وتفعيل الكاشير",
    phoneNumber: "رقم الجوال للتفعيل",
    enterPhone: "أدخل رقم الجوال المكون من 9 أرقام",
    activationCode: "رمز التفعيل (4 أرقام)",
    hideCode: "إخفاء الرمز",
    showCode: "إظهار الرمز",
    lockoutSecs: "النظام مقيد مؤقتاً. الرجاء الانتظار {secs} ثانية لتجربة الدخول الكودي مجدداً.",
    loginBtn: "دخول إلى حسابي",
    storeNameLabel: "اسم المتجر / الكافيه *",
    storeNamePlaceholder: "مثال: محمصة الكيف الفاخر",
    businessType: "نوع النشاط التجاري",
    smsGatewayTitle: "بوابة إرسال الرموز الهاتفية المليونية SMS Gateway",
    smsNotificationTitle: "💬 رسالة نصية جديدة (SMS)",
    smsNotificationBody: "الرمز السري لدخول متجرك في نيكسوس POS هو: {code}",
    smsDismiss: "حسناً، فهمت",
    smsSendBtn: "إرسال كود التحقق لجوالي 📱",
    smsSentText: "تم إرسال الكود للرقم بنجاح عبر شبكة الجوال الموحدة!",
    keepCodeWarning: " احتفظ بهذا الكود - الرمز ستحتاجه لتسجيل الدخول لتأمين حسابك الشخصي!",
    regenerateCode: "إعادة تخليق رمز جديد",
    govStandardSub: "نظام نيكسوس POS يعتمد معايير الحوكمة والتحقق المشفر ومكافحة تداخل المبيعات.",
    pos: "الكاشير مبيعات التجزئة",
    suspended: "الفواتير المعلقة والمجمدة",
    inventory: "إصدارات ومستودع البضائع",
    reports: "التقارير وسجل الفواتير",
    employees: "إدارة وبصمات الموظفين",
    suppliers: "طلبيات الموردين والتوريدات",
    debts: "سجل الذمم والديون المالية",
    cashbox: "حركة الخزينة والعهدة المالية",
    settings: "الإعدادات واللغة والضريبة",
    total: "الإجمالي النهائي",
    subtotal: "المجموع الفرعي",
    tax: "الضريبة",
    discount: "الخصم",
    extraCharges: "رسوم إضافية",
    cashier: "الكاشير",
    customer: "العميل",
    paymentMethod: "طريقة السداد",
    cash: "نقدي",
    card: "بطاقة مدى",
    bank: "تحويل بنكي",
    suspendBtn: "تعليق الفاتورة",
    receiptBtn: "معاينة الفاتورة",
    checkoutBtn: "إتمام ودفع",
    noProducts: "لا توجد سلع متوفرة في هذا القسم حالياً.",
    searchPlaceholder: "ابحث عن منتج بالاسم أو امسح الباركود...",
    viewGrid: "عرض شبكي",
    viewList: "عرض تسلسلي",
    logout: "تسجيل الخروج",
    adminTitle: "لوحة التحكم للمدير العام",
    addressLabel: "عنوان المتجر المطبوع",
    vatNumberLabel: "الرقم الضريبي الموحد ZATCA",
    defaultTaxLabel: "الضريبة الافتراضية (%)",
    currencyLabel: "رمز العملة المطبوعة",
    allowNegStockLabel: "البيع عند نفاد المخزون",
    includesTaxLabel: "الأسعار شاملة الضريبة",
    resetDbBtn: "مسح وتهيئة كافة جداول قواعد البيانات المحلية",
    saveBtn: "حفظ ومزامنة ورقة البيانات",
    cancelBtn: "إلغاء الأمر",
    addQuantity: "إضافة كمية",
    addBtn: "إضافة جديد",
    productName: "اسم الصنف",
    barcode: "رقم الباركود",
    price: "سعر البيع",
    cost: "سعر التكلفة والأصول",
    quantity: "المقدار المتوفر",
    category: "التصنيف",
    emojiIcon: "الأيقونة (رمز تجسيدي)",
    selectEmoji: "اختر أيقونة",
    closeBtn: "إغلاق",
    customTaxOverride: "أخرى (نسبة مخصصة %):",
    lowStockLabel: "حد تنبيه انخفاض الرصيد",
    barcodeScannerEnabled: "تم تفعيل القارئ الآلي للباركود والموازين",
    exportCsv: "تصدير ورقة البيانات (CSV)",
    importSamples: "استيراد عينات نموذجية افتراضية",
    addNewProduct: "إضافة صنف جديد كلياً للمستودع",
    deleteBtn: "حذف نهائي",
    editBtn: "تعديل تفصيلي",
    lowStockAlert: "مقار الصنف منخفض!",
    outOfStock: "نفد تماماً!",
    employeeName: "اسم الموظف المكتوب",
    employeePin: "رمز المرور (PIN) الضوئي الخاص به",
    employeeRole: "المسمى الوظيفي والدور",
    employeeSalary: "الراتب الشهري الأساسي",
    shiftHours: "ساعات النوبات والورديات",
    attendancePunch: "سجل تسجيل الحصور والانصراف (البصمة الذكية)",
    checkIn: "تسجيل حضور",
    checkOut: "تسجيل انصراف",
    advanceAdvance: "صرف سلفة مالية",
    addDebt: "قيد ذمة مالية جديدة",
    debtorName: "الاسم المستحق عليه الدين",
    amount: "إجمالي قيمة الدين",
    paid: "المسترد والمدفوع حتى الآن",
    debtType: "نوع الدين الفئوي",
    dueDate: "التاريخ النهائي للاستحقاق",
    status: "حالة السداد الفعلي",
    cashIn: "تغذية نقدية (وارد للصندوق)",
    cashOut: "صرف مالي (خارج من الصندوق)",
    cashboxLedger: "دفتر الأستاذ للحركة النقدية اليومية",
    selectLanguage: "لغة العرض والواجهة",
    multiTenantNote: "تأمين ملايين المتاجر: مبيعاتك وملفاتك مفرزة ومستقلة تماماً في تشفيرها المحلي.",
    generalManager: "المدير العام",
    salesVolume: "حجم المبيعات الفائتة",
    totalSales: "إجمالي مبيعات المتجر",
    totalProfit: "صافي الأرباح المحتسبة",
    netRevenue: "صافي الإيداعات النقدية",
    recentInvoices: "قائمة الفواتير الصادرة حديثاً",
    invoiceNumber: "رقم الفاتورة",
    date: "التاريخ والوقت",
    thermalReceiptTitle: "فاتورة الزكاة والدخل والجمارك المبسطة وبطاقة سداد",
    zatcaQrCheck: "مكود ومرخص لـ ZATCA QR",
    allCategories: "الكل",
    noSuspendedInvoices: "لا توجد فواتير معلقة حالياً في الحافظة.",
    resumeCart: "استئناف السلة",
    draftPreview: "فاتورة معاينة مؤقتة",
    hintArrows: "تلميح: يمكنك التنقل بالأسهم ⬆️ ⬇️ واضغط Enter ↵ لإضافة الصنف للسلة بسرعة!",
    settingsTitle: "إعدادات المتجر والضريبة والخيارات",
    settingsSub: "قم بتخصيص هويات الفاتورة المبسطة، نسب الضرائب، خيارات البيع واللغة الافتراضية",
    taxIdentitySettings: "الهوية القانونية والضريبية للمتجر",
    zatcaVatNum: "الرقم الضريبي الموحد ZATCA",
    cashierNameLabel: "اسم الكاشير / المسؤول الافتراضي",
    invoiceAndInvSettings: "إعدادات الفاتورة والمخزون والخيارات",
    taxRateLabel: "نسبة الضريبة الافتراضية (%)",
    allowNegStockSub: "السماح ببيع السلع حتى لو كانت كميتها صفر أو سالبة بالمخزن",
    priceIncludesTaxLabel: "الأسعار شاملة الضريبة المضافة مسبقاً",
    priceIncludesTaxSub: "الفاتورة ستحسب الضريبة داخلياً دون زيادتها فوق سعر السلعة المعروض"
  },
  en: {
    nexusPos: "Barq Cashier",
    smartCashierDesc: "Barq Cashier - Smart Integrated Cashier, Inventory & Sales POS Platform",
    login: "Account Login",
    newStore: "Register Store",
    createStore: "Create Store & Activate Cashier",
    phoneNumber: "Mobile Number",
    enterPhone: "Enter 9-digit mobile number",
    activationCode: "Activation PIN (4 digits)",
    hideCode: "Hide Code",
    showCode: "Show Code",
    lockoutSecs: "System temporary locked. Please wait {secs}s to attempt PIN entry again.",
    loginBtn: "Login to POS Stream",
    storeNameLabel: "Store / Cafe Name *",
    storeNamePlaceholder: "e.g., Luxury Beans Roastery",
    businessType: "Business Activity Sector",
    smsGatewayTitle: "High-Scale SMS Distribution Network",
    smsNotificationTitle: "💬 New Text Message (SMS)",
    smsNotificationBody: "Your activation secure PIN for Nexus POS is: {code}",
    smsDismiss: "Got it, thanks!",
    smsSendBtn: "Send OTP Secure PIN via SMS 📱",
    smsSentText: "OTP Secure PIN sent successfully over SMS cellular grid!",
    keepCodeWarning: "Store this code securely. You will need this code to authenticate into your store environment!",
    regenerateCode: "Regenerate New Code",
    govStandardSub: "Nexus POS implements advanced sandboxing and strict local partitioning to prevent account interlink leaks.",
    pos: "Sales Point Workstation",
    suspended: "Suspended Bill Invoices",
    inventory: "Product Inventory Stock",
    reports: "Finance Ledger & Invoices",
    employees: "Employee Cards & Presence",
    suppliers: "Supplier Supply Chains",
    debts: "Liability & Debt Registers",
    cashbox: "Cash Drawer Records",
    settings: "Settings, Language & Tax",
    total: "Grand Total",
    subtotal: "Subtotal Amount",
    tax: "VAT Amount",
    discount: "Discount",
    extraCharges: "Delivery Fees",
    cashier: "Cashier Agent",
    customer: "Client Name",
    paymentMethod: "Settlement Type",
    cash: "Hard Cash",
    card: "Card Payment / POS",
    bank: "Bank Wire Transfer",
    suspendBtn: "Hold Invoice",
    receiptBtn: "Preview Draft",
    checkoutBtn: "Complete Settle",
    noProducts: "No products introduced in this specific category.",
    searchPlaceholder: "Search for a product or sweep barcode digits...",
    viewGrid: "Grid Layout View",
    viewList: "Linear List View",
    logout: "Log Out Store",
    adminTitle: "General Manager Dashboard Overlord",
    addressLabel: "Store Printed Address",
    vatNumberLabel: "Unified ZATCA VAT License",
    defaultTaxLabel: "Universal VAT Base Rate (%)",
    currencyLabel: "Currency Printed Code",
    allowNegStockLabel: "Allow Negative Stock Sales",
    includesTaxLabel: "Prices Includes Built-In VAT",
    resetDbBtn: "Truncate local state buffers completely",
    saveBtn: "Save Profile Sync",
    cancelBtn: "Abort Operation",
    addQuantity: "Restock Stock",
    addBtn: "Create Entry",
    productName: "Item Description",
    barcode: "Universal Barcode SKU",
    price: "Retail Sale Price",
    cost: "Original Resource Cost",
    quantity: "Units remaining",
    category: "Section Group",
    emojiIcon: "Visual Emoji Frame",
    selectEmoji: "Choose Emoji",
    closeBtn: "Dismiss",
    customTaxOverride: "Custom Override Rate (%):",
    lowStockLabel: "Low stock flash alarm threshold",
    barcodeScannerEnabled: "Automatic barcode hardware hooks are active",
    exportCsv: "Export database ledger (CSV)",
    importSamples: "Import standard system assets presets",
    addNewProduct: "Introduce brand new SKU line into workstation",
    deleteBtn: "Purge Archive",
    editBtn: "Modify Element",
    lowStockAlert: "Stock low alert!",
    outOfStock: "Out of Stock!",
    employeeName: "Employee Legal Name",
    employeePin: "System PIN access code",
    employeeRole: "Corporate designation role",
    employeeSalary: "Basic monthly salary",
    shiftHours: "Daily shift schedules",
    attendancePunch: "Digital Attendance Clocking Pad",
    checkIn: "Clock In Entry",
    checkOut: "Clock Out Exit",
    advanceAdvance: "Disburse Salary Offset",
    addDebt: "Register Debt Slip",
    debtorName: "Liaison Debtor Full Name",
    amount: "Amount Outstanding",
    paid: "Amount Repaid Upfront",
    debtType: "Account Category Debt",
    dueDate: "Maturity Final Date",
    status: "Receipt Settle Status",
    cashIn: "Cash Inflow Deposit",
    cashOut: "Terminal Expenditure Withdrawal",
    cashboxLedger: "Daily cash ledger audits",
    selectLanguage: "Display Language Profile",
    multiTenantNote: "Millions Scalability: State arrays are fully encapsulated. Absolute segregation guaranteed.",
    generalManager: "General Master Executive",
    salesVolume: "Aggregated Gross Volume",
    totalSales: "Store Revenue Aggregated",
    totalProfit: "Net Calculated Margins",
    netRevenue: "Net Cashbox Bankrolls",
    recentInvoices: "Recently Executed Invoices",
    invoiceNumber: "Invoice SKU",
    date: "Audit Log Timestamp",
    thermalReceiptTitle: "ZATCA Simplified Tax e-Invoice Receipt",
    zatcaQrCheck: "Pre-validated for ZATCA QR Compliant Engine",
    allCategories: "All Products",
    noSuspendedInvoices: "Zero tickets currently parked on hold.",
    resumeCart: "De-freeze Cart",
    draftPreview: "Temporary Draft Ticket Only",
    hintArrows: "Protip: Move with ⬆️ ⬇️ arrows; strike Enter ↵ to append SKU straight into invoice cart!",
    settingsTitle: "Store, Tax & System Settings",
    settingsSub: "Customize simplified invoices, tax rates, sales options, and default language",
    taxIdentitySettings: "Legal & Tax Identity Settings",
    zatcaVatNum: "Unified ZATCA VAT License",
    cashierNameLabel: "Default Cashier / Manager Name",
    invoiceAndInvSettings: "Invoice, Inventory & Options Settings",
    taxRateLabel: "Universal VAT Base Rate (%)",
    allowNegStockSub: "Allow selling products even if quantity is zero or negative in stock",
    priceIncludesTaxLabel: "Prices Includes Built-In VAT",
    priceIncludesTaxSub: "Tax will be calculated internally without adding layout charges over displayed price"
  },
  fr: {
    nexusPos: "Barq Cashier",
    smartCashierDesc: "Barq Cashier - Caisse Enregistreuse Intelligente, Inventaire & Ventes POS",
    login: "Connexion Client",
    newStore: "Créer un Magasin",
    createStore: "Activer mon Magasin & Caisse",
    phoneNumber: "Numéro de Mobile",
    enterPhone: "Entrez un numéro de mobile à 9 chiffres",
    activationCode: "Code PIN d'Activation (4 chiffres)",
    hideCode: "Masquer le Code",
    showCode: "Afficher le Code",
    lockoutSecs: "Système bloqué. Veuillez patienter {secs}s avant de réessayer.",
    loginBtn: "Accéder au Terminal POS",
    storeNameLabel: "Nom du Commerce / Café *",
    storeNamePlaceholder: "Ex: Café Brasserie de la Place",
    businessType: "Catégorie Commerciale",
    smsGatewayTitle: "Passerelle SMS Haute Échelle Mondiale",
    smsNotificationTitle: "💬 Nouveau SMS de Sécurité",
    smsNotificationBody: "Le code PIN d'activation de votre boutique Nexus POS est: {code}",
    smsDismiss: "D'accord, compris",
    smsSendBtn: "Envoyer le PIN par SMS 📱",
    smsSentText: "Le code de vérification vous a été envoyé par SMS cellulaire!",
    keepCodeWarning: "Conservez précieusement ce code pour vos futures sessions de caisse privées!",
    regenerateCode: "Régénérer un Code Unique",
    govStandardSub: "La base Nexus POS assure un cloisonnement étanche afin d'empêcher les fuites de données d'un compte à l'autre.",
    pos: "Caisse & Vente",
    suspended: "Tickets suspendus / En attente",
    inventory: "Stock & Catalogue Articles",
    reports: "Rapports & Grand Livre",
    employees: "Équipe & Présence Horaire",
    suppliers: "Gestion Consor & Fournisseurs",
    debts: "Registre des Dettes & Créances",
    cashbox: "Caisse Commune",
    settings: "Paramètres, Langue & Taxes",
    total: "Total Global",
    subtotal: "Sous-total HT",
    tax: "TVA Applicable",
    discount: "Remise Accordée",
    extraCharges: "Frais annexes",
    cashier: "Caissier en service",
    customer: "Nom du Client",
    paymentMethod: "Mode de Règlement",
    cash: "Monnaie / Espèces",
    card: "CB / Borne",
    bank: "Télé-Versement",
    suspendBtn: "Mettre en attente",
    receiptBtn: "Aperçu Ticket",
    checkoutBtn: "Encaisser & Clôturer",
    noProducts: "Aucun article disponible dans cette section.",
    searchPlaceholder: "Cherchez un article ou scannez un code-barres...",
    viewGrid: "Vue Grille",
    viewList: "Vue Liste",
    logout: "Fermer la Caisse",
    adminTitle: "Direction Générale Executive",
    addressLabel: "Adresse de l'Établissement",
    vatNumberLabel: "Numéro de TVA de l'Établissement",
    defaultTaxLabel: "Taux de TVA par défaut (%)",
    currencyLabel: "Symbole Monétaire imprimé",
    allowNegStockLabel: "Autoriser Vente Hors-Stock",
    includesTaxLabel: "Les Tarifs Intègrent la TVA",
    resetDbBtn: "Effacer la totalité de la base de données",
    saveBtn: "Sauvegarder et Synchroniser",
    cancelBtn: "Abandonner",
    addQuantity: "Approvisionner",
    addBtn: "Ajouter un article",
    productName: "Description Article",
    barcode: "SKU / Code-barres",
    price: "Prix Public TTC",
    cost: "H.T. Coût de Revient",
    quantity: "Quantité en Réserve",
    category: "Groupe Rayon",
    emojiIcon: "Icône Emoji",
    selectEmoji: "Sélectionner Emoji",
    closeBtn: "Fermer",
    customTaxOverride: "Autre Taux Personnalisé (%):",
    lowStockLabel: "Seuil critique d'alerte",
    barcodeScannerEnabled: "Scanner de caisse et balances connectés en temps réel",
    exportCsv: "Exporter la feuille comptable CSV",
    importSamples: "Importer un catalogue échantillon",
    addNewProduct: "Créer un nouvel enregistrement SKU",
    deleteBtn: "Supprimer de la Base",
    editBtn: "Fiche d'édition",
    lowStockAlert: "Alerte stock bas!",
    outOfStock: "En rupture complète!",
    employeeName: "Nom d'état-civil",
    employeePin: "Code PIN d'identification unique",
    employeeRole: "Qualité / Poste",
    employeeSalary: "Mensualité contractuelle",
    shiftHours: "Emplois du temps quotidiens",
    attendancePunch: "Pointeuse Biométrique Simulée",
    checkIn: "Pointer Entrée",
    checkOut: "Pointer Sortie",
    advanceAdvance: "Octroyer Acompte",
    addDebt: "Enregistrer une créance",
    debtorName: "Nom légal du Débiteur",
    amount: "Montant Nominal",
    paid: "Somme Partiellement Reçue",
    debtType: "Catégorie Compte Débiteurs",
    dueDate: "Date d'Échéance",
    status: "Règlement effectif",
    cashIn: "Versement de caisse",
    cashOut: "Décaissement d'espèces",
    cashboxLedger: "Émulation des flux physiques et coffres",
    selectLanguage: "Configuration linguistique",
    multiTenantNote: "Échelle de plusieurs millions: vos profils de ventes sont 100% isolés hermétiquement avec clés chiffrées.",
    generalManager: "Directeur Général",
    salesVolume: "Volume Total Cumulé",
    totalSales: "Chiffre d'Affaires Brut",
    totalProfit: "Marge Nette Estimée",
    netRevenue: "Flux nets d'espèces",
    recentInvoices: "Dernières Ventes Enregistrées",
    invoiceNumber: "Ticket N°",
    date: "Date d'enregistrement",
    thermalReceiptTitle: "Facture de caisse simplifiée & Reçu fiscal conforme",
    zatcaQrCheck: "Certifié conforme ZATCA QR pour transactions électroniques",
    allCategories: "Tout le catalogue",
    noSuspendedInvoices: "Aucune note garée en attente.",
    resumeCart: "Récupérer le panier",
    draftPreview: "Brouillon provisoire non probant",
    hintArrows: "Raccourci: Naviguez avec ⬆️ ⬇️ sur vos touches et tapez Enter ↵ pour ajouter au panier!",
    settingsTitle: "Paramètres du commerce, des taxes et du système",
    settingsSub: "Personnalisez les factures simplifiées, les taux de taxes, les options de vente et la langue",
    taxIdentitySettings: "Identité légale et fiscale du magasin",
    zatcaVatNum: "Numéro de TVA unifié ZATCA",
    cashierNameLabel: "Nom du caissier / gestionnaire par défaut",
    invoiceAndInvSettings: "Paramètres de facture, stock et options",
    taxRateLabel: "Taux de TVA de base universel (%)",
    allowNegStockSub: "Autoriser la vente même si la quantité en stock est nulle ou négative",
    priceIncludesTaxLabel: "Les tarifs intègrent la TVA",
    priceIncludesTaxSub: "La taxe sera calculée en interne sans ajouter de frais supplémentaires au prix affiché"
  },
  de: {
    nexusPos: "Barq Cashier",
    smartCashierDesc: "Barq Cashier - Intelligentes Kassensystem mit Lagerverwaltung",
    login: "Händler-Anmeldung",
    newStore: "Neue Kasse",
    createStore: "Laden anlegen & Kasse starten",
    phoneNumber: "Mobilfunknummer",
    enterPhone: "Tragen Sie Ihre 9-stellige Nummer ein",
    activationCode: "Freischalt-PIN (4 Ziffern)",
    hideCode: "Code verbergen",
    showCode: "Code anzeigen",
    lockoutSecs: "System gesperrt. Bitte weichen Sie aus und warten Sie {secs}s.",
    loginBtn: "Zur Kasse navigieren",
    storeNameLabel: "Name deines Geschäfts / Cafés *",
    storeNamePlaceholder: "z.B. Premium Kaffeerösterei",
    businessType: "Geschäftsbereich",
    smsGatewayTitle: "Skalierbare Telekom-Integrations-SMS",
    smsNotificationTitle: "💬 Neue SMS erhalten",
    smsNotificationBody: "Ihr Freischalt-PIN für Ihr Nexus POS System lautet: {code}",
    smsDismiss: "Verstanden, danke!",
    smsSendBtn: "Aktivierungs-PIN per SMS anfordern 📱",
    smsSentText: "OTP SMS-Zertifikat wurde über den Mobilfunkkanal gesendet!",
    keepCodeWarning: "Prägen Sie sich diesen Code ein. Er authentifiziert dieses konkrete Terminal!",
    regenerateCode: "Neuen Code anfordern",
    govStandardSub: "Nexus POS implementiert kryptografisch getrennte Datentöpfe, um Mandanten-Überschneidungen zu verhindern.",
    pos: "Verkaufsterminal",
    suspended: "Parkplatz / Offene Bons",
    inventory: "Warenhaus & Bestand",
    reports: "Finanz-Berichte",
    employees: "Personal & Schichtplan",
    suppliers: "Lieferanten & Supply-Chain",
    debts: "Schuldner & Skontobuch",
    cashbox: "Bargeld & Kassenlade",
    settings: "Einstellungen, Sprache & MwSt",
    total: "Gesamtsumme",
    subtotal: "Nettosumme",
    tax: "MwSt.-Betrag",
    discount: "Rabatt-Abschlag",
    extraCharges: "Servicegebühren",
    cashier: "Diensthabender Kassierer",
    customer: "Kundenname",
    paymentMethod: "Zahlungsart",
    cash: "Bargeld",
    card: "EG Karte / POS Terminal",
    bank: "Banküberweisung",
    suspendBtn: "Bon zwischenspeichern",
    receiptBtn: "Vorschau drucken",
    checkoutBtn: "Kassieren & Buchen",
    noProducts: "Derzeit keine Artikel in dieser Kategorie vorhanden.",
    searchPlaceholder: "Nach Name suchen oder Strichcode einscannen...",
    viewGrid: "Kachelansicht",
    viewList: "Listenansicht",
    logout: "Terminal sperren",
    adminTitle: "Hauptverwaltung & Systemsteuerung",
    addressLabel: "Physische Geschäftsadresse",
    vatNumberLabel: "Umsatzsteuer-Identifikationsnummer (Ust-ID)",
    defaultTaxLabel: "Regel-Umsatzsteuer (%)",
    currencyLabel: "Gedrucktes Währungssymbol",
    allowNegStockLabel: "Minusbestände erlauben",
    includesTaxLabel: "Preise verstehen sich Brutto",
    resetDbBtn: "Gesamte Datenbank unwiderruflich leeren",
    saveBtn: "Profil sichern und spiegeln",
    cancelBtn: "Abbrechen",
    addQuantity: "Einlagern",
    addBtn: "Hinzufügen",
    productName: "Artikelbezeichnung",
    barcode: "SKU / EAN-Barcode",
    price: "Brutto-Verkaufspreis",
    cost: "Netto-Einkaufspreis",
    quantity: "Menge im Bestand",
    category: "Warengruppe",
    emojiIcon: "Bildliches Emoji-Symbol",
    selectEmoji: "Emoji auswählen",
    closeBtn: "Schließen",
    customTaxOverride: "Anderer Steuersatz (%):",
    lowStockLabel: "Benachrichtigungsschwelle (Mindestmenge)",
    barcodeScannerEnabled: "Automatisches Scannen und Wiegen im Kassenbetrieb ist aktiv",
    exportCsv: "Kassenbuch exportieren (CSV)",
    importSamples: "Beispieldatenbank importieren",
    addNewProduct: "Neuen SKU-Eintrag anlegen",
    deleteBtn: "Eintrag löschen",
    editBtn: "Bearbeiten",
    lowStockAlert: "Lagerbestand knapp!",
    outOfStock: "Ausverkauft!",
    employeeName: "Voller Name des Angestellten",
    employeePin: "System-PIN des Angestellten",
    employeeRole: "Berufsbezeichnung / Funktion",
    employeeSalary: "Grundgehalt monatlich",
    shiftHours: "Schichtpläne",
    attendancePunch: "Virtuelle Stempeluhr (Kartenlesung)",
    checkIn: "Einstempeln",
    checkOut: "Ausstempeln",
    advanceAdvance: "Vorschuss gewähren",
    addDebt: "Debitor-Eintrag erfassen",
    debtorName: "Name des Schuldners",
    amount: "Offener Betrag",
    paid: "Bereits zurückgezahlt",
    debtType: "Schuldner-Kategorie",
    dueDate: "Fälligkeitstag",
    status: "Zahlungsstatus",
    cashIn: "Kassensturz-Einzahlung",
    cashOut: "Ladenkasse-Auszahlung",
    cashboxLedger: "Überwachung physischer Bargeldguthaben",
    selectLanguage: "Benutzeroberflächensprache",
    multiTenantNote: "Multimillionen-Fähigkeit: Ihre Buchungen sind 100% isoliert und mandantenfähig geschützt.",
    generalManager: "Geschäftsführer",
    salesVolume: "Kumulierter Gesamtumsatz",
    totalSales: "Gesamtumsatz Brutto",
    totalProfit: "Erwarteter Reingewinn",
    netRevenue: "Reine Bareinlagen",
    recentInvoices: "Letzte Belege",
    invoiceNumber: "Bon SKU",
    date: "Erstellungszeitpunkt",
    thermalReceiptTitle: "Vereinfachte Rechnung für Steuer- und MwSt-Zwecke",
    zatcaQrCheck: "ZATCA QR-code-konform registriertes Kassensystem",
    allCategories: "Gesamtes Sortiment",
    noSuspendedInvoices: "Keine geparkten Bons im Puffer.",
    resumeCart: "Bon holen",
    draftPreview: "Unverbindlicher Belegentwurf",
    hintArrows: "Tipp: Nutze die Pfeiltasten ⬆️ ⬇️ und klicke Enter ↵ um Artikel blitzschnell zu buchen!",
    settingsTitle: "Geschäfts-, Steuer- und System-Einstellungen",
    settingsSub: "Passen Sie vereinfachte Rechnungen, Steuersätze, Verkaufsoptionen und die Standardsprache an",
    taxIdentitySettings: "Rechtliche & steuerliche Identitätseinstellungen",
    zatcaVatNum: "Einheitliche ZATCA-Umsatzsteuer-Identifikationsnummer",
    cashierNameLabel: "Standardmäßiger Kassierer-/Managername",
    invoiceAndInvSettings: "Rechnungs-, Bestands- und Optioneneinstellungen",
    taxRateLabel: "Allgemeiner Basis-Umsatzsteuersatz (%)",
    allowNegStockSub: "Verkauf von Produkten zulassen, selbst wenn die Menge im Bestand null oder negativ ist",
    priceIncludesTaxLabel: "Preise verstehen sich Brutto (inkl. MwSt.)",
    priceIncludesTaxSub: "Die Steuer wird intern berechnet, ohne zusätzliche Gebühren auf den angezeigten Preis aufzuschlagen"
  },
  hi: {
    nexusPos: "बरक़ कशियर",
    smartCashierDesc: "बरक़ कशियर - स्मार्ट कैशियर, इन्वेंट्री और बिक्री प्रबंधन टर्मिनल",
    login: "खाता लॉगिन",
    newStore: "नया स्टोर खोलें",
    createStore: "स्टोर बनाएं और कैशियर शुरू करें",
    phoneNumber: "मोबाइल नंबर",
    enterPhone: "अपना 9-अंकीय मोबाइल नंबर डालें",
    activationCode: "सक्रियण कोड (4 अंक)",
    hideCode: "कोड छुपाएं",
    showCode: "कोड दिखाएं",
    lockoutSecs: "सिस्टम अस्थायी रूप से लॉक है। कृपया {secs} सेकंड प्रतीक्षा करें।",
    loginBtn: "कैशियर डेस्क में प्रवेश करें",
    storeNameLabel: "स्टोर / कैफ़े का नाम *",
    storeNamePlaceholder: "उदा: अमृत कैफ़े एंड बेकरी",
    businessType: "व्यापार का प्रकार",
    smsGatewayTitle: "हाई-स्केल एसएमएस गेटवे नेटवर्क",
    smsNotificationTitle: "💬 नया एसएमएस संदेश प्राप्त हुआ",
    smsNotificationBody: "नेक्सस POS में आपके स्टोर का वन-टाइम लॉगिन पिन है: {code}",
    smsDismiss: "ठीक है, मान गया",
    smsSendBtn: "मोबाइल पर ओटीपी कोड भेजें 📱",
    smsSentText: "ओटीपी कोड मोबाइल नेटवर्क के माध्यम से सफलतापूर्वक भेजा गया!",
    keepCodeWarning: "कृपया इस पिन को संजोकर रखें - इसे लॉगिन सुरक्षा के लिए उपयोग किया जाएगा!",
    regenerateCode: "नया पिन कोड उत्पन्न करें",
    govStandardSub: "नेक्सस POS सुरक्षित साझाकरण और पृथक्करण लागू करता है ताकि कोई खाता आपस में न मिले।",
    pos: "रिटेल बिक्री डेस्क",
    suspended: "होल्ड / लंबित बिल",
    inventory: "स्टोर गोदाम और स्टॉक",
    reports: "दैनिक रिपोर्ट्स और बिल",
    employees: "कर्मचारी हाजिरी और वेतन",
    suppliers: "आपूर्तिकर्ता (सप्लायर्स)",
    debts: "उधारी और ऋण रजिस्टर",
    cashbox: "नकद तिजोरी विवरण",
    settings: "सेटिंग्स, भाषा और कर",
    total: "कुल राशि",
    subtotal: "उप-कुल (बिना टैक्स)",
    tax: "जीएसटी / टैक्स राशि",
    discount: "छूट (डिस्काउंट)",
    extraCharges: "अतिरिक्त शुल्क",
    cashier: "कैशियर ऑपरेटर",
    customer: "ग्राहक का नाम",
    paymentMethod: "भुगतान प्रकार",
    cash: "नकद भुगतान",
    card: "कार्ड / यूपीआई",
    bank: "सीधा बैंक ट्रांसफर",
    suspendBtn: "बिल होल्ड करें",
    receiptBtn: "पर्ची का पूर्वावलोकन",
    checkoutBtn: "भुगतान पूर्ण करें",
    noProducts: "इस श्रेणी में वर्तमान में कोई उत्पाद उपलब्ध नहीं है।",
    searchPlaceholder: "उत्पाद का नाम खोजें या बारकोड स्कैन करें...",
    viewGrid: "ग्रिड व्यू",
    viewList: "लिस्ट व्यू",
    logout: "लॉग आउट करें",
    adminTitle: "मुख्य प्रबंधक डैशबोर्ड",
    addressLabel: "स्टोर का पता",
    vatNumberLabel: "जीएसटी टैक्स पंजीकरण नंबर",
    defaultTaxLabel: "डिफ़ॉल्ट टैक्स रेट (%)",
    currencyLabel: "मुद्रा प्रतीक (करेंसी सिंबल)",
    allowNegStockLabel: "स्टॉक न होने पर भी बेचना जारी रखें",
    includesTaxLabel: "कर (टैक्स) की कीमतें शामिल हैं",
    resetDbBtn: "सभी स्थानीय डेटाबेस मिटाएं और नई शुरुआत करें",
    saveBtn: "प्रोफ़ाइल सहेजें और सिंक करें",
    cancelBtn: "रद्द करें",
    addQuantity: "स्टॉक रीलोड",
    addBtn: "नया जोड़ें",
    productName: "आइटम का नाम",
    barcode: "यूनिवर्सल बारकोड SKU",
    price: "खुदरा बिक्री मूल्य",
    cost: "लागत लागत (क्रय मूल्य)",
    quantity: "उपलब्ध मात्रा",
    category: "श्रेणी (कैटेगरी)",
    emojiIcon: "चिह्न (इमोजी)",
    selectEmoji: "इमोजी चुनें",
    closeBtn: "बंद करें",
    customTaxOverride: "अन्य (अनुकूलित दरें %):",
    lowStockLabel: "न्यूनतम स्टॉक चेतावनी सीमा",
    barcodeScannerEnabled: "स्वचालित स्कैनर और बारकोड सिस्टम सक्रिय है",
    exportCsv: "डेटाबेस निर्यात (CSV)",
    importSamples: "नमूना डेटा आयात करें",
    addNewProduct: "कैशियर स्टोर में नई वस्तु जोड़ें",
    deleteBtn: "हटाएं",
    editBtn: "संपादित करें",
    lowStockAlert: "स्टॉक ख़त्म होने वाला है!",
    outOfStock: "स्टॉक समाप्त!",
    employeeName: "कर्मचारी का नाम",
    employeePin: "कैशियर पिन कोड",
    employeeRole: "पद / श्रेणी",
    employeeSalary: "मासिक मूल वेतन",
    shiftHours: "दैनिक काम के घंटे",
    attendancePunch: "स्मार्ट हाजिरी फिंगरप्रिंट पैड",
    checkIn: "हाजिरी लगाएं (चेक इन)",
    checkOut: "प्रस्थान करें (चेक आउट)",
    advanceAdvance: "अग्रिम भुगतान दें",
    addDebt: "उधारी पर्ची जोड़ें",
    debtorName: "देनदार का नाम",
    amount: "कुल देय राशि",
    paid: "अब तक भुगतान की गई राशि",
    debtType: "उधारी प्रकार",
    dueDate: "अंतिम भुगतान तिथि",
    status: "सदाबहार भुगतान स्थिति",
    cashIn: "तिजोरी में नकद जमा",
    cashOut: "तिजोरी से बाहर नकद खर्च",
    cashboxLedger: "तिजोरी का नकद ऑडिट बहीखाता",
    selectLanguage: "प्रणाली भाषा बदलें",
    multiTenantNote: "लाखों उपयोगकर्ताओं हेतु सुरक्षित: आपका और अन्य सभी स्टोर्स का डेटा पूरी तरह अगल और सुरक्षित है।",
    generalManager: "सामान्य प्रबंधक",
    salesVolume: "कुल संचित बिक्री",
    totalSales: "कुल बिक्री मूल्य",
    totalProfit: "शुद्ध लाभ",
    netRevenue: "तिजोरी का शुद्ध शेष",
    recentInvoices: "हाल ही में जारी किए गए बिलों की सूची",
    invoiceNumber: "बिल नंबर",
    date: "दिनांक और समय",
    thermalReceiptTitle: "सरलीकृत वैधानिक ई-टैक्स इनवॉइस पर्ची",
    zatcaQrCheck: "विधिक कर क्यूआर कोड के अनुरूप मान्य",
    allCategories: "सभी उत्पाद",
    noSuspendedInvoices: "पार्क किया हुआ कोई बिल लंबित नहीं है।",
    resumeCart: "बिल बहाल करें",
    draftPreview: "अस्थायी पर्ची केवल पूर्वावलोकन के लिए",
    hintArrows: "टिप: ⬆️ ⬇️ तीरों से नेविगेट करें और उत्पाद को सीधे जोड़ने के लिए Enter ↵ दबाएं!",
    settingsTitle: "स्टोर, टैक्स और सिस्टम सेटिंग्स",
    settingsSub: "सरलीकृत इनवॉइस, टैक्स दरें, बिक्री विकल्प और डिफ़ॉल्ट भाषा कस्टमाइज़ करें",
    taxIdentitySettings: "कानूनी और टैक्स पहचान सेटिंग्स",
    zatcaVatNum: "जीएसटी टैक्स पंजीकरण नंबर",
    cashierNameLabel: "डिफ़ॉल्ट कैशियर / प्रबंधक का नाम",
    invoiceAndInvSettings: "इनवॉइस, स्टॉक और विकल्प सेटिंग्स",
    taxRateLabel: "डिफ़ॉल्ट टैक्स रेट (%)",
    allowNegStockSub: "स्टॉक में मात्रा शून्य या नकारात्मक होने पर भी उत्पादों की बिक्री की अनुमति दें",
    priceIncludesTaxLabel: "कर (टैक्स) की कीमतें शामिल हैं",
    priceIncludesTaxSub: "कर की गणना आंतरिक रूप से की जाएगी, प्रदर्शित मूल्य के ऊपर कोई अतिरिक्त शुल्क जोड़े बिना"
  },
  es: {
    nexusPos: "Barq Cashier",
    smartCashierDesc: "Barq Cashier - Caja Registradora Inteligente, Inventario y POS",
    login: "Acceso Administrativo",
    newStore: "Nueva Tienda",
    createStore: "Crear mi Tienda y Activar Caja",
    phoneNumber: "Número de Teléfono",
    enterPhone: "Ingrese el número móvil de 9 dígitos",
    activationCode: "Código de Activación (4 dígitos)",
    hideCode: "Ocultar Código",
    showCode: "Mostrar Código",
    lockoutSecs: "Caja restringida. Espere {secs}s para intentar el login de nuevo.",
    loginBtn: "Ingresar a mi Caja Registradora",
    storeNameLabel: "Nombre del Comercio / Café *",
    storeNamePlaceholder: "Ej: Cafetería El Grano de Oro",
    businessType: "Giro Comercial o Sector",
    smsGatewayTitle: "Central de SMS para Activaciones Masivas",
    smsNotificationTitle: "💬 Nuevo Mensaje de SMS",
    smsNotificationBody: "Tu código PIN de verificación para Nexus POS es: {code}",
    smsDismiss: "De acuerdo, entendido",
    smsSendBtn: "Enviar PIN de seguridad por SMS 📱",
    smsSentText: "¡Código OTP de seguridad enviado exitosamente por red móvil!",
    keepCodeWarning: "¡Conserve este código! Lo necesitará para entrar a su sesión de forma segura.",
    regenerateCode: "Generar Nuevo Código PIN",
    govStandardSub: "Nexus POS aplica aislamiento estricto por inquilino, asegurando que su información jamás se mezcle.",
    pos: "Punto de Venta",
    suspended: "Tickets en Espera / Suspendidos",
    inventory: "Inventario y Catálogo",
    reports: "Reportes Financieros",
    employees: "Personal y Registro Horario",
    suppliers: "Proveedores y Suministros",
    debts: "Registro de Deudas y Cobros",
    cashbox: "Movimientos de Caja",
    settings: "Configuración, Idioma e Impuestos",
    total: "Total General",
    subtotal: "Subtotal neto",
    tax: "Impuesto (IVA)",
    discount: "Descuento",
    extraCharges: "Cargos extra de envío",
    cashier: "Cajero de turno",
    customer: "Cliente",
    paymentMethod: "Método de Pago",
    cash: "Dinero en Efectivo",
    card: "Tarjeta de Crédito/Débito",
    bank: "Transferencia Bancaria",
    suspendBtn: "Suspender Ticket",
    receiptBtn: "Ver Vista Previa",
    checkoutBtn: "Cobrar y Finalizar",
    noProducts: "No hay productos disponibles en esta sección.",
    searchPlaceholder: "Busque un producto por nombre o barra...",
    viewGrid: "Vista de Cuadrícula",
    viewList: "Vista de Lista Lineal",
    logout: "Cerrar Caja Registradora",
    adminTitle: "Panel de Gestión General",
    addressLabel: "Dirección Impresa del Negocio",
    vatNumberLabel: "RFC o Identificación Fiscal",
    defaultTaxLabel: "Tasa de Impuesto Base (%)",
    currencyLabel: "Símbolo Monetario Impreso",
    allowNegStockLabel: "Permitir Ventas sin Stock",
    includesTaxLabel: "Los Precios Incluyen Impuestos",
    resetDbBtn: "Borrar toda la base de datos local",
    saveBtn: "Guardar Ajustes de Perfil",
    cancelBtn: "Abortar Ajustes",
    addQuantity: "Reabastecer Unidades",
    addBtn: "Añadir Nuevo Artículo",
    productName: "Descripción del Producto",
    barcode: "SKU o Código de Barras",
    price: "Precio Venta al Público",
    cost: "Costo de Adquisición",
    quantity: "Cantidad Métrica",
    category: "Grupo de Categoría",
    emojiIcon: "Formato Emoji Ilustrado",
    selectEmoji: "Seleccionar Icono",
    closeBtn: "Cerrar",
    customTaxOverride: "Tasa de Impuestos Alternativa (%):",
    lowStockLabel: "Umbral para alerta de inventario bajo",
    barcodeScannerEnabled: "Los lectores y básculas automáticas están activos",
    exportCsv: "Exportar base de datos a CSV",
    importSamples: "Importar catálogo modelo predefinido",
    addNewProduct: "Crear una nueva entrada de SKU",
    deleteBtn: "Purgar Elemento",
    editBtn: "Ficha de Edición",
    lowStockAlert: "¡Alerta de stock bajo!",
    outOfStock: "¡Agotado por Completo!",
    employeeName: "Nombre y Apellido",
    employeePin: "PIN de Caja Privado",
    employeeRole: "Función o Puesto",
    employeeSalary: "Sueldo Básico Mensual",
    shiftHours: "Jornadas Horarias",
    attendancePunch: "Módulo de Registro de Entrada (Biométrico)",
    checkIn: "Registrar Entrada",
    checkOut: "Registrar Salida",
    advanceAdvance: "Emitir Adelanto de Sueldo",
    addDebt: "Emitir Ticket de Deuda",
    debtorName: "Nombre Completo del Deudor",
    amount: "Suma de Dinero Adeudada",
    paid: "Recuperado a la fecha",
    debtType: "Categoría de Cuentas por Cobrar",
    dueDate: "Fecha de Vencimiento",
    status: "Rendimiento o Estado de Cobro",
    cashIn: "Ingreso Manual de Efectivo",
    cashOut: "Gasto Administrativo Directo",
    cashboxLedger: "Libro de arqueo diario",
    selectLanguage: "Idioma del Sistema Integrado",
    multiTenantNote: "Capacidad para millones: tus datos están aislados herméticamente y encriptados localmente, sin mezclar.",
    generalManager: "Director General Interino",
    salesVolume: "Volumen Total Bruto",
    totalSales: "Ingresos Totales Acumulados",
    totalProfit: "Ganancias Netas Simuladas",
    netRevenue: "Depósitos Netos de Caja",
    recentInvoices: "Últimas Boletas Emitidas",
    invoiceNumber: "Folio de Boleta",
    date: "Sello de Tiempo Registrado",
    thermalReceiptTitle: "Factura de Venta Simplificada y Recibo de Caja",
    zatcaQrCheck: "Aprobada por estándares de Gobierno electrónico",
    allCategories: "Catálogo Completo",
    noSuspendedInvoices: "No hay tickets pausados en búfer.",
    resumeCart: "Recuperar Ticket",
    draftPreview: "Documento Provisional Borrador Únicamente",
    hintArrows: "Consejo: Navegue con las flechas ⬆️ ⬇️; presione Enter ↵ para enviar directo al ticket!",
    settingsTitle: "Configuración del comercio, impuestos y sistema",
    settingsSub: "Personalice facturas simplificadas, tasas de impuestos, opciones de venta e idioma",
    taxIdentitySettings: "Identidad legal e impositiva",
    zatcaVatNum: "RFC o Identificación Fiscal",
    cashierNameLabel: "Nombre del cajero / administrador predeterminado",
    invoiceAndInvSettings: "Configuración de factura, inventario y opciones",
    taxRateLabel: "Tasa de impuesto base universal (%)",
    allowNegStockSub: "Permitir la venta de productos incluso si la cantidad es cero o negativa en el inventario",
    priceIncludesTaxLabel: "Los precios incluyen IVA",
    priceIncludesTaxSub: "El impuesto se calculará internamente sin añadir cargos adicionales sobre el precio mostrado"
  }
};

export const categoryTranslations: Record<string, Record<string, string>> = {
  "الكل": {
    ar: "الكل",
    en: "All Products",
    fr: "Tout le catalogue",
    de: "Gesamtes Sortiment",
    hi: "सभी उत्पाद",
    es: "Catálogo Completo"
  },
  "عام": {
    ar: "عام",
    en: "General",
    fr: "Général",
    de: "Allgemein",
    hi: "सामान्य",
    es: "General"
  },
  "قهوة": {
    ar: "قهوة",
    en: "Coffee",
    fr: "Café",
    de: "Kaffee",
    hi: "कॉफी",
    es: "Café"
  },
  "حلويات": {
    ar: "حلويات",
    en: "Sweets & Desserts",
    fr: "Desserts & Pâtisseries",
    de: "Süßigkeiten & Desserts",
    hi: "मिठाई",
    es: "Dulces y Postres"
  },
  "مشروبات": {
    ar: "مشروبات",
    en: "Beverages",
    fr: "Boissons",
    de: "Getränke",
    hi: "पेय पदार्थ",
    es: "Bebidas"
  },
  "وجبات خفيفة": {
    ar: "وجبات خفيفة",
    en: "Snacks",
    fr: "Snacks",
    de: "Snacks",
    hi: "स्नैक्स",
    es: "Snacks"
  },
  "وجبات": {
    ar: "وجبات",
    en: "Meals",
    fr: "Repas",
    de: "Mahlzeiten",
    hi: "भोजन",
    es: "Comidas"
  },
  "مشروبات ساخنة": {
    ar: "مشروبات ساخنة",
    en: "Hot Drinks",
    fr: "Boissons Chaudes",
    de: "Heiße Getränke",
    hi: "गर्म पेय",
    es: "Bebidas Calientes"
  },
  "مشروبات باردة": {
    ar: "مشروبات باردة",
    en: "Cold Drinks",
    fr: "Boissons Froides",
    de: "Kalte Getränke",
    hi: "ठंडे पेय",
    es: "Bebidas Frías"
  },
  "حبوب": {
    ar: "حبوب",
    en: "Cereals & Grains",
    fr: "Céréales",
    de: "Getreide",
    hi: "अनाज",
    es: "Cereales"
  },
  "زيوت": {
    ar: "زيوت",
    en: "Oils",
    fr: "Huiles",
    de: "Öle",
    hi: "तेल",
    es: "Aceites"
  },
  "مواد غذائية": {
    ar: "مواد غذائية",
    en: "Groceries",
    fr: "Épicerie",
    de: "Lebensmittel",
    hi: "खाद्य सामग्री",
    es: "Abarrotes"
  },
  "ألبان": {
    ar: "ألبان",
    en: "Dairy",
    fr: "Produits Laitiers",
    de: "Milchprodukte",
    hi: "डेयरी",
    es: "Lácteos"
  },
  "بروتينات": {
    ar: "بروتينات",
    en: "Proteins",
    fr: "Protéines",
    de: "Proteine",
    hi: "प्रोटीन",
    es: "Proteínas"
  },
  "مخبوزات": {
    ar: "مخبوزات",
    en: "Bakery",
    fr: "Boulangerie",
    de: "Bäckerei",
    hi: "बेकरी",
    es: "Panadería"
  },
  "خضار": {
    ar: "خضار",
    en: "Vegetables",
    fr: "Légumes",
    de: "Gemüse",
    hi: "सब्जियां",
    es: "Verduras"
  },
  "فواكه": {
    ar: "فواكه",
    en: "Fruits",
    fr: "Fruits",
    de: "Früchte",
    hi: "फल",
    es: "Frutas"
  },
  "منزلية": {
    ar: "منزلية",
    en: "Household",
    fr: "Ménage",
    de: "Haushalt",
    hi: "घरेलू",
    es: "Hogar"
  },
  "مسكنات": {
    ar: "مسكنات",
    en: "Painkillers",
    fr: "Analgésiques",
    de: "Schmerzmittel",
    hi: "दर्द निवारक",
    es: "Analgésicos"
  },
  "فيتامينات": {
    ar: "فيتامينات",
    en: "Vitamins",
    fr: "Vitamines",
    de: "Vitamine",
    hi: "विटामिन",
    es: "Vitaminas"
  },
  "عناية": {
    ar: "عناية",
    en: "Personal Care",
    fr: "Soins",
    de: "Pflege",
    hi: "व्यक्तिगत देखभाल",
    es: "Cuidado Personal"
  },
  "نظافة": {
    ar: "نظافة",
    en: "Cleaning",
    fr: "Nettoyage",
    de: "Reinigung",
    hi: "सफाई",
    es: "Limpieza"
  },
  "وقاية": {
    ar: "وقاية",
    en: "Protection",
    fr: "Protection",
    de: "Schutz",
    hi: "सुरक्षा",
    es: "Protección"
  },
  "أجهزة": {
    ar: "أجهزة",
    en: "Devices & Hardware",
    fr: "Appareils",
    de: "Geräte",
    hi: "उपकरण",
    es: "Dispositivos"
  },
  "إسعاف": {
    ar: "إسعاف",
    en: "First Aid",
    fr: "Premiers Secours",
    de: "Erste Hilfe",
    hi: "प्राथमिक चिकित्सा",
    es: "Primeros Auxilios"
  },
  "مكملات": {
    ar: "مكملات",
    en: "Supplements",
    fr: "Compléments",
    de: "Ergänzungsmittel",
    hi: "सप्लीमेंट्स",
    es: "Suplementos"
  },
  "أطفال": {
    ar: "أطفال",
    en: "Baby & Kids",
    fr: "Bébés",
    de: "Babys",
    hi: "बच्चे",
    es: "Bebés"
  },
  "شواحن": {
    ar: "شواحن",
    en: "Chargers",
    fr: "Chargeurs",
    de: "Ladegeräte",
    hi: "चार्जर्स",
    es: "Cargadores"
  },
  "سماعات": {
    ar: "سماعات",
    en: "Headphones",
    fr: "Écouteurs",
    de: "Kopfhörer",
    hi: "हेдфон",
    es: "Auriculares"
  },
  "كابلات": {
    ar: "كابلات",
    en: "Cables",
    fr: "Câbles",
    de: "Kabel",
    hi: "केबल्स",
    es: "Cables"
  },
  "اكسسوارات": {
    ar: "اكسسوارات",
    en: "Accessories",
    fr: "Accessoires",
    de: "Zubehör",
    hi: "एक्सेसरीज",
    es: "Accesorios"
  },
  "حماية": {
    ar: "حماية",
    en: "Protection",
    fr: "Protection",
    de: "Schutz",
    hi: "सुरक्षा",
    es: "Protección"
  },
  "تخزين": {
    ar: "تخزين",
    en: "Storage",
    fr: "Stockage",
    de: "Speicher",
    hi: "स्टोरेज",
    es: "Almacenamiento"
  },
  "محيطيات": {
    ar: "محيطيات",
    en: "Peripherals",
    fr: "Périphériques",
    de: "Peripheriegeräte",
    hi: "पेरिफेरल्स",
    es: "Periféricos"
  },
  "كاميرات": {
    ar: "كاميرات",
    en: "Cameras",
    fr: "Caméras",
    de: "Kameras",
    hi: "कैमरा",
    es: "Cámaras"
  },
  "شبكات": {
    ar: "شبكات",
    en: "Networks",
    fr: "Réseaux",
    de: "Netzwerke",
    hi: "नेटवर्क",
    es: "Redes"
  },
  "رجالي": {
    ar: "رجالي",
    en: "Men",
    fr: "Hommes",
    de: "Herren",
    hi: "पुरुष",
    es: "Hombres"
  },
  "بناطيل": {
    ar: "بناطيل",
    en: "Pants",
    fr: "Pantalons",
    de: "Hosen",
    hi: "पैंट",
    es: "Pantalones"
  },
  "نسائي": {
    ar: "نسائي",
    en: "Women",
    fr: "Femmes",
    de: "Damen",
    hi: "महिलाएं",
    es: "Mujeres"
  },
  "أحذية": {
    ar: "أحذية",
    en: "Shoes",
    fr: "Chaussures",
    de: "Schuhe",
    hi: "जूते",
    es: "Zapatos"
  },
  "حقائب": {
    ar: "حقائب",
    en: "Bags",
    fr: "Sacs",
    de: "Taschen",
    hi: "बैग",
    es: "Bolsos"
  },
  "عبايات": {
    ar: "عبايات",
    en: "Abayas",
    fr: "Abayas",
    de: "Abayas",
    hi: "अबाया",
    es: "Abayas"
  },
  "كاجوال": {
    ar: "كاجوال",
    en: "Casual",
    fr: "Décontracté",
    de: "Freizeit",
    hi: "कैजुअल",
    es: "Informal"
  },
  "إكسسوار": {
    ar: "إكسسوار",
    en: "Accessories",
    fr: "Accessoires",
    de: "Zubehör",
    hi: "एक्सेसरीज",
    es: "Accesorios"
  },
  "ساعات": {
    ar: "ساعات",
    en: "Watches",
    fr: "Montres",
    de: "Uhren",
    hi: "घड़ियाँ",
    es: "Relojes"
  },
  "عطور": {
    ar: "عطور",
    en: "Perfumes",
    fr: "Parfums",
    de: "Parfüms",
    hi: "इत्र",
    es: "Perfumes"
  },
  "بخور": {
    ar: "بخور",
    en: "Incense",
    fr: "Encens",
    de: "Weihrauch",
    hi: "धूप",
    es: "Incienso"
  },
  "دهون": {
    ar: "دهون",
    en: "Oils & Oud",
    fr: "Huiles & Oud",
    de: "Öle & Oud",
    hi: "तेल और औद",
    es: "Aceites y Oud"
  },
  "شعر": {
    ar: "شعر",
    en: "Hair",
    fr: "Cheveux",
    de: "Haare",
    hi: "बाल",
    es: "Cabello"
  },
  "طبيعي": {
    ar: "طبيعي",
    en: "Natural",
    fr: "Naturel",
    de: "Natürlich",
    hi: "प्राकृतिक",
    es: "Natural"
  },
  "حمام": {
    ar: "حمام",
    en: "Bath",
    fr: "Bain",
    de: "Bad",
    hi: "स्नान",
    es: "Baño"
  },
  "هدايا": {
    ar: "هدايا",
    en: "Gifts",
    fr: "Cadeaux",
    de: "Geschenke",
    hi: "उपहार",
    es: "Regalos"
  },
  "خدمات": {
    ar: "خدمات",
    en: "Services",
    fr: "Services",
    de: "Dienstleistungen",
    hi: "सेवाएं",
    es: "Servicios"
  }
};

export const getTranslatedCategory = (cat: string, lang: string): string => {
  const normCat = String(cat || "").trim();
  if (categoryTranslations[normCat] && categoryTranslations[normCat][lang]) {
    return categoryTranslations[normCat][lang];
  }
  // Try case-insensitive translation mapping
  for (const key of Object.keys(categoryTranslations)) {
    if (key.trim().toLowerCase() === normCat.toLowerCase()) {
      if (categoryTranslations[key][lang]) return categoryTranslations[key][lang];
    }
    // Also reverse lookup match
    const langVals = categoryTranslations[key];
    for (const l of Object.keys(langVals)) {
      if (langVals[l].trim().toLowerCase() === normCat.toLowerCase()) {
        if (langVals[lang]) return langVals[lang];
      }
    }
  }
  return cat;
};

export const getTranslatedCurrency = (currency: string, lang: string): string => {
  const cur = String(currency || "").trim();
  if (cur === "ر.س" || cur === "SAR") {
    if (lang === "ar") return "ر.س";
    return "SAR";
  }
  return currency;
};

