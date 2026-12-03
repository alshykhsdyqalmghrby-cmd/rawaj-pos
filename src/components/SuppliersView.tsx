/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Truck, PlusCircle, X, Edit2, Trash2, Factory, FileSpreadsheet, Download, Upload, Check, ArrowLeft, ArrowRight } from "lucide-react";
import { Product, Supplier, PurchaseOrder, normalizeBarcode } from "../types";
import { LanguageCode, getTranslatedCurrency } from "../translations";

interface SuppliersViewProps {
  suppliers: Supplier[];
  purchases: PurchaseOrder[];
  currency: string;
  products?: Product[];
  onSaveSupplier: (id: number | null, data: Partial<Supplier>) => void;
  onDeleteSupplier: (id: number) => void;
  onSavePurchaseOrder: (data: Omit<PurchaseOrder, "id" | "status" | "balance">) => void;
  onBulkImportProducts?: (importedProducts: Omit<Product, "id">[]) => void;
  onNavigate?: (page: string) => void;
  currentLang?: LanguageCode;
}

const LOCAL_TRANSLATIONS: Record<LanguageCode, {
  title: string;
  subTitle: string;
  paySupplier: string;
  newPurchaseInvoice: string;
  registerNewSupplier: string;
  goods: string;
  balanceDue: string;
  editDetails: string;
  emptySuppliers: string;
  purchaseInvoicesTitle: string;
  installmentsAndTotals: string;
  supplierName: string;
  invoiceId: string;
  totalAmount: string;
  amountPaid: string;
  remainingBalance: string;
  supplyDate: string;
  paymentStatus: string;
  completedPaid: string;
  pendingBalance: string;
  noPurchases: string;
  editProfile: string;
  registerNewProfile: string;
  supplierModalSub: string;
  supplierNameLabel: string;
  officialSupplier: string;
  companyNameLabel: string;
  foodEstablishment: string;
  phoneLabel: string;
  taxIdLabel: string;
  taxIdPlaceholder: string;
  suppliedProductsLabel: string;
  suppliedProductsPlaceholder: string;
  saveSupplierBtn: string;
  cancelBtn: string;
  recordInventoryPurchaseTitle: string;
  recordInventoryPurchaseSub: string;
  selectAssociatedSupplier: string;
  chooseFromSuppliers: string;
  originalInvoiceId: string;
  invoiceIdPlaceholder: string;
  invoiceDate: string;
  totalInvoiceValue: string;
  amountPaidNow: string;
  purchaseDetailsLabel: string;
  purchaseDetailsPlaceholder: string;
  saveAndRestockBtn: string;
  errSupplierNameRequired: string;
  errIncompleteSupplierFirst: string;
  errValidInvoiceAmount: string;
  unknownSupplier: string;
  importExcelBtn?: string;
  importExcelTitle?: string;
  importExcelSub?: string;
  orUploadCsv?: string;
  pasteExcelData?: string;
  downloadTemplate?: string;
  previewImportedItems?: string;
  totalCalculated?: string;
  successImported?: string;
  invalidFormat?: string;
  manualEntry?: string;
  excelImport?: string;
}> = {
  ar: {
    title: "إدارة الموردين والمشتريات الخارجية",
    subTitle: "تتبع سجل الموردين، طلبات التوريد، والذمم الصادرة المستحقة",
    paySupplier: "💳 سداد دفعة للمورد",
    newPurchaseInvoice: "فاتورة شراء جديدة",
    registerNewSupplier: "تسجيل مورد جديد",
    goods: "📋 بضاعة",
    balanceDue: "المتبقي للمورد",
    editDetails: "تعديل",
    emptySuppliers: "سجل الموردين خالٍ. يرجى البدء بإضافة موردك الأول.",
    purchaseInvoicesTitle: "📦 فواتير الشراء ومدفوعات المواد الخام",
    installmentsAndTotals: "تتبع الأقساط والمجاميع",
    supplierName: "اسم المورد",
    invoiceId: "رقم الفاتورة",
    totalAmount: "المبلغ الكلي",
    amountPaid: "المقدار المدفوع",
    remainingBalance: "الرصيد المتبقي",
    supplyDate: "تاريخ التوريد",
    paymentStatus: "حالة السداد",
    completedPaid: "مكتمل / مدفوع بالكامل",
    pendingBalance: "أقساط متأخرة",
    noPurchases: "لا توجد حركات شراء مدخلة حالياً.",
    editProfile: "تعديل ملف المورد",
    registerNewProfile: "تسجيل ملف مورد جديد",
    supplierModalSub: "أدخل بيانات الشركة، جهات التواصل، والمنتجات الموردة للمستودع",
    supplierNameLabel: "اسم جهة التوريد / المندوب *",
    officialSupplier: "المورد الرسمي",
    companyNameLabel: "اسم الشركة / المصنع",
    foodEstablishment: "مؤسسة المواد الغذائية",
    phoneLabel: "رقم الاتصال هاتف",
    taxIdLabel: "الرقم الضريبي للمورد",
    taxIdPlaceholder: "الرقم الضريبي",
    suppliedProductsLabel: "أصناف المواد الموردة",
    suppliedProductsPlaceholder: "مثال: أكواب قهوة ورقية، بن حمصة كولومبي",
    saveSupplierBtn: "💾 حفظ تفاصيل المورد",
    cancelBtn: "إلغاء",
    recordInventoryPurchaseTitle: "تسجيل فاتورة شراء مخزون / مستودعات",
    recordInventoryPurchaseSub: "تسجيل المدفوعات الواردة من الموردين لزيادة رصيد المستودع والذمم",
    selectAssociatedSupplier: "اختر المورد المرتبط *",
    chooseFromSuppliers: "-- اختر من الموردين --",
    originalInvoiceId: "رقم الفاتورة الأصلي (ID)",
    invoiceIdPlaceholder: "مثال: INV-038",
    invoiceDate: "تاريخ الفاتورة",
    totalInvoiceValue: "إجمالي قيمة الفاتورة",
    amountPaidNow: "المقدار المدفوع حالياً",
    purchaseDetailsLabel: "بيان وتفصيل المشتريات",
    purchaseDetailsPlaceholder: "مثال: مواد تنظيف كرتون، 5 رطل بن هند القوام الفاخر",
    saveAndRestockBtn: "💾 حفظ وضخ كميات المواد للمستودع",
    errSupplierNameRequired: "يرجى كتابة اسم المورد!",
    errIncompleteSupplierFirst: "الطلب غير مكتمل: الرجاء اختيار المورد أولاً.",
    errValidInvoiceAmount: "الرجاء إدخال مبلغ الفاتورة الإجمالي بشكل صحيح.",
    unknownSupplier: "مورد مجهول",
    importExcelBtn: "📥 استيراد من إكسل / CSV",
    importExcelTitle: "استيراد فاتورة المشتريات من ملف إكسل / CSV",
    importExcelSub: "ارفع ملف CSV أو انسخ الخلايا مباشرة من ملف الإكسل والصقها أدناه لتبسيط إدخال الفاتورة وتحديث كميات وأسعار الأصناف دفعة واحدة.",
    orUploadCsv: "أو ارفع ملف CSV:",
    pasteExcelData: "الصق خلايا الإكسل هنا (الأعمدة: الاسم، الباركود، سعر الشراء، سعر البيع، الكمية، تاريخ الانتهاء):",
    downloadTemplate: "📥 تحميل نموذج Excel مبسط",
    previewImportedItems: "معاينة الأصناف الجاهزة للاستيراد ({count} صنف):",
    totalCalculated: "الإجمالي المحسوب تلقائياً:",
    successImported: "✅ تم استيراد وتحديث {count} صنف بنجاح وضخهم للمخزن!",
    invalidFormat: "⚠️ صيغة البيانات غير صالحة أو لم يتم العثور على أعمدة متوافقة.",
    manualEntry: "إدخال يدوي ✍️",
    excelImport: "استيراد إكسل 📊",
  },
  en: {
    title: "Supplier & Sourcing Management",
    subTitle: "Track suppliers record, purchase orders, and outstanding liabilities",
    paySupplier: "💳 Pay Supplier",
    newPurchaseInvoice: "New Purchase Invoice",
    registerNewSupplier: "Register New Supplier",
    goods: "📋 Goods",
    balanceDue: "Due Balance",
    editDetails: "Edit Details",
    emptySuppliers: "Supplier registry is empty. Please begin by adding your first supplier.",
    purchaseInvoicesTitle: "📦 Purchase Invoices & Materials Cost",
    installmentsAndTotals: "Track installments and totals",
    supplierName: "Supplier Name",
    invoiceId: "Invoice ID",
    totalAmount: "Total Amount",
    amountPaid: "Amount Paid",
    remainingBalance: "Remaining Balance",
    supplyDate: "Supply Date",
    paymentStatus: "Payment Status",
    completedPaid: "Completed / Paid in Full",
    pendingBalance: "Pending Balance",
    noPurchases: "No purchase operations recorded at this moment.",
    editProfile: "Edit Supplier Profile",
    registerNewProfile: "Register New Supplier Profile",
    supplierModalSub: "Enter company data, contacts, and products supplied to the inventory",
    supplierNameLabel: "Supplier Name / Rep's Name *",
    officialSupplier: "Official Supplier",
    companyNameLabel: "Company / Factory Name",
    foodEstablishment: "Food Materials Establishment",
    phoneLabel: "Contact Phone Number",
    taxIdLabel: "Supplier Tax Register ID",
    taxIdPlaceholder: "Tax ID Number",
    suppliedProductsLabel: "Supplied Product Categories",
    suppliedProductsPlaceholder: "e.g., Paper coffee cups, Colombian premium beans",
    saveSupplierBtn: "💾 Save Supplier Details",
    cancelBtn: "Cancel",
    recordInventoryPurchaseTitle: "Record Inventory Purchase Invoice",
    recordInventoryPurchaseSub: "Record supply movements to update stock balance and outstanding payables",
    selectAssociatedSupplier: "Linked Supplier *",
    chooseFromSuppliers: "-- Choose from suppliers --",
    originalInvoiceId: "Original Bill ID / Ref",
    invoiceIdPlaceholder: "e.g., INV-038",
    invoiceDate: "Invoice date",
    totalInvoiceValue: "Total Bill Amount",
    amountPaidNow: "Initial Deposit Paid",
    purchaseDetailsLabel: "Details & descriptions of items",
    purchaseDetailsPlaceholder: "e.g., Cleaning boxes, Colombian gourmet coffee bag",
    saveAndRestockBtn: "💾 Restock & Append Quantities",
    errSupplierNameRequired: "Please fill out the supplier name!",
    errIncompleteSupplierFirst: "Incomplete request: Please select the associated supplier first.",
    errValidInvoiceAmount: "Please enter a valid total invoice amount.",
    unknownSupplier: "Unknown Supplier",
    importExcelBtn: "📥 Import from Excel / CSV",
    importExcelTitle: "Import Purchase Invoice from Excel / CSV",
    importExcelSub: "Upload a CSV file or copy cells directly from Excel and paste them below to simplify invoice entry and update items' stock and prices in bulk.",
    orUploadCsv: "Or upload CSV file:",
    pasteExcelData: "Paste Excel cells here (Columns: Name, Barcode, Purchase Cost, Selling Price, Qty, Expiry Date):",
    downloadTemplate: "📥 Download Sample Excel Template",
    previewImportedItems: "Preview items ready for import ({count} items):",
    totalCalculated: "Automatically calculated total:",
    successImported: "✅ Successfully imported and updated {count} items in the inventory!",
    invalidFormat: "⚠️ Invalid data format or no compatible columns found.",
    manualEntry: "Manual Entry ✍️",
    excelImport: "Excel Import 📊",
  },
  fr: {
    title: "Gestion des Fournisseurs et Achats",
    subTitle: "Suivi du registre des fournisseurs, des bons de commande et des passifs",
    paySupplier: "💳 Payer le Fournisseur",
    newPurchaseInvoice: "Nouvelle facture d'achat",
    registerNewSupplier: "Enregistrer Nouveau Fournisseur",
    goods: "📋 Matériel",
    balanceDue: "Solde Dû",
    editDetails: "Modifier",
    emptySuppliers: "Le registre des fournisseurs est vide. Veuillez ajouter votre premier fournisseur.",
    purchaseInvoicesTitle: "📦 Factures d'Achat & Paiements Matières",
    installmentsAndTotals: "Suivi comptable des règlements et créances",
    supplierName: "Nom Fournisseur",
    invoiceId: "N° Facture",
    totalAmount: "Montant Total",
    amountPaid: "Montant Payé",
    remainingBalance: "Solde Restant",
    supplyDate: "Date de Réception",
    paymentStatus: "Statut Paiement",
    completedPaid: "Intégralement Payé",
    pendingBalance: "Paiement Partiel",
    noPurchases: "Aucun bon d'achat saisi.",
    editProfile: "Fiche Fournisseur",
    registerNewProfile: "Nouveau Fournisseur",
    supplierModalSub: "Données administratives, contacts et catégories livrées",
    supplierNameLabel: "Nom Fournisseur / Représentant *",
    officialSupplier: "Fournisseur Officiel",
    companyNameLabel: "Nom de l'entreprise / Usine",
    foodEstablishment: "Établissement produits alimentaires",
    phoneLabel: "Numéro de téléphone",
    taxIdLabel: "Numéro de TVA",
    taxIdPlaceholder: "Identifiant TVA",
    suppliedProductsLabel: "Marchandises livrées",
    suppliedProductsPlaceholder: "Ex: Tasses jetables, café arabica rôti",
    saveSupplierBtn: "💾 Valider Fiche",
    cancelBtn: "Abandonner",
    recordInventoryPurchaseTitle: "Saisir facture d'achat stock",
    recordInventoryPurchaseSub: "Approvisionner les rayons et mettre à jour le compte fournisseurs",
    selectAssociatedSupplier: "Fournisseur Relié *",
    chooseFromSuppliers: "-- Choisir un fournisseur --",
    originalInvoiceId: "ID de facture originale",
    invoiceIdPlaceholder: "Ex: INV-038",
    invoiceDate: "Date de livraison",
    totalInvoiceValue: "Montant Facturé TTC",
    amountPaidNow: "Acompte Émis",
    purchaseDetailsLabel: "Description des achats",
    purchaseDetailsPlaceholder: "Ex: gobelets en carton, grains d'espresso gastronomique",
    saveAndRestockBtn: "💾 Enregistrer & Injecter au Stock",
    errSupplierNameRequired: "Veuillez spécifier le nom du fournisseur!",
    errIncompleteSupplierFirst: "Fiche incomplète: sélectionnez un fournisseur d'abord.",
    errValidInvoiceAmount: "Veuillez saisir un montant total éligible.",
    unknownSupplier: "Fournisseur Inconnu",
  },
  de: {
    title: "Lieferanten- und Einkaufsverwaltung",
    subTitle: "Lieferantenverzeichnis, Bestellungen und ausstehende Verbindlichkeiten verfolgen",
    paySupplier: "💳 Lieferanten bezahlen",
    newPurchaseInvoice: "Neue Einkaufsrechnung",
    registerNewSupplier: "Neuen Lieferanten registrieren",
    goods: "📋 Waren",
    balanceDue: "Restguthaben",
    editDetails: "Bearbeiten",
    emptySuppliers: "Das Lieferantenverzeichnis ist leer. Bitte fügen Sie Ihren ersten Lieferanten hinzu.",
    purchaseInvoicesTitle: "📦 Einkaufsrechnungen & Rohstoffzahlungen",
    installmentsAndTotals: "Raten und Gesamtsummen verfolgen",
    supplierName: "Lieferantenname",
    invoiceId: "Rechnungsnummer",
    totalAmount: "Gesamtbetrag",
    amountPaid: "Gezahlter Betrag",
    remainingBalance: "Restbetrag",
    supplyDate: "Lieferdatum",
    paymentStatus: "Zahlungsstatus",
    completedPaid: "Vollständig bezahlt",
    pendingBalance: "Ausstehende Raten",
    noPurchases: "Derzeit sind keine Kaufvorgänge erfasst.",
    editProfile: "Lieferantenprofil bearbeiten",
    registerNewProfile: "Neues Lieferantenprofil registrieren",
    supplierModalSub: "Geben Sie die Firmendaten, Kontakte und die gelieferten Produkte ein",
    supplierNameLabel: "Name des Lieferanten / Vertreters *",
    officialSupplier: "Offizieller Lieferant",
    companyNameLabel: "Firmen- / Fabrikname",
    foodEstablishment: "Lebensmittelbetrieb",
    phoneLabel: "Kontakttelefonnummer",
    taxIdLabel: "Steuernummer des Lieferanten",
    taxIdPlaceholder: "Umsatzsteuer-ID",
    suppliedProductsLabel: "Lieferumfang (Warengruppen)",
    suppliedProductsPlaceholder: "z.B. Papierkaffeebecher, kolumbianische Kaffeebohnen",
    saveSupplierBtn: "💾 Lieferantendetails speichern",
    cancelBtn: "Abbrechen",
    recordInventoryPurchaseTitle: "Einkaufsrechnung für Lagerbestand erfassen",
    recordInventoryPurchaseSub: "Buchen Sie Rechnungsbelege, um Bestände anzupassen",
    selectAssociatedSupplier: "Zugehöriger Lieferant *",
    chooseFromSuppliers: "-- Lieferanten auswählen --",
    originalInvoiceId: "Originale Belegnummer (ID)",
    invoiceIdPlaceholder: "z.B. INV-038",
    invoiceDate: "Eingangsdatum",
    totalInvoiceValue: "Bruttogesamtsumme",
    amountPaidNow: "Anzahlung",
    purchaseDetailsLabel: "Präzisierung des Einkaufs",
    purchaseDetailsPlaceholder: "z.B. Reinigungsmaterial, Kaffeeschubladen",
    saveAndRestockBtn: "💾 Speichern & Bestand erhöhen",
    errSupplierNameRequired: "Geben Sie bitte den Namen des Lieferanten ein!",
    errIncompleteSupplierFirst: "Auswahl unvollständig: Wählen Sie zuerst den Lieferanten aus.",
    errValidInvoiceAmount: "Bitte geben Sie einen gültigen Gesamtrechnungsbetrag ein.",
    unknownSupplier: "Unbekannter Lieferant",
  },
  hi: {
    title: "आपूर्तिकर्ता और खरीद आदेश प्रबंधन",
    subTitle: "आपूर्तिकर्ताओं के रिकॉर्ड, खरीद आदेश और बकाया देनदारियों को ट्रैक करें",
    paySupplier: "💳 आपूर्तिकर्ता को भुगतान करें",
    newPurchaseInvoice: "नया खरीद चालान",
    registerNewSupplier: "नया आपूर्तिकर्ता जोड़ें",
    goods: "📋 वस्तुएं",
    balanceDue: "बकाया शेष",
    editDetails: "संपादित करें",
    emptySuppliers: "आपूर्तिकर्ता सूची खाली है। कृपया अपना पहला आपूर्तिकर्ता जोड़कर शुरुआत करें।",
    purchaseInvoicesTitle: "📦 खरीद चालान और कच्चे माल के भुगतान",
    installmentsAndTotals: "किस्त और कुल राशि को ट्रैक करें",
    supplierName: "आपूर्तिकर्ता नाम",
    invoiceId: "चालान नंबर",
    totalAmount: "कुल राशि",
    amountPaid: "भुगतान राशि",
    remainingBalance: "शेष राशि",
    supplyDate: "आपूर्ति तिथि",
    paymentStatus: "भुगतान स्थिति",
    completedPaid: "पूर्ण / पूरा भुगतान",
    pendingBalance: "अपूर्ण भुगतान",
    noPurchases: "वर्तमान में कोई खरीद गतिविधि दर्ज नहीं है।",
    editProfile: "आपूर्तिकर्ता प्रोफ़ाइल संपादित करें",
    registerNewProfile: "नया आपूर्तिकर्ता प्रोफ़ाइल पंजीकृत करें",
    supplierModalSub: "कंपनी का डेटा, संपर्क और इन्वेंट्री में आपूर्ति किए गए उत्पाद दर्ज करें",
    supplierNameLabel: "आपूर्तिकर्ता / प्रतिनिधि का नाम *",
    officialSupplier: "आधिकारिक आपूर्तिकर्ता",
    companyNameLabel: "कंपनी / फ़ैक्टरी का नाम",
    foodEstablishment: "खाद्य सामग्री प्रतिष्ठान",
    phoneLabel: "संपर्क फ़ोन नंबर",
    taxIdLabel: "आपूर्तिकर्ता टैक्स पंजीकरण नंबर",
    taxIdPlaceholder: "जीएसटी नंबर",
    suppliedProductsLabel: "आपूर्ति की जाने वाली वस्तुएं",
    suppliedProductsPlaceholder: "उदा: पेपर कॉफी कप, कॉफी बीन्स",
    saveSupplierBtn: "💾 विवरण सहेजें",
    cancelBtn: "रद्द करें",
    recordInventoryPurchaseTitle: "इन्वेंट्री खरीद इनवॉइस दर्ज करें",
    recordInventoryPurchaseSub: "स्टॉक बैलेंस और उधारी को अपडेट करने के लिए आपूर्ति गतिविधियों को रिकॉर्ड करें",
    selectAssociatedSupplier: "संबद्ध आपूर्तिकर्ता चुनें *",
    chooseFromSuppliers: "-- आपूर्तिकर्ताओं की सूची से चुनें --",
    originalInvoiceId: "मूल इनवॉइस नंबर (ID)",
    invoiceIdPlaceholder: "उदा: INV-038",
    invoiceDate: "इनवॉइस दिनांक",
    totalInvoiceValue: "कुल बिल राशि",
    amountPaidNow: "दी गई अग्रिम राशि",
    purchaseDetailsLabel: "वस्तुओं का विवरण",
    purchaseDetailsPlaceholder: "उदा: सफाई के डिब्बे, कॉफी का बैग",
    saveAndRestockBtn: "💾 सहेजें और स्टॉक जोड़ें",
    errSupplierNameRequired: "कृपया आपूर्तिकर्ता का नाम दर्ज करें!",
    errIncompleteSupplierFirst: "अपूर्ण अनुरोध: कृपया पहले आपूर्तिकर्ता का चयन करें।",
    errValidInvoiceAmount: "कृपया एक सही कुल बिल राशि दर्ज करें।",
    unknownSupplier: "अज्ञात आपूर्तिकर्ता",
  },
  es: {
    title: "Gestión de Proveedores y Compras",
    subTitle: "Seguimiento del registro de proveedores, órdenes de compra y saldos pendientes",
    paySupplier: "💳 Pagar al Proveedor",
    newPurchaseInvoice: "Nueva Factura de Compra",
    registerNewSupplier: "Registrar Nuevo Proveedor",
    goods: "📋 Mercancías",
    balanceDue: "Saldo Debido",
    editDetails: "Editar",
    emptySuppliers: "El registro de proveedores está vacío. Comience agregando su primer proveedor.",
    purchaseInvoicesTitle: "📦 Facturas de Compra y Materias Primas",
    installmentsAndTotals: "Seguimiento de cuotas y totales",
    supplierName: "Socio Proveedor",
    invoiceId: "N° de Factura",
    totalAmount: "Monto Total",
    amountPaid: "Monto Pagado",
    remainingBalance: "Saldo Restante",
    supplyDate: "Fecha de Suministro",
    paymentStatus: "Estado de Pago",
    completedPaid: "Completado / Pagado por Completo",
    pendingBalance: "Saldo Pendiente",
    noPurchases: "No hay operaciones de compra registradas en este momento.",
    editProfile: "Editar Perfil del Proveedor",
    registerNewProfile: "Registrar Nuevo Perfil de Proveedor",
    supplierModalSub: "Ingrese datos de la empresa, contactos y productos suministrados al inventario",
    supplierNameLabel: "Proveedor / Representante *",
    officialSupplier: "Proveedor Oficial",
    companyNameLabel: "Nombre de la Empresa / Fábrica",
    foodEstablishment: "Distribuidora de Alimentos",
    phoneLabel: "Número de Teléfono",
    taxIdLabel: "RFC / ID Fiscal del Proveedor",
    taxIdPlaceholder: "RFC / ID Fiscal",
    suppliedProductsLabel: "Categorías de Productos Suministrados",
    suppliedProductsPlaceholder: "Ej: Vasos de papel, granos de café colombiano",
    saveSupplierBtn: "💾 Guardar Detalles del Proveedor",
    cancelBtn: "Cancelar",
    recordInventoryPurchaseTitle: "Registrar Factura de Compra de Inventario",
    recordInventoryPurchaseSub: "Registrar movimientos entrantes para reabastecer inventario y saldos",
    selectAssociatedSupplier: "Proveedor Asociado *",
    chooseFromSuppliers: "-- Elegir de la lista de proveedores --",
    originalInvoiceId: "ID de Factura Original",
    invoiceIdPlaceholder: "Ej: INV-038",
    invoiceDate: "Fecha de Factura",
    totalInvoiceValue: "Monto Total de Factura",
    amountPaidNow: "Monto Inicial Cancelado",
    purchaseDetailsLabel: "Desglose y Detalle de Compra",
    purchaseDetailsPlaceholder: "Ej: cajas desechables, café espresso premium gourmet",
    saveAndRestockBtn: "💾 Guardar y Reabastecer Inventario",
    errSupplierNameRequired: "¡Por favor, ingrese el nombre del proveedor!",
    errIncompleteSupplierFirst: "Solicitud incompleta: Seleccione primero al proveedor asociado.",
    errValidInvoiceAmount: "Por favor, ingrese un monto total de factura válido.",
    unknownSupplier: "Proveedor Desconocido",
  }
};

const parseExcelOrCsv = (text: string): Omit<Product, "id">[] => {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(line => line.length > 0);
  if (lines.length === 0) return [];

  // Let's check if the first line is a header
  const firstLineCols = lines[0].split(/[,\t;]/).map(c => c.trim().toLowerCase());
  
  let nameIdx = -1;
  let barcodeIdx = -1;
  let costIdx = -1;
  let priceIdx = -1;
  let qtyIdx = -1;
  let expiryIdx = -1;
  let prodIdx = -1;
  let catIdx = -1;

  // Check header keywords
  const matchesHeader = (col: string, keywords: string[]) => {
    return keywords.some(k => col.includes(k));
  };

  firstLineCols.forEach((col, idx) => {
    if (matchesHeader(col, ["الاسم", "اسم", "صنف", "الصنف", "name", "item"])) {
      if (nameIdx === -1) nameIdx = idx;
    } else if (matchesHeader(col, ["باركود", "الرمز", "barcode", "code", "كود"])) {
      if (barcodeIdx === -1) barcodeIdx = idx;
    } else if (matchesHeader(col, ["شراء", "تكلفة", "cost", "purchase", "buy"])) {
      if (costIdx === -1) costIdx = idx;
    } else if (matchesHeader(col, ["بيع", "سعر", "price", "sell"])) {
      if (priceIdx === -1) priceIdx = idx;
    } else if (matchesHeader(col, ["كمية", "عدد", "qty", "quantity", "count"])) {
      if (qtyIdx === -1) qtyIdx = idx;
    } else if (matchesHeader(col, ["انتهاء", "صلاحية", "تاريخ", "expiry", "expire"])) {
      if (expiryIdx === -1) expiryIdx = idx;
    } else if (matchesHeader(col, ["إنتاج", "انتاج", "production"])) {
      if (prodIdx === -1) prodIdx = idx;
    } else if (matchesHeader(col, ["قسم", "تصنيف", "فئة", "category", "dept"])) {
      if (catIdx === -1) catIdx = idx;
    }
  });

  const hasHeader = nameIdx !== -1 || qtyIdx !== -1 || costIdx !== -1 || priceIdx !== -1;
  const startIdx = hasHeader ? 1 : 0;

  // Fallback map if no headers found
  if (!hasHeader) {
    nameIdx = 0;
    barcodeIdx = 1;
    costIdx = 2;
    priceIdx = 3;
    qtyIdx = 4;
    expiryIdx = 5;
    catIdx = 6;
  }

  const items: Omit<Product, "id">[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    let delimiter = ",";
    if (lines[i].includes("\t")) {
      delimiter = "\t";
    } else if (lines[i].includes(";")) {
      delimiter = ";";
    }
    
    const cols = lines[i].split(delimiter).map(c => {
      let str = c.trim();
      if (str.startsWith('"') && str.endsWith('"')) {
        str = str.slice(1, -1).trim();
      }
      return str;
    });

    if (cols.length === 0 || !cols[nameIdx]) continue;

    const name = cols[nameIdx] || "";
    if (!name) continue;

    const barcode = barcodeIdx !== -1 && cols[barcodeIdx] ? cols[barcodeIdx] : "";
    const costStr = costIdx !== -1 && cols[costIdx] ? cols[costIdx].replace(/[^\d.]/g, '') : "0";
    const priceStr = priceIdx !== -1 && cols[priceIdx] ? cols[priceIdx].replace(/[^\d.]/g, '') : "0";
    const qtyStr = qtyIdx !== -1 && cols[qtyIdx] ? cols[qtyIdx].replace(/[^\d.]/g, '') : "0";
    
    const cost = parseFloat(costStr) || 0;
    const price = parseFloat(priceStr) || 0;
    const qty = parseFloat(qtyStr) || 0;
    const expiryDate = expiryIdx !== -1 && cols[expiryIdx] ? cols[expiryIdx] : "";
    const productionDate = prodIdx !== -1 && cols[prodIdx] ? cols[prodIdx] : "";
    const category = catIdx !== -1 && cols[catIdx] ? cols[catIdx] : "عام";

    items.push({
      name,
      barcode: normalizeBarcode(barcode) || `BAR-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 1000)}`,
      category: category || "مشتريات",
      emoji: "📦",
      price: price > 0 ? price : parseFloat((cost * 1.3).toFixed(2)),
      cost,
      qty,
      minQty: 5,
      productionDate,
      expiryDate,
    });
  }

  return items;
};

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  suppliers,
  purchases,
  currency,
  products = [],
  onSaveSupplier,
  onDeleteSupplier,
  onSavePurchaseOrder,
  onBulkImportProducts,
  onNavigate,
  currentLang = "ar"
}) => {
  const t = LOCAL_TRANSLATIONS[currentLang] || LOCAL_TRANSLATIONS.ar;
  const translatedCurrency = getTranslatedCurrency(currency, currentLang);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPurchaseOpen, setIsPurchaseOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Excel import states
  const [invoiceMode, setInvoiceMode] = useState<"manual" | "excel" | "items">("manual");
  const [lines, setLines] = useState<{ productId: number; qty: number; cost: number }[]>([]);
  const [lineProd, setLineProd] = useState("");
  const [lineQty, setLineQty] = useState("1");
  const [lineCost, setLineCost] = useState("");
  const [excelText, setExcelText] = useState("");
  const [importedItems, setImportedItems] = useState<Omit<Product, "id">[]>([]);
  const [importError, setImportError] = useState("");

  // Supplier Form
  const [formName, setFormName] = useState("");
  const [formCompany, setFormCompany] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formVat, setFormVat] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [formProducts, setFormProducts] = useState("");

  // Purchase Order Form
  const [pSuppId, setPSuppId] = useState("");
  const [pNum, setPNum] = useState("");
  const [pTotal, setPTotal] = useState("");
  const [pPaid, setPPaid] = useState("");
  const [pNotes, setPNotes] = useState("");
  const [pDate, setPDate] = useState(new Date().toISOString().slice(0, 10));

  const downloadSampleCSV = () => {
    const csvContent = currentLang === "ar"
      ? "اسم الصنف,الباركود,سعر الشراء,سعر البيع,الكمية,تاريخ الانتهاء,القسم\nبن هرري محمص,BAR-101,45.00,65.00,10,2027-12-31,قهوة\nأكواب كرتون 9 أونص,BAR-102,0.15,0.25,500,,مستلزمات"
      : "Product Name,Barcode,Purchase Cost,Selling Price,Quantity,Expiry Date,Category\nColombian Coffee Beans,BAR-101,45.00,65.00,10,2027-12-31,Coffee\nPaper Cups 9oz,BAR-102,0.15,0.25,500,,Supplies";
      
    const blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", currentLang === "ar" ? "نموذج_فاتورة_مشتريات.csv" : "purchase_invoice_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExcelTextChange = (text: string) => {
    setExcelText(text);
    if (!text.trim()) {
      setImportedItems([]);
      setImportError("");
      return;
    }

    try {
      const items = parseExcelOrCsv(text);
      setImportedItems(items);
      if (items.length > 0) {
        setImportError("");
        const calculatedTotal = items.reduce((sum, item) => sum + (item.cost * item.qty), 0);
        setPTotal(calculatedTotal.toFixed(2));
      } else {
        setImportError(t.invalidFormat || "No valid items found.");
        setPTotal("");
      }
    } catch (err) {
      setImportError(t.invalidFormat || "Error parsing format.");
      setPTotal("");
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) {
        handleExcelTextChange(text);
      }
    };
    reader.readAsText(file, "UTF-8");
  };

  const openAdd = () => {
    setEditingId(null);
    setFormName("");
    setFormCompany("");
    setFormPhone("");
    setFormEmail("");
    setFormVat("");
    setFormAddress("");
    setFormProducts("");
    setIsModalOpen(true);
  };

  const openEdit = (s: Supplier) => {
    setEditingId(s.id);
    setFormName(s.name);
    setFormCompany(s.company || "");
    setFormPhone(s.phone || "");
    setFormEmail(s.email || "");
    setFormVat(s.vat || "");
    setFormAddress(s.address || "");
    setFormProducts(s.products || "");
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert(t.errSupplierNameRequired);
      return;
    }
    const payload: Partial<Supplier> = {
      name: formName,
      company: formCompany,
      phone: formPhone,
      email: formEmail,
      vat: formVat,
      address: formAddress,
      products: formProducts
    };
    onSaveSupplier(editingId, payload);
    setIsModalOpen(false);
  };

  const handlePurchaseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const supId = parseInt(pSuppId);
    if (!supId) {
      alert(t.errIncompleteSupplierFirst);
      return;
    }

    let finalTotal = parseFloat(pTotal);
    let finalNotes = pNotes;

    if (invoiceMode === "excel") {
      if (importedItems.length === 0) {
        alert(currentLang === "ar" ? "⚠️ الرجاء لصق خلايا صالحة أو رفع ملف CSV قبل الحفظ." : "⚠️ Please paste valid cells or upload a CSV file before saving.");
        return;
      }

      // Restock products!
      if (onBulkImportProducts) {
        onBulkImportProducts(importedItems);
      }

      finalTotal = importedItems.reduce((sum, item) => sum + (item.cost * item.qty), 0);
      
      const itemSummaries = importedItems.map(item => `${item.name} (${item.qty}x)`).join(", ");
      finalNotes = `${pNotes ? pNotes + " | " : ""}${currentLang === "ar" ? "تم الاستيراد من إكسل: " : "Imported from Excel: "}${importedItems.length} ${currentLang === "ar" ? "أصناف" : "items"} (${itemSummaries.slice(0, 100)}${itemSummaries.length > 100 ? "..." : ""})`;
    }

    if (invoiceMode === "items") {
      if (lines.length === 0) {
        alert(currentLang === "ar" ? "⚠️ أضف منتجاً واحداً على الأقل إلى الفاتورة." : "⚠️ Add at least one product to the invoice.");
        return;
      }
      const restock = lines
        .map((l) => {
          const prod = products.find((x) => x.id === l.productId);
          return prod ? ({ ...prod, qty: l.qty, cost: l.cost > 0 ? l.cost : prod.cost } as Omit<Product, "id">) : null;
        })
        .filter(Boolean) as Omit<Product, "id">[];
      if (onBulkImportProducts) onBulkImportProducts(restock);
      finalTotal = lines.reduce((sum, l) => sum + l.qty * l.cost, 0);
      finalNotes = `${pNotes ? pNotes + " | " : ""}${lines.map((l) => `${products.find((x) => x.id === l.productId)?.name || ""} (${l.qty}x)`).join(", ").slice(0, 160)}`;
    }

    if (isNaN(finalTotal) || finalTotal <= 0) {
      alert(t.errValidInvoiceAmount);
      return;
    }

    const paidStr = parseFloat(pPaid) || 0;
    const selectedSupp = suppliers.find((x) => x.id === supId);

    onSavePurchaseOrder({
      suppId: supId,
      suppName: selectedSupp ? selectedSupp.name : t.unknownSupplier,
      num: pNum.trim() || `PUR-${Date.now().toString().slice(-6)}`,
      total: finalTotal,
      paid: paidStr,
      notes: finalNotes,
      date: pDate,
      items: invoiceMode === "items"
        ? lines.map((l) => {
            const prod = products.find((x) => x.id === l.productId);
            return { productId: l.productId, name: prod?.name || "", qty: l.qty, cost: l.cost > 0 ? l.cost : prod?.cost || 0 };
          })
        : undefined
    });

    // Reset everything
    setIsPurchaseOpen(false);
    setPTotal("");
    setPPaid("");
    setPNotes("");
    setExcelText("");
    setImportedItems([]);
    setLines([]);
    setInvoiceMode("manual");

    alert(currentLang === "ar" 
      ? `✅ تم تسجيل فاتورة المشتريات بنجاح وتحديث وتغذية كميات المخزون لـ ${importedItems.length || lines.length || "0"} صنف.`
      : `✅ Purchase invoice recorded successfully, and stock quantities for ${importedItems.length || lines.length || "0"} items have been fully replenished.`
    );
  };

  return (
    <div 
      className={`p-6 min-h-full flex flex-col space-y-5 overflow-y-auto select-none pb-24 ${currentLang === "ar" ? "text-right" : "text-left"}`}
      dir={currentLang === "ar" ? "rtl" : "ltr"}
    >
      
      {/* Title section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h2 className="text-xl font-black bg-gradient-to-l from-white to-slate-500 bg-clip-text text-transparent">
            {t.title}
          </h2>
          <p className="text-[11px] text-slate-500 mt-1">{t.subTitle}</p>
        </div>
        <div className="flex gap-2">
          {onNavigate && (
            <button
              onClick={() => onNavigate("pos")}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-xl text-xs text-slate-600 cursor-pointer transition-all active:scale-95"
            >
              {currentLang === "ar" ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
              <span>{currentLang === "ar" ? "الرجوع للرئيسية" : "Back to Home"}</span>
            </button>
          )}

          {onNavigate && (
            <button
              onClick={() => onNavigate("unified_payments")}
              className="flex items-center gap-2 border border-brand-emerald/30 bg-brand-emerald/10 text-brand-emerald font-bold px-4 py-2.5 rounded-xl text-xs hover:bg-brand-emerald/20 cursor-pointer transition-all"
            >
              <span>{t.paySupplier}</span>
            </button>
          )}

          <button
            onClick={() => setIsPurchaseOpen(true)}
            className="flex items-center gap-2 border border-slate-200 bg-bg-card text-slate-600 font-bold px-4 py-2.5 rounded-xl text-xs hover:bg-slate-100 cursor-pointer"
          >
            <span>{t.newPurchaseInvoice}</span>
          </button>
          
          <button
            onClick={openAdd}
            className="flex items-center gap-2 bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-black px-4 py-2.5 rounded-xl text-xs hover:brightness-105 active:scale-97 cursor-pointer transition-all"
          >
            <PlusCircle size={14} />
            <span>{t.registerNewSupplier}</span>
          </button>
        </div>
      </div>

      {/* Grid listing suppliers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 shrink-0">
        {suppliers.map((s) => {
          const sPurch = purchases.filter((p) => p.suppId === s.id);
          const totalDebt = sPurch.reduce((sum, p) => sum + p.balance, 0);

          return (
            <div 
              key={s.id}
              className="bg-bg-card border border-slate-200 rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between h-40 transition-all hover:-translate-y-0.5"
            >
              <div className={`absolute top-0 ${currentLang === "ar" ? "right-0" : "left-0"} w-1 h-full bg-brand-primary`} />
              
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-primary/10 border border-brand-primary/20 text-brand-primary rounded-xl flex items-center justify-center text-xl shrink-0">
                  <Factory size={18} />
                </div>
                <div className="min-w-0 leading-tight">
                  <h4 className="font-extrabold text-slate-800 text-sm truncate">{s.name}</h4>
                  {s.company && <p className="text-[10px] text-slate-500 truncate">{s.company}</p>}
                </div>
              </div>

              {s.products && (
                <p className="text-[10px] text-slate-600 mt-2 truncate">{t.goods}: {s.products}</p>
              )}

              <div className="grid grid-cols-2 gap-2 mt-2 border-t border-slate-200 pt-2.5 text-[10px] text-slate-500">
                <div>
                  <span className="block font-bold">{t.balanceDue}</span>
                  <span className={`font-black text-xs ${totalDebt > 0 ? "text-brand-coral" : "text-brand-emerald"}`}>{totalDebt.toFixed(0)} {translatedCurrency}</span>
                </div>
                <div className="text-left">
                  <span className="block font-bold">{t.editDetails}</span>
                  <div className="flex gap-1.5 justify-end mt-0.5">
                    <button onClick={() => openEdit(s)} className="text-brand-primary hover:text-slate-800 cursor-pointer"><Edit2 size={11} /></button>
                    <button onClick={() => onDeleteSupplier(s.id)} className="text-brand-coral hover:text-slate-800 cursor-pointer"><Trash2 size={11} /></button>
                  </div>
                </div>
              </div>

            </div>
          );
        })}
        {suppliers.length === 0 && (
          <div className="col-span-full bg-bg-card/40 border border-slate-200 p-12 rounded-2xl text-center text-slate-500 text-xs">
            {t.emptySuppliers}
          </div>
        )}
      </div>

      {/* Purchases Receipts database list table */}
      <div className="flex-grow bg-bg-card border border-slate-200 rounded-2xl overflow-hidden flex flex-col min-h-[220px]">
        <div className="p-4 border-b border-slate-200 flex justify-between bg-white shrink-0">
          <span className="text-xs font-black text-slate-800">{t.purchaseInvoicesTitle}</span>
          <span className="text-[10px] text-slate-500 font-bold">{t.installmentsAndTotals}</span>
        </div>

        <div className="flex-grow overflow-auto">
          <table className={`w-full text-xs ${currentLang === "ar" ? "text-right" : "text-left"}`}>
            <thead>
              <tr className="bg-bg-input text-slate-500 border-b border-slate-200 text-[10px] font-bold">
                <th className="p-3">{t.supplierName}</th>
                <th className="p-3">{t.invoiceId}</th>
                <th className="p-3 text-center">{t.totalAmount}</th>
                <th className="p-3 text-center">{t.amountPaid}</th>
                <th className="p-3 text-center">{t.remainingBalance}</th>
                <th className="p-3">{t.supplyDate}</th>
                <th className="p-3 text-center">{t.paymentStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-900/40">
              {purchases.map((p, index) => {
                const isPaid = p.balance <= 0;
                return (
                  <tr key={index} className="hover:bg-bg-card-hover transition-colors text-slate-600">
                    <td className="p-3 font-extrabold text-slate-700">{p.suppName}</td>
                    <td className="p-3 font-mono font-bold text-slate-500">{p.num}</td>
                    <td className="p-3 text-center font-black text-brand-primary ltr">{p.total.toFixed(2)}</td>
                    <td className="p-3 text-center text-brand-emerald ltr">{p.paid.toFixed(2)}</td>
                    <td className="p-3 text-center text-brand-coral font-bold ltr">{p.balance.toFixed(2)}</td>
                    <td className="p-3 text-slate-500 text-[10px]">{p.date}</td>
                    <td className="p-3 text-center">
                      <span className={`text-[9px] font-black px-2 py-1 rounded-md ${
                        isPaid ? "bg-emerald-500/10 border border-emerald-500/20 text-brand-emerald" : "bg-brand-coral/10 text-brand-coral"
                      }`}>
                        {isPaid ? t.completedPaid : t.pendingBalance}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {purchases.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-500">{t.noPurchases}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD SUPPLIER MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[9900] bg-black/85 flex items-center justify-center p-3 animate-fade-in">
          <form 
            onSubmit={handleSave} 
            className={`bg-bg-card border-2 border-slate-200 rounded-3xl w-full max-w-sm overflow-hidden flex flex-col shadow-2xl shrink-0 ${currentLang === "ar" ? "text-right" : "text-left"}`}
            dir={currentLang === "ar" ? "rtl" : "ltr"}
          >
            <div className="p-5 border-b border-slate-200 flex items-center gap-3 bg-white">
              <div className="w-9 h-9 rounded-xl bg-brand-primary/10 text-brand-primary border border-brand-primary/20 flex items-center justify-center shrink-0">
                <Truck size={18} />
              </div>
              <div className="flex-grow">
                <h3 className="font-black text-slate-800 text-sm">{editingId ? t.editProfile : t.registerNewProfile}</h3>
                <p className="text-[10px] text-slate-500">{t.supplierModalSub}</p>
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-slate-800 shrink-0"><X size={16} /></button>
            </div>

            <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 block">{t.supplierNameLabel}</label>
                  <input type="text" required placeholder={t.officialSupplier} value={formName} onChange={(e) => setFormName(e.target.value)} className={`w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800 ${currentLang === "ar" ? "text-right" : "text-left"}`} />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 block">{t.companyNameLabel}</label>
                  <input type="text" placeholder={t.foodEstablishment} value={formCompany} onChange={(e) => setFormCompany(e.target.value)} className={`w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800 ${currentLang === "ar" ? "text-right" : "text-left"}`} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 block">{t.phoneLabel}</label>
                  <input type="text" placeholder="05xxxxxxxx" value={formPhone} onChange={(e) => setFormPhone(e.target.value)} className={`w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800 font-mono ${currentLang === "ar" ? "text-right" : "text-left"}`} />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 block">{t.taxIdLabel}</label>
                  <input type="text" placeholder={t.taxIdPlaceholder} value={formVat} onChange={(e) => setFormVat(e.target.value)} className={`w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800 font-mono ${currentLang === "ar" ? "text-right" : "text-left"}`} />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 block">{t.suppliedProductsLabel}</label>
                <input type="text" placeholder={t.suppliedProductsPlaceholder} value={formProducts} onChange={(e) => setFormProducts(e.target.value)} className={`w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800 ${currentLang === "ar" ? "text-right" : "text-left"}`} />
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-white flex gap-2">
              <button type="submit" className="flex-grow py-3 bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-black text-xs rounded-xl shadow-lg hover:brightness-105 transition-all cursor-pointer">{t.saveSupplierBtn}</button>
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-3 bg-slate-50 border border-slate-300 text-slate-500 font-bold rounded-xl text-[11px] cursor-pointer">{t.cancelBtn}</button>
            </div>
          </form>
        </div>
      )}

      {/* NEW PURCHASE ORDER INVOICE MODAL */}
      {isPurchaseOpen && (
        <div className="fixed inset-0 z-[9900] bg-black/85 flex items-center justify-center p-3 animate-fade-in">
          <form 
            onSubmit={handlePurchaseSubmit} 
            className={`bg-bg-card border-2 border-slate-200 rounded-3xl w-full max-w-sm md:max-w-2xl overflow-hidden flex flex-col shadow-2xl shrink-0 ${currentLang === "ar" ? "text-right" : "text-left"}`}
            dir={currentLang === "ar" ? "rtl" : "ltr"}
          >
            <div className="p-5 border-b border-slate-200 flex items-center gap-3 bg-white shrink-0">
              <div className="w-9 h-9 rounded-xl bg-brand-primary/10 text-brand-primary border border-brand-primary/20 flex items-center justify-center shrink-0">
                <PlusCircle size={18} />
              </div>
              <div className="flex-grow">
                <h3 className="font-black text-slate-800 text-sm">{t.recordInventoryPurchaseTitle}</h3>
                <p className="text-[10px] text-slate-500">{t.recordInventoryPurchaseSub}</p>
              </div>
              <button type="button" onClick={() => setIsPurchaseOpen(false)} className="text-slate-500 hover:text-slate-800 shrink-0"><X size={16} /></button>
            </div>

            {/* TABS SELECTOR */}
            <div className="flex border-b border-slate-200 bg-white text-xs shrink-0 font-black">
              <button
                type="button"
                onClick={() => {
                  setInvoiceMode("manual");
                  setImportedItems([]);
                  setExcelText("");
                  setImportError("");
                }}
                className={`flex-1 py-3 text-center transition-all ${
                  invoiceMode === "manual"
                    ? "text-brand-primary border-b-2 border-brand-primary bg-slate-50 font-black"
                    : "text-slate-500 hover:text-slate-600 font-bold"
                }`}
              >
                {t.manualEntry}
              </button>
              <button
                type="button"
                onClick={() => setInvoiceMode("items")}
                className={`flex-1 py-3 text-center transition-all ${
                  invoiceMode === "items"
                    ? "text-brand-primary border-b-2 border-brand-primary bg-slate-50 font-black"
                    : "text-slate-500 hover:text-slate-600 font-bold"
                }`}
              >
                {currentLang === "ar" ? "من منتجاتي المسجلة" : "From my products"}
              </button>
              <button
                type="button"
                onClick={() => setInvoiceMode("excel")}
                className={`flex-1 py-3 text-center transition-all ${
                  invoiceMode === "excel"
                    ? "text-brand-primary border-b-2 border-brand-primary bg-slate-50 font-black"
                    : "text-slate-500 hover:text-slate-600 font-bold"
                }`}
              >
                {t.excelImport}
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[65vh] overflow-y-auto text-xs flex-grow">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 block">{t.selectAssociatedSupplier}</label>
                <select required value={pSuppId} onChange={(e) => setPSuppId(e.target.value)} className="w-full bg-bg-input border border-slate-300 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-600">
                  <option value="">{t.chooseFromSuppliers}</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.company || ""})</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 block">{t.originalInvoiceId}</label>
                  <input type="text" placeholder={t.invoiceIdPlaceholder} value={pNum} onChange={(e) => setPNum(e.target.value)} className="w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800 font-mono" />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 block">{t.invoiceDate}</label>
                  <input type="date" required value={pDate} onChange={(e) => setPDate(e.target.value)} className="w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800" />
                </div>
              </div>

              {invoiceMode === "items" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-12 gap-2 items-end bg-white p-2 rounded-xl border border-slate-200">
                    <div className="col-span-6 space-y-1">
                      <label className="text-[11px] font-bold text-slate-500 block">{currentLang === "ar" ? "المنتج" : "Product"}</label>
                      <select
                        value={lineProd}
                        onChange={(e) => {
                          setLineProd(e.target.value);
                          const pr = products.find((x) => String(x.id) === e.target.value);
                          if (pr) setLineCost(String(pr.cost || ""));
                        }}
                        className="w-full bg-bg-input border border-slate-300 px-2 py-2 rounded-xl text-xs font-bold text-slate-700"
                      >
                        <option value="">{currentLang === "ar" ? "اختر منتجاً مسجلاً" : "Choose a product"}</option>
                        {products.filter((x) => !x.is_deleted).map((x) => (
                          <option key={x.id} value={x.id}>{x.name} — {currentLang === "ar" ? "المخزون" : "stock"}: {x.qty}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2 space-y-1">
                      <label className="text-[11px] font-bold text-slate-500 block">{currentLang === "ar" ? "الكمية" : "Qty"}</label>
                      <input type="number" min="0" step="any" value={lineQty} onChange={(e) => setLineQty(e.target.value)} className="w-full bg-bg-input border border-slate-300 px-2 py-2 rounded-xl text-xs font-mono text-slate-800" />
                    </div>
                    <div className="col-span-2 space-y-1">
                      <label className="text-[11px] font-bold text-slate-500 block">{currentLang === "ar" ? "التكلفة" : "Cost"}</label>
                      <input type="number" min="0" step="any" value={lineCost} onChange={(e) => setLineCost(e.target.value)} className="w-full bg-bg-input border border-slate-300 px-2 py-2 rounded-xl text-xs font-mono text-slate-800" />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const id = parseInt(lineProd);
                        const q = parseFloat(lineQty);
                        const c = parseFloat(lineCost) || 0;
                        if (!id || !(q > 0)) return;
                        setLines((prev) => [...prev.filter((l) => l.productId !== id), { productId: id, qty: q, cost: c }]);
                        setLineProd(""); setLineQty("1"); setLineCost("");
                      }}
                      className="col-span-2 py-2 rounded-xl bg-brand-primary text-white font-black text-xs cursor-pointer"
                    >
                      {currentLang === "ar" ? "إضافة" : "Add"}
                    </button>
                  </div>

                  {lines.length > 0 && (
                    <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 bg-white">
                      {lines.map((l) => {
                        const pr = products.find((x) => x.id === l.productId);
                        return (
                          <div key={l.productId} className="flex items-center justify-between px-3 py-2 text-xs">
                            <span className="font-bold text-slate-700">{pr?.name}</span>
                            <span className="font-mono text-slate-600">{l.qty} × {l.cost.toFixed(2)} = {(l.qty * l.cost).toFixed(2)}</span>
                            <button type="button" onClick={() => setLines((prev) => prev.filter((x) => x.productId !== l.productId))} className="text-red-600 font-black cursor-pointer">✕</button>
                          </div>
                        );
                      })}
                      <div className="px-3 py-2 text-xs font-black text-slate-800 flex justify-between">
                        <span>{currentLang === "ar" ? "إجمالي الفاتورة" : "Invoice total"}</span>
                        <span className="font-mono">{lines.reduce((a, l) => a + l.qty * l.cost, 0).toFixed(2)} {translatedCurrency}</span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-500 block">{t.amountPaidNow} ({translatedCurrency})</label>
                    <input type="number" placeholder="0.00" value={pPaid} onChange={(e) => setPPaid(e.target.value)} className="w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800 font-mono" />
                  </div>
                </div>
              )}

              {invoiceMode === "items" ? null : invoiceMode === "manual" ? (
                <>
                  <div className="grid grid-cols-2 gap-2 bg-white p-2 rounded-xl border border-slate-200">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-500 block">{t.totalInvoiceValue} ({translatedCurrency}) *</label>
                      <input type="number" required placeholder="0.00" value={pTotal} onChange={(e) => setPTotal(e.target.value)} className="w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800 font-mono" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-500 block">{t.amountPaidNow} ({translatedCurrency})</label>
                      <input type="number" placeholder="0.00" value={pPaid} onChange={(e) => setPPaid(e.target.value)} className="w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800 font-mono" />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-500 block">{t.purchaseDetailsLabel}</label>
                    <input type="text" placeholder={t.purchaseDetailsPlaceholder} value={pNotes} onChange={(e) => setPNotes(e.target.value)} className={`w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800 ${currentLang === "ar" ? "text-right" : "text-left"}`} />
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  {/* Instructions banner with Download Template button */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white p-3 rounded-2xl border border-slate-200">
                    <div className="text-[10px] text-slate-600 leading-relaxed max-w-md">
                      {t.importExcelSub}
                    </div>
                    <button
                      type="button"
                      onClick={downloadSampleCSV}
                      className="flex items-center gap-1.5 px-3 py-2 text-[10px] font-black text-brand-emerald bg-brand-emerald/10 hover:bg-brand-emerald/20 border border-brand-emerald/20 rounded-xl cursor-pointer transition-all shrink-0 self-end sm:self-center"
                    >
                      <Download size={13} />
                      <span>{t.downloadTemplate}</span>
                    </button>
                  </div>

                  {/* Drag-drop + paste block */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500 block">{t.orUploadCsv}</label>
                      <div className="relative border-2 border-dashed border-slate-200 rounded-xl bg-bg-input p-4 text-center flex flex-col items-center justify-center group hover:border-brand-primary/40 hover:bg-white transition-all h-[95px]">
                        <Upload size={22} className="text-slate-500 group-hover:text-brand-primary mb-1 transition-colors" />
                        <span className="text-[10px] text-slate-600 font-black block">{currentLang === "ar" ? "اضغط لرفع ملف أو اسحبه هنا" : "Click or drag CSV here"}</span>
                        <input
                          type="file"
                          accept=".csv,.txt"
                          onChange={handleCsvFileUpload}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500 block">
                        {currentLang === "ar" ? "أو الصق البيانات مباشرة من إكسل:" : "Or paste cells directly from Excel:"}
                      </label>
                      <textarea
                        placeholder={currentLang === "ar" ? "انسخ الأعمدة من إكسل (الاسم، الباركود، سعر الشراء، سعر البيع، الكمية، الصلاحية) ثم الصقها هنا مباشرة..." : "Copy columns from Excel (Name, Barcode, Purchase cost, Price, Qty, Expiry) and paste them directly here..."}
                        value={excelText}
                        onChange={(e) => handleExcelTextChange(e.target.value)}
                        className="w-full bg-bg-input border border-slate-300 p-2.5 rounded-xl text-[10px] font-mono text-slate-800 h-[95px] resize-none focus:outline-none focus:border-brand-primary/40"
                      />
                    </div>
                  </div>

                  {importError && (
                    <div className="p-3 text-[10px] bg-red-500/10 border border-red-500/20 text-red-600 rounded-xl font-bold">
                      {importError}
                    </div>
                  )}

                  {/* Items Preview Table */}
                  {importedItems.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-[10px] font-bold bg-white px-3 py-2 rounded-xl border border-slate-200">
                        <span className="text-slate-500">
                          {t.previewImportedItems.replace("{count}", importedItems.length.toString())}
                        </span>
                        <span className="text-brand-primary">
                          {t.totalCalculated} <span className="font-mono font-black">{importedItems.reduce((sum, item) => sum + (item.cost * item.qty), 0).toFixed(2)}</span> {translatedCurrency}
                        </span>
                      </div>

                      <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[160px] overflow-y-auto">
                        <table className="w-full text-left text-[10px]" dir={currentLang === "ar" ? "rtl" : "ltr"}>
                          <thead className="bg-white text-slate-600 font-bold sticky top-0 border-b border-slate-200 z-10">
                            <tr>
                              <th className="p-2.5">{currentLang === "ar" ? "الصنف" : "Item"}</th>
                              <th className="p-2.5 text-center">{currentLang === "ar" ? "الباركود" : "Barcode"}</th>
                              <th className="p-2.5 text-center">{currentLang === "ar" ? "سعر الشراء" : "Cost"}</th>
                              <th className="p-2.5 text-center">{currentLang === "ar" ? "سعر البيع" : "Price"}</th>
                              <th className="p-2.5 text-center">{currentLang === "ar" ? "الكمية" : "Qty"}</th>
                              <th className="p-2.5 text-center">{currentLang === "ar" ? "تاريخ الصلاحية" : "Expiry"}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-900 text-slate-800 font-medium bg-white">
                            {importedItems.map((item, idx) => (
                              <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                <td className="p-2.5 font-bold truncate max-w-[140px]" title={item.name}>{item.name}</td>
                                <td className="p-2.5 text-center font-mono text-slate-600 truncate max-w-[90px]">{item.barcode || "-"}</td>
                                <td className="p-2.5 text-center font-mono text-emerald-600 font-black">{item.cost.toFixed(2)}</td>
                                <td className="p-2.5 text-center font-mono text-blue-600 font-black">{item.price.toFixed(2)}</td>
                                <td className="p-2.5 text-center font-mono text-yellow-500 font-black">{item.qty}</td>
                                <td className="p-2.5 text-center font-mono text-slate-500">{item.expiryDate || "-"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Amount Paid Now */}
                  <div className="grid grid-cols-2 gap-2 bg-white p-2 rounded-xl border border-slate-200">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-500 block">{t.totalInvoiceValue} ({translatedCurrency})</label>
                      <input type="number" required placeholder="0.00" value={pTotal} readOnly className="w-full bg-bg-input/50 border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-500 font-mono cursor-not-allowed font-black" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-500 block">{t.amountPaidNow} ({translatedCurrency})</label>
                      <input type="number" placeholder="0.00" value={pPaid} onChange={(e) => setPPaid(e.target.value)} className="w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800 font-mono" />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-500 block">{t.purchaseDetailsLabel}</label>
                    <input type="text" placeholder={t.purchaseDetailsPlaceholder} value={pNotes} onChange={(e) => setPNotes(e.target.value)} className={`w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800 ${currentLang === "ar" ? "text-right" : "text-left"}`} />
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-white flex gap-2 shrink-0">
              <button type="submit" className="flex-grow py-3 bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-black text-xs rounded-xl shadow-lg hover:brightness-105 active:scale-97 transition-all cursor-pointer">{t.saveAndRestockBtn}</button>
              <button type="button" onClick={() => setIsPurchaseOpen(false)} className="px-5 py-3 bg-slate-50 border border-slate-300 text-slate-500 font-bold rounded-xl text-[11px] cursor-pointer">{t.cancelBtn}</button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
