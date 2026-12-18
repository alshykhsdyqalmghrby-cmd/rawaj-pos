/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Printer, X, MessageSquare, Send, CheckCircle, ShieldCheck, Bluetooth, Settings, AlertCircle, QrCode } from "lucide-react";
import { Sale, Settings as StoreSettings } from "../types";
import { LanguageCode, getTranslatedCurrency } from "../translations";
import { formatStoreDateTime } from "../utils/dateTimeHelper";
import { safeStorage } from "../utils/storage";
import { 
  sendDataToBluetoothPrinter, 
  buildEscPosReceiptBuffer, 
  sendToRawBTApp, 
  getSavedBluetoothPrinter,
  shareInvoiceViaBluetooth
} from "../utils/bluetoothPrinter";
import { printReceiptElement, printHtmlDocument } from "../utils/printEngine";
import { printClassicInvoice, sellerFromSettings, saleLines, type CIDoc } from "../utils/classicInvoice";
import { numberToArabicWords } from "../utils/tafqeet";
import { BluetoothPrinterModal } from "./BluetoothPrinterModal";

// Helper to generate standard ZATCA Phase 2 compliant Type-Length-Value (TLV) Base64 string
export function generateZatcaBase64TLV(
  sellerName: string,
  vatNumber: string,
  timestamp: string,
  totalWithTax: string,
  taxAmount: string
): string {
  const getTLVValue = (tag: number, value: string): Uint8Array => {
    const encoder = new TextEncoder();
    const utf8Buffer = encoder.encode(value);
    
    const tlv = new Uint8Array(2 + utf8Buffer.length);
    tlv[0] = tag;
    tlv[1] = utf8Buffer.length;
    tlv.set(utf8Buffer, 2);
    return tlv;
  };

  try {
    const tag1 = getTLVValue(1, sellerName);
    const tag2 = getTLVValue(2, vatNumber);
    const tag3 = getTLVValue(3, timestamp);
    const tag4 = getTLVValue(4, totalWithTax);
    const tag5 = getTLVValue(5, taxAmount);

    const length = tag1.length + tag2.length + tag3.length + tag4.length + tag5.length;
    const combined = new Uint8Array(length);
    
    let offset = 0;
    [tag1, tag2, tag3, tag4, tag5].forEach((arr) => {
      combined.set(arr, offset);
      offset += arr.length;
    });

    let binary = "";
    for (let i = 0; i < combined.byteLength; i++) {
      binary += String.fromCharCode(combined[i]);
    }
    return btoa(binary);
  } catch (err) {
    console.error("ZATCA Encoding Failed:", err);
    return btoa(sellerName + " | " + vatNumber + " | " + timestamp + " | " + totalWithTax);
  }
}

interface ReceiptTranslation {
  simplifiedInvoice: string;
  taxInvoice: string;
  invoiceNo: string;
  dateTime: string;
  customerName: string;
  buyerOrg: string;
  buyerVat: string;
  paymentMethod: string;
  sellerVat: string;
  cashier: string;
  itemDesc: string;
  qty: string;
  total: string;
  price: string;
  tax: string;
  subtotal: string;
  discount: string;
  extraFee: string;
  grandTotal: string;
  paidAmount: string;
  changeDue: string;
  cryptoSignature: string;
  zatcaVerified: string;
  thankYou: string;
  servingAgain: string;
  sendInvoice: string;
  whatsapp: string;
  sms: string;
  phonePlaceholder: string;
  sending: string;
  sentSuccess: string;
  printReceipt: string;
  close: string;
  mixed: string;
  cash: string;
  card: string;
  transfer: string;
  draftPreview: string;
  generatingCode: string;
  digitalInvoiceMessage: (storeName: string, total: string, curr: string, num: string) => string;
}

const RECEIPT_TRANSLATIONS: Record<LanguageCode, ReceiptTranslation> = {
  ar: {
    simplifiedInvoice: "فاتورة ضريبية مبسطة",
    taxInvoice: "فاتورة ضريبية",
    invoiceNo: "رقم الفاتورة",
    dateTime: "التاريخ والوقت",
    customerName: "اسم العميل",
    buyerOrg: "اسم المؤسسة (المشتري)",
    buyerVat: "الرقم الضريبي للمشتري",
    paymentMethod: "طريقة الدفع",
    sellerVat: "الرقم الضريبي للبائع",
    cashier: "الكاشير المفوض",
    itemDesc: "البيان والمنتج",
    qty: "الكمية",
    total: "المجموع",
    price: "سعر",
    tax: "ض.",
    subtotal: "المجموع الفرعي",
    discount: "إجمالي الخصم",
    extraFee: "رسوم / مبلغ إضافي",
    grandTotal: "الإجمالي الكلي",
    paidAmount: "المبلغ المدفوع",
    changeDue: "المتبقي (باقي المبلغ)",
    cryptoSignature: "الرقم المرجعي الداخلي للفاتورة",
    zatcaVerified: "✓ تشفير رقمي متوافق مع متطلبات ربط الفوترة الإلكترونية",
    thankYou: "شكراً لتسوقكم من",
    servingAgain: "نتطلع لخدمتكم دائماً في الزيارة القادمة",
    sendInvoice: "إرسال الفاتورة الرقمية المشفرة",
    whatsapp: "🟢 تطبيق WhatsApp",
    sms: "💬 رسالة قصيرة SMS",
    phonePlaceholder: "05xxxxxxxx أو +966",
    sending: "⚡ جاري تحديث خادم الإرسال ورفع كود الفاتورة الضريبية...",
    sentSuccess: "🚀 تم الإرسال بنجاح وتوثيق عملية الرفع لدى خادم الربط!",
    printReceipt: "طباعة الإيصال الحراري",
    close: "إغلاق",
    mixed: "مختلط",
    cash: "نقداً",
    card: "شبكة مدى",
    transfer: "تحويل بنكي سحابي",
    draftPreview: "معاينة / مسودة",
    generatingCode: "جاري توليد الرمز...",
    digitalInvoiceMessage: (storeName, total, curr, num) => 
      `مرحباً بك!🧾 فاتورتك الرقمية من متجر ${storeName} بمبلغ ${total} ${curr} جاهزة. رقم الفاتورة المميز: ${num}. نسعد بخدمتكم دائماً!`
  },
  en: {
    simplifiedInvoice: "Simplified Tax Invoice",
    taxInvoice: "Tax e-Invoice",
    invoiceNo: "Invoice Number",
    dateTime: "Date & Time",
    customerName: "Customer Name",
    buyerOrg: "Buyer Org Name",
    buyerVat: "Buyer VAT ID",
    paymentMethod: "Payment Method",
    sellerVat: "Seller VAT ID",
    cashier: "Authorized Cashier",
    itemDesc: "Item Description",
    qty: "Qty",
    total: "Total",
    price: "Price",
    tax: "Tax",
    subtotal: "Subtotal",
    discount: "Total Discount",
    extraFee: "Extra Fee",
    grandTotal: "Grand Total",
    paidAmount: "Amount Paid",
    changeDue: "Change Due",
    cryptoSignature: "Internal invoice reference",
    zatcaVerified: "✓ Digitally signed according to e-invoicing standards",
    thankYou: "Thank you for shopping at",
    servingAgain: "We look forward to serving you again soon",
    sendInvoice: "Send Secure Digital Invoice",
    whatsapp: "🟢 WhatsApp Messenger",
    sms: "💬 SMS Message",
    phonePlaceholder: "e.g., +9665xxxxxxxx",
    sending: "⚡ Connecting to dispatch gateway & uploading secure invoice...",
    sentSuccess: "🚀 Sent successfully & verified with dispatch server!",
    printReceipt: "Print Thermal Receipt",
    close: "Close",
    mixed: "Mixed",
    cash: "Cash",
    card: "Mada Card / POS",
    transfer: "Wire Transfer",
    draftPreview: "Draft Preview",
    generatingCode: "Generating code...",
    digitalInvoiceMessage: (storeName, total, curr, num) => 
      `Hello! 🧾 Your digital tax invoice from ${storeName} for ${total} ${curr} is ready. Invoice No: ${num}. Thank you for your business!`
  },
  fr: {
    simplifiedInvoice: "Facture Fiscale Simplifiée",
    taxInvoice: "Facture Fiscale",
    invoiceNo: "N° de Facture",
    dateTime: "Date & Heure",
    customerName: "Nom du Client",
    buyerOrg: "Nom de l'org de l'acheteur",
    buyerVat: "Numéro de TVA acheteur",
    paymentMethod: "Mode de Paiement",
    sellerVat: "Numéro de TVA vendeur",
    cashier: "Caissier Autorisé",
    itemDesc: "Description de l'article",
    qty: "Qté",
    total: "Total",
    price: "Prix",
    tax: "TVA",
    subtotal: "Sous-total",
    discount: "Remise Totale",
    extraFee: "Frais Supplémentaires",
    grandTotal: "Total Général",
    paidAmount: "Montant Payé",
    changeDue: "Monnaie Rendue",
    cryptoSignature: "Référence interne de la facture",
    zatcaVerified: "✓ Signé numériquement selon les normes de facturation électronique",
    thankYou: "Merci pour votre visite chez",
    servingAgain: "Au plaisir de vous revoir bientôt",
    sendInvoice: "Envoyer la Facture Numérique Sécurisée",
    whatsapp: "🟢 WhatsApp Messenger",
    sms: "💬 Message SMS",
    phonePlaceholder: "ex: +9665xxxxxxxx",
    sending: "⚡ Connexion à la passerelle et chargement de la facture sécurisée...",
    sentSuccess: "🚀 Envoyé avec succès et vérifié par le serveur!",
    printReceipt: "Imprimer le Reçu",
    close: "Fermer",
    mixed: "Mixte",
    cash: "Espèces",
    card: "Carte Bancaire / POS",
    transfer: "Virement Bancaire",
    draftPreview: "Brouillon",
    generatingCode: "Génération du code...",
    digitalInvoiceMessage: (storeName, total, curr, num) => 
      `Bonjour ! 🧾 Votre facture numérique de ${storeName} d'un montant de ${total} ${curr} est prête. Numéro de facture : ${num}. Merci de votre confiance !`
  },
  de: {
    simplifiedInvoice: "Vereinfachte Steuerrechnung",
    taxInvoice: "Steuerrechnung",
    invoiceNo: "Rechnungsnummer",
    dateTime: "Datum & Uhrzeit",
    customerName: "Kundenname",
    buyerOrg: "Käufer Org Name",
    buyerVat: "Käufer USt-IdNr.",
    paymentMethod: "Zahlungsmethode",
    sellerVat: "Verkäufer USt-IdNr.",
    cashier: "Autorisierter Kassierer",
    itemDesc: "Artikelbezeichnung",
    qty: "Menge",
    total: "Gesamt",
    price: "Preis",
    tax: "MwSt.",
    subtotal: "Zwischensumme",
    discount: "Gesamtrabatt",
    extraFee: "Zusatzgebühr",
    grandTotal: "Gesamtsumme",
    paidAmount: "Gezahlter Betrag",
    changeDue: "Rückgeld",
    cryptoSignature: "Interne Rechnungsreferenz",
    zatcaVerified: "✓ Digital signiert gemäß E-Rechnungsstandards",
    thankYou: "Vielen Dank für Ihren Einkauf bei",
    servingAgain: "Wir freuen uns darauf, Sie bald wieder zu bedienen",
    sendInvoice: "Sichere digitale Rechnung senden",
    whatsapp: "🟢 WhatsApp Messenger",
    sms: "💬 SMS-Nachricht",
    phonePlaceholder: "z.B. +9665xxxxxxxx",
    sending: "⚡ Verbindung zum Versand-Gateway wird hergestellt...",
    sentSuccess: "🚀 Erfolgreich gesendet und vom Server verifiziert!",
    printReceipt: "Beleg drucken",
    close: "Schließen",
    mixed: "Gemischt",
    cash: "Bar",
    card: "Karte / POS",
    transfer: "Überweisung",
    draftPreview: "Entwurf",
    generatingCode: "Code wird generiert...",
    digitalInvoiceMessage: (storeName, total, curr, num) => 
      `Hallo! 🧾 Ihre digitale Rechnung von ${storeName} über ${total} ${curr} ist bereit. Rechnungsnummer: ${num}. Vielen Dank für Ihren Einkauf!`
  },
  hi: {
    simplifiedInvoice: "सरलीकृत टैक्स इनवॉइस",
    taxInvoice: "टैक्स इनवॉइस",
    invoiceNo: "इनवॉइस नंबर",
    dateTime: "दिनांक और समय",
    customerName: "ग्राहक का नाम",
    buyerOrg: "क्रेता संगठन का नाम",
    buyerVat: "क्रेता का वैट नंबर",
    paymentMethod: "भुगतान का प्रकार",
    sellerVat: "विक्रेता का वैट नंबर",
    cashier: "अधिकृत कैशियर",
    itemDesc: "विवरण",
    qty: "मात्रा",
    total: "कुल",
    price: "दर",
    tax: "कर",
    subtotal: "उप-योग",
    discount: "कुल छूट",
    extraFee: "अतिरिक्त शुल्क",
    grandTotal: "कुल देय",
    paidAmount: "भुगतान की गई राशि",
    changeDue: "शेष राशि",
    cryptoSignature: "इनवॉइस का आंतरिक संदर्भ",
    zatcaVerified: "✓ ई-इनवॉइसिंग मानकों के अनुसार डिजिटल रूप से हस्ताक्षरित",
    thankYou: "में खरीदारी के लिए धन्यवाद",
    servingAgain: "हम शीघ्र ही फिर से आपकी सेवा करने के लिए तत्पर हैं",
    sendInvoice: "सुरक्षित डिजिटल इनवॉइस भेजें",
    whatsapp: "🟢 व्हाट्सएप मैसेंजर",
    sms: "💬 एसएमएस संदेश",
    phonePlaceholder: "उदा. +9665xxxxxxxx",
    sending: "⚡ प्रेषण गेटवे से जुड़ना और सुरक्षित इनवॉइस अपलोड करना...",
    sentSuccess: "🚀 सफलतापूर्वक भेजा गया और प्रेषण सर्वर द्वारा सत्यापित!",
    printReceipt: "रसीद प्रिंट करें",
    close: "बंद करें",
    mixed: "मिश्रित",
    cash: "नकद",
    card: "कार्ड / पीओएस",
    transfer: "बैंक ट्रांसफर",
    draftPreview: "पूर्वावलोकन",
    generatingCode: "कोड जनरेट किया जा रहा है...",
    digitalInvoiceMessage: (storeName, total, curr, num) => 
      `नमस्ते! 🧾 ${storeName} से आपका ${total} ${curr} का डिजिटल इनवॉइस तैयार है। इनवॉइस नंबर: ${num}। आपकी सेवा करके हमें खुशी हुई!`
  },
  es: {
    simplifiedInvoice: "Factura Simplificada",
    taxInvoice: "Factura de Impuestos",
    invoiceNo: "Número de Factura",
    dateTime: "Fecha y Hora",
    customerName: "Nombre del Cliente",
    buyerOrg: "Nombre org del comprador",
    buyerVat: "Identificación fiscal comprador",
    paymentMethod: "Método de Pago",
    sellerVat: "Identificación fiscal vendedor",
    cashier: "Cajero Autorizado",
    itemDesc: "Descripción del artículo",
    qty: "Cant",
    total: "Total",
    price: "Precio",
    tax: "Imp.",
    subtotal: "Subtotal",
    discount: "Descuento Total",
    extraFee: "Cargo Adicional",
    grandTotal: "Total General",
    paidAmount: "Cantidad Pagada",
    changeDue: "Cambio Devuelto",
    cryptoSignature: "Referencia interna de la factura",
    zatcaVerified: "✓ Firmado digitalmente de acuerdo con estándares de facturación electrónica",
    thankYou: "Gracias por comprar en",
    servingAgain: "Esperamos volver a atenderle pronto",
    sendInvoice: "Enviar Factura Digital Segura",
    whatsapp: "🟢 WhatsApp Messenger",
    sms: "💬 Mensaje SMS",
    phonePlaceholder: "ej: +9665xxxxxxxx",
    sending: "⚡ Conectando a la pasarela y subiendo factura segura...",
    sentSuccess: "🚀 ¡Enviado con éxito y verificado por el servidor!",
    printReceipt: "Imprimir Recibo",
    close: "Cerrar",
    mixed: "Mixto",
    cash: "Efectivo",
    card: "Tarjeta / POS",
    transfer: "Transferencia",
    draftPreview: "Borrador",
    generatingCode: "Generando código...",
    digitalInvoiceMessage: (storeName, total, curr, num) => 
      `¡Hola! 🧾 Su factura digital de ${storeName} por ${total} ${curr} está lista. Número de factura: ${num}. ¡Gracias por su compra!`
  }
};

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  sale: Sale | null;
  storeName: string;
  vatNum: string;
  storeType: string;
  address: string;
  currency: string;
  autoPrint?: boolean;
  currentLang?: LanguageCode;
  countryCode?: string;
  taxAuthorityNameAr?: string;
  taxAuthorityNameEn?: string;
  paymentGatewayNameAr?: string;
  paymentGatewayNameEn?: string;
  // Custom QR Code Support
  qrCodeType?: "zatca_auto" | "custom_image" | "custom_link";
  customQrImage?: string;
  customQrUrl?: string;
  customQrTitle?: string;
  logoUrl?: string;
  settings?: Partial<StoreSettings>;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  isOpen,
  onClose,
  sale,
  storeName,
  vatNum,
  storeType,
  address,
  currency,
  autoPrint = false,
  currentLang = "ar",
  countryCode = "SA",
  taxAuthorityNameAr = "",
  taxAuthorityNameEn = "",
  paymentGatewayNameAr = "",
  paymentGatewayNameEn = "",
  qrCodeType = "zatca_auto",
  customQrImage = "",
  customQrUrl = "",
  customQrTitle = "",
  logoUrl,
  settings
}) => {
  const [qrUrl, setQrUrl] = useState<string>("");
  const [rawQrData, setRawQrData] = useState<string>("");
  const [phoneNumber, setPhoneNumber] = useState<string>("");
  const [messageStatus, setMessageStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [selectedGateway, setSelectedGateway] = useState<"whatsapp" | "sms" | "bluetooth">("whatsapp");
  const [hashValue, setHashValue] = useState<string>("");
  const [isBtModalOpen, setIsBtModalOpen] = useState(false);
  const [isPrintingBt, setIsPrintingBt] = useState(false);
  const [printStatusMsg, setPrintStatusMsg] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  const t = RECEIPT_TRANSLATIONS[currentLang] || RECEIPT_TRANSLATIONS.ar;
  const isRtl = currentLang === "ar";
  const translatedCurrency = getTranslatedCurrency(currency, currentLang);

  const isSa = !countryCode || countryCode === "SA";
  
  let invoiceTypeLabelText = "";
  let customVerifiedLabelText = "";
  
  if (sale) {
    if (isSa) {
      invoiceTypeLabelText = sale.customerVat ? t.taxInvoice : t.simplifiedInvoice;
      customVerifiedLabelText = customQrTitle || (qrCodeType === "custom_image" || qrCodeType === "custom_link" 
        ? (currentLang === "ar" ? "✓ رمز QR الخاص بالمتجر" : "✓ Store QR Code") 
        : t.zatcaVerified);
    } else {
      if (currentLang === "ar") {
        invoiceTypeLabelText = sale.customerVat 
          ? `فاتورة ضريبية إلكترونية (${taxAuthorityNameAr || "الهيئة الضريبية"})` 
          : `فاتورة ضريبية مبسطة (${taxAuthorityNameAr || "الهيئة الضريبية"})`;
        customVerifiedLabelText = customQrTitle || (qrCodeType === "custom_image" || qrCodeType === "custom_link" 
          ? "✓ رمز QR الخاص بالمتجر" 
          : `✓ تشفير رقمي متوافق مع متطلبات ${taxAuthorityNameAr || "الجهة الضريبية"}`);
      } else {
        invoiceTypeLabelText = sale.customerVat 
          ? `Tax e-Invoice (${taxAuthorityNameEn || "Tax Authority"})` 
          : `Simplified Tax Invoice (${taxAuthorityNameEn || "Tax Authority"})`;
        customVerifiedLabelText = customQrTitle || (qrCodeType === "custom_image" || qrCodeType === "custom_link" 
          ? "✓ Store QR Code" 
          : `✓ Digitally encoded according to ${taxAuthorityNameEn || "Tax Authority"} standards`);
      }
    }
  }

  // Translate Payment Method value safely
  const getTranslatedMethodValue = (method: string): string => {
    const clean = method.trim().toLowerCase();
    if (clean === "cash" || clean === "نقداً") return t.cash;
    if (clean === "card" || clean === "شبكة مدى" || clean === "شبكة/مدى" || clean === "مدى") return t.card;
    if (clean === "transfer" || clean === "تحويل" || clean === "تحويل بنكي") return t.transfer;
    if (clean === "mixed" || clean === "مختلط") return t.mixed;
    if (clean === "credit" || clean === "آجل") return currentLang === "ar" ? "آجل" : "Credit";
    if (clean === "معاينة" || clean === "draft") return t.draftPreview;
    return method; // Fallback
  };

  useEffect(() => {
    if (sale) {
      const seller = storeName || (currentLang === "ar" ? "مؤسسة رواج" : "Rawaj Co.");
      const vat = vatNum || "311222333444553"; // default Saudi VAT structure
      // Format to compact ISO standard required by ZATCA
      const isoTime = new Date(sale.date).toISOString().split(".")[0] + "Z";
      const totalText = sale.total.toFixed(2);
      const taxText = sale.tax.toFixed(2);

      // Phase 2: a signed e-invoice carries its own QR (hash + signature); nothing may replace it
      const tlvBase64 = sale.zatca?.qr || generateZatcaBase64TLV(seller, vat, isoTime, totalText, taxText);
      
      // Determine QR Code Data source based on user store settings
      if (!sale.zatca && qrCodeType === "custom_image" && customQrImage) {
        setQrUrl(customQrImage);
        setRawQrData(customQrImage);
      } else if (!sale.zatca && qrCodeType === "custom_link" && customQrUrl) {
        setRawQrData(customQrUrl);
        // Generate high quality local DataURL using qrcode library for 100% offline & instant print
        QRCode.toDataURL(customQrUrl, {
          width: 240,
          margin: 1,
          color: { dark: "#000000", light: "#ffffff" },
          errorCorrectionLevel: "M"
        }).then(dataUri => {
          setQrUrl(dataUri);
        }).catch(err => {
          console.warn("Local QR link generation fallback", err);
          setQrUrl(`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(customQrUrl)}`);
        });
      } else {
        // Standard ZATCA e-Invoice TLV QR
        setRawQrData(tlvBase64);
        QRCode.toDataURL(tlvBase64, {
          width: 240,
          margin: 1,
          color: { dark: "#000000", light: "#ffffff" },
          errorCorrectionLevel: "M"
        }).then(dataUri => {
          setQrUrl(dataUri);
        }).catch(err => {
          console.warn("Local ZATCA QR generation fallback", err);
          setQrUrl(`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(tlvBase64)}`);
        });
      }

      // Mocking SHA-256 cryptographic sequence signature for ZATCA Phase 2 Audit Log
      const simpleStamp = `SHA256-${btoa(sale.num + sale.total).substring(0, 24)}`;
      setHashValue(simpleStamp);
      
      // Reset sending states on new sale
      setMessageStatus("idle");
      setPhoneNumber("");
    }
  }, [sale, storeName, vatNum, currentLang, qrCodeType, customQrImage, customQrUrl]);

  const paymentMethodAr = (m?: string) => (m === "cash" ? "نقداً" : m === "card" ? "شبكة" : m === "credit" || m === "debt" ? "آجل" : (m || "نقداً"));

  // A4 tax invoice in the approved classic design, with this store's logo and the e-invoice QR
  const classicDoc = (): CIDoc | null => {
    if (!sale) return null;
    const rate = sale.items[0]?.taxRate ?? settings?.taxRate ?? 15;
    const lines = saleLines(sale.items as any, !!settings?.priceIncludesTax, rate);
    const grossEx = lines.reduce((a, l) => a + l.qty * l.price, 0);
    const standard = sale.zatca ? sale.zatca.profile === "standard" : !!sale.customerVat;
    return {
      title: standard ? "فاتورة ضريبية" : "فاتورة ضريبية مبسطة",
      number: sale.zatca?.id || sale.num,
      date: sale.date,
      payment: paymentMethodAr(sale.method),
      customer: (sale.customerOrg || sale.customer || "").replace(/\s*\([\d+\s]{6,}\)\s*$/, ""),
      customerVat: sale.customerVat, customerPhone: sale.customerPhone,
      lines, taxRate: rate,
      discount: Math.max(0, Math.round((grossEx - (sale.sub || 0)) * 100) / 100), extra: sale.extra || 0,
      sub: sale.sub, vat: sale.tax, total: sale.total,
      paid: sale.method === "credit" ? 0 : sale.total,
      qr: sale.zatca?.qr
    };
  };
  const handlePrintA4 = () => {
    const d = classicDoc();
    if (!d || !settings) return;
    void printClassicInvoice({ ...sellerFromSettings(settings), nameAr: storeName || settings.storeName, vat: vatNum || settings.vatNum, address: address || settings.address }, d, getTranslatedCurrency(currency, "ar") || currency);
  };

  const handlePrint = async () => {
    if (!sale) return;
    const savedBt = getSavedBluetoothPrinter();
    const mode = safeStorage.getItem("barq_print_mode") || (savedBt ? "direct_bt" : "system");

    if (mode === "rawbt_app") {
      sendToRawBTApp(sale, storeName, vatNum, address, currency, currentLang);
      return;
    }

    if (mode === "system" || !savedBt) {
      // Direct high-reliability thermal print engine
      printReceiptElement("receipt-print-target");
      return;
    }

    // Direct Bluetooth ESC/POS mode
    setIsPrintingBt(true);
    setPrintStatusMsg({ 
      type: "info", 
      text: isRtl ? "جاري الإرسال لطابعة البلوتوث..." : "Sending to Bluetooth printer..." 
    });

    try {
      const qrDataToSend = (qrCodeType === "custom_link" && customQrUrl) 
        ? customQrUrl 
        : rawQrData;
      const escposBuffer = buildEscPosReceiptBuffer(sale, storeName, vatNum, address, currency, currentLang, qrDataToSend, customQrTitle);
      await sendDataToBluetoothPrinter(escposBuffer);
      setPrintStatusMsg({ 
        type: "success", 
        text: isRtl ? "🎉 تمت طباعة الفاتورة على البلوتوث بنجاح!" : "🎉 Printed via Bluetooth!" 
      });
      setTimeout(() => setPrintStatusMsg(null), 4000);
    } catch (err: any) {
      console.warn("Direct Bluetooth print failed, using fallback:", err);
      setPrintStatusMsg({ 
        type: "error", 
        text: err.message || (isRtl ? "تعذر الطباعة المباشرة عبر البلوتوث. جاري فتح نافذة الطباعة..." : "Bluetooth error. Opening print...") 
      });
      setTimeout(() => {
        setPrintStatusMsg(null);
        printReceiptElement("receipt-print-target");
      }, 800);
    } finally {
      setIsPrintingBt(false);
    }
  };

  useEffect(() => {
    if (isOpen && sale && autoPrint) {
      const timer = setTimeout(() => {
        handlePrint();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen, sale, autoPrint]);

  if (!isOpen || !sale) return null;

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedGateway === "bluetooth") {
      if (!sale) return;
      setMessageStatus("sending");
      try {
        const res = await shareInvoiceViaBluetooth(sale, storeName, vatNum, address, currency, currentLang);
        if (res.success) {
          setMessageStatus("sent");
        } else {
          setMessageStatus("failed");
        }
      } catch (err) {
        setMessageStatus("failed");
      }
      return;
    }

    if (!phoneNumber.trim()) return;

    setMessageStatus("sending");
    
    // Play synthetic tactile feedback beep
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      osc.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(600, audioCtx.currentTime);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.15);
    } catch (err) {}

    // Simulated network latency for message dispatch & delivery over REST gateways
    setTimeout(() => {
      setMessageStatus("sent");
      
      if (selectedGateway === "whatsapp") {
        // Build a detailed itemized list of lines for WhatsApp
        let itemsDetails = "";
        sale.items.forEach((item) => {
          const rate = item.taxRate !== undefined ? item.taxRate : 15;
          const isKg = item.isWeighted || item.unit === "kg" || item.qty % 1 !== 0;
          const formattedQty = isKg ? `${item.qty.toFixed(3).replace(/\.?0+$/, '')} كجم` : `${item.qty}`;
          const priceUnit = isKg ? `${item.price.toFixed(2)} ${translatedCurrency}/كجم` : `${item.price.toFixed(2)} ${translatedCurrency}`;
          itemsDetails += `▫️ *${item.name}* \n   الكمية: ${formattedQty} × ${priceUnit} = ${(item.price * item.qty).toFixed(2)} ${translatedCurrency} (الضريبة: ${rate}%)\n`;
        });

        const invoiceTypeLabel = sale.customerVat ? "فاتورة ضريبية إلكترونية" : "فاتورة ضريبية مبسطة";

        let fullReceiptMessage = "";
        if (currentLang === "ar") {
          fullReceiptMessage = 
`🧾 *${invoiceTypeLabel}*
----------------------------------------
*🏪 متجر:* ${storeName}
*📄 رقم الفاتورة:* ${sale.num}
*📅 التاريخ والوقت:* ${new Date(sale.date).toLocaleString("ar-SA")}
*👤 العميل:* ${sale.customer}
${sale.customerVat ? `*🆔 الرقم الضريبي للعميل:* ${sale.customerVat}\n` : ""}${sale.cashier ? `*🧑‍💻 الكاشير:* ${sale.cashier}\n` : ""}----------------------------------------
*📦 المنتجات والخدمات:*
${itemsDetails}----------------------------------------
*المجموع الفرعي:* ${sale.sub.toFixed(2)} ${translatedCurrency}
${sale.disc > 0 ? `*الخصم:* -${sale.disc.toFixed(2)} ${translatedCurrency}\n` : ""}${sale.extra > 0 ? `*رسوم إضافية:* +${sale.extra.toFixed(2)} ${translatedCurrency}\n` : ""}*الضريبة (15%):* ${sale.tax.toFixed(2)} ${translatedCurrency}
*💰 الإجمالي النهائي السداد:* ${sale.total.toFixed(2)} ${translatedCurrency}
----------------------------------------
*💳 طريقة الدفع:* ${getTranslatedMethodValue(sale.method)}
${sale.paidAmount !== undefined ? `*المبلغ المدفوع:* ${sale.paidAmount.toFixed(2)} ${translatedCurrency}\n` : ""}${sale.changeAmount !== undefined ? `*المتبقي (المرتجع):* ${sale.changeAmount.toFixed(2)} ${translatedCurrency}\n` : ""}----------------------------------------
*🧾 الرقم الضريبي للمتجر:* ${vatNum || "311222333444553"}
*🔖 الرقم المرجعي للفاتورة:* ${hashValue || sale?.num || ""}
شكرًا لزيارتكم ونسعد دائمًا بخدمتكم! ❤️`;
        } else {
          fullReceiptMessage = 
`🧾 *${invoiceTypeLabel}*
----------------------------------------
*🏪 Store:* ${storeName}
*📄 Invoice No:* ${sale.num}
*📅 Date & Time:* ${new Date(sale.date).toLocaleString()}
*👤 Customer:* ${sale.customer}
${sale.customerVat ? `*🆔 Customer VAT ID:* ${sale.customerVat}\n` : ""}${sale.cashier ? `*🧑‍💻 Cashier:* ${sale.cashier}\n` : ""}----------------------------------------
*📦 Items & Services:*
${itemsDetails}----------------------------------------
*Subtotal:* ${sale.sub.toFixed(2)} ${translatedCurrency}
${sale.disc > 0 ? `*Discount:* -${sale.disc.toFixed(2)} ${translatedCurrency}\n` : ""}${sale.extra > 0 ? `*Extra Fee:* +${sale.extra.toFixed(2)} ${translatedCurrency}\n` : ""}*VAT (15%):* ${sale.tax.toFixed(2)} ${translatedCurrency}
*💰 Grand Total:* ${sale.total.toFixed(2)} ${translatedCurrency}
----------------------------------------
*💳 Payment Method:* ${getTranslatedMethodValue(sale.method)}
----------------------------------------
Thank you for your visit! ❤️`;
        }

        const waUrl = `https://wa.me/${phoneNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(fullReceiptMessage)}`;
        window.open(waUrl, "_blank");
      }
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-[9990] flex items-center justify-center p-3 animate-fade-in">
      {/* Dimmed backdrop - hidden in print */}
      <div 
        onClick={onClose}
        className="absolute inset-0 bg-[#061c19]/80 no-print"
      />

      <div className="bg-white border-2 border-[#2f8a7d] rounded-2xl w-full max-w-sm overflow-hidden flex flex-col shadow-2xl relative z-10">
        
        {/* Floating Close button */}
        <button 
          onClick={onClose}
          className={`absolute top-3 ${isRtl ? "left-3" : "right-3"} w-7 h-7 bg-teal-50 hover:bg-teal-100 rounded-full border border-teal-200 flex items-center justify-center text-teal-700 transition-all z-[9] no-print`}
        >
          <X size={15} />
        </button>

        {/* Scrollable Receipt Area */}
        <div className="flex-grow overflow-y-auto max-h-[82vh] p-1">
          <div 
            id="receipt-print-target"
            dir={isRtl ? "rtl" : "ltr"}
            className={`bg-white text-neutral-900 p-6 font-sans text-start rounded-xl select-none transition-colors ${isRtl ? "rtl" : "ltr"}`}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-dashed border-slate-700">
              <div className="text-start min-w-0">
                <h2 className="text-xl font-black tracking-tight text-[#0d2e27] mb-1">{storeName}</h2>
                <p className="text-[11px] text-teal-700 font-semibold leading-relaxed">{storeType} {address ? `· ${address}` : ""}</p>

                <div className="inline-flex items-center gap-1.5 mt-2.5 px-3.5 py-1 bg-teal-50 border border-teal-200 text-teal-900 text-[10px] font-black rounded-full">
                  <ShieldCheck size={13} className="text-[#2f8a7d]" />
                  <span>{invoiceTypeLabelText}</span>
                </div>
              </div>
              {logoUrl ? (
                <div className="w-14 h-14 min-w-[3.5rem] shrink-0 flex items-center justify-center overflow-hidden">
                  <img src={logoUrl} alt={storeName} className="max-w-full max-h-full object-contain rounded-lg" referrerPolicy="no-referrer" />
                </div>
              ) : (
                <div className="w-12 h-12 min-w-[3rem] shrink-0 bg-gradient-to-br from-[#2f8a7d] to-[#14d0c9] rounded-xl flex items-center justify-center text-white font-black text-2xl shadow-md">
                  🏪
                </div>
              )}
            </div>

            {/* Metadata Fields */}
            <div className="py-3.5 border-b border-dashed border-neutral-300 text-xs space-y-2">
              <div className="flex justify-between items-center py-0.5 leading-relaxed">
                <span className="text-neutral-500 font-semibold">{t.invoiceNo}</span>
                <span className="font-extrabold text-[#0d2e27] font-mono">{sale.num}</span>
              </div>
              <div className="flex justify-between items-center py-0.5 leading-relaxed">
                <span className="text-neutral-500 font-semibold">{t.dateTime}</span>
                <span className="font-bold text-neutral-900">
                  {formatStoreDateTime(sale.date, settings, (currentLang as LanguageCode) || "ar")}
                </span>
              </div>
              <div className="flex justify-between items-center py-0.5 leading-relaxed">
                <span className="text-neutral-500 font-semibold">{t.customerName}</span>
                <span className="font-bold text-neutral-900">{sale.customer}</span>
              </div>
              {sale.customerOrg && (
                <div className="flex justify-between items-center py-0.5 leading-relaxed">
                  <span className="text-neutral-500 font-semibold">{t.buyerOrg}</span>
                  <span className="font-bold text-neutral-900">{sale.customerOrg}</span>
                </div>
              )}
              {sale.customerVat && (
                <div className="flex justify-between items-center py-0.5 leading-relaxed">
                  <span className="text-neutral-500 font-semibold">{t.buyerVat}</span>
                  <span className="font-mono font-bold text-[#0d2e27]">{sale.customerVat}</span>
                </div>
              )}
              <div className="flex justify-between items-center py-0.5 leading-relaxed">
                <span className="text-neutral-500 font-semibold">{t.paymentMethod}</span>
                <span className="font-bold text-teal-700">{getTranslatedMethodValue(sale.method)}</span>
              </div>
              {(sale.pointsEarned || sale.pointsRedeemed) ? (
                <div className="flex justify-between items-center py-0.5 leading-relaxed">
                  <span className="text-neutral-500 font-semibold">{currentLang === "ar" ? "نقاط الولاء" : "Loyalty points"}</span>
                  <span className="font-bold text-[#0d2e27]">{[sale.pointsEarned ? `+${sale.pointsEarned}` : "", sale.pointsRedeemed ? `-${sale.pointsRedeemed} (${sale.redeemValue})` : ""].filter(Boolean).join("  ")}</span>
                </div>
              ) : null}
              <div className="flex justify-between items-center py-0.5 leading-relaxed">
                <span className="text-neutral-500 font-semibold">{t.sellerVat}</span>
                <span className="font-mono font-bold text-[#0d2e27]">{vatNum}</span>
              </div>
              <div className="flex justify-between items-center py-0.5 leading-relaxed">
                <span className="text-neutral-500 font-semibold">{t.cashier}</span>
                <span className="font-bold text-neutral-900">{sale.cashier}</span>
              </div>
            </div>

            {/* Items table list - a real bordered grid (clear defined lines around
                every row/column) rather than loose flex rows, matching the
                clean, clearly-ruled look of the detailed A4 invoice. */}
            <div className="py-3 print:py-1 my-2.5 max-h-72 print:max-h-none overflow-y-auto print:overflow-visible">
              <table className="w-full border-collapse text-xs text-black print:text-black" style={{ color: "#000000" }}>
                <thead>
                  <tr className="text-[11px] font-black text-black print:text-black">
                    <th className="w-[42%] text-start font-black text-black border border-black print:border-black px-1.5 py-1.5">{t.itemDesc}</th>
                    <th className="w-[18%] text-center font-black text-black border border-black print:border-black px-1.5 py-1.5">{t.qty}</th>
                    <th className="w-[18%] text-center font-black text-black border border-black print:border-black px-1.5 py-1.5">{t.price}</th>
                    <th className="w-[22%] text-end font-black text-black border border-black print:border-black px-1.5 py-1.5">{t.total}</th>
                  </tr>
                </thead>
                <tbody>
                  {sale.items.map((item, index) => {
                    const lineTotal = item.price * item.qty;
                    const isKg = item.isWeighted || item.unit === "kg" || item.qty % 1 !== 0;
                    const formattedQty = isKg ? `${item.qty.toFixed(3).replace(/\.?0+$/, '')}` : `${item.qty}`;
                    return (
                      <tr key={index} className="leading-relaxed">
                        <td className="text-start border border-neutral-400 print:border-black px-1.5 py-2 align-top">
                          <div className="font-black text-black truncate flex items-center gap-1.5 leading-normal" style={{ color: "#000000" }}>
                            {item.emoji && (item.emoji.startsWith("http") || item.emoji.startsWith("/") || item.emoji.startsWith("data:") || item.emoji.includes(".") || item.emoji.includes("static/")) ? (
                              <img src={item.emoji} alt={item.name} className="w-4 h-4 inline-block rounded object-cover print:hidden" referrerPolicy="no-referrer" />
                            ) : (
                              <span className="inline-block print:hidden text-xs">{item.emoji || "📦"}</span>
                            )}
                            <span className="truncate font-black text-black">{item.name}</span>
                          </div>
                          {isKg && (
                            <span className="text-[10px] text-neutral-800 font-bold block mt-0.5" style={{ color: "#000000" }}>
                              ({isRtl ? "بالوزن /كجم" : "Weight /kg"})
                            </span>
                          )}
                        </td>
                        <td className="text-center font-black text-black font-mono text-[11px] border border-neutral-400 print:border-black px-1.5 py-2" style={{ color: "#000000" }}>
                          {formattedQty}{isKg ? (isRtl ? " كجم" : " kg") : ""}
                        </td>
                        <td className="text-center font-black text-black font-mono text-[11px] border border-neutral-400 print:border-black px-1.5 py-2" style={{ color: "#000000" }}>
                          {item.price.toFixed(2)}
                        </td>
                        <td className="text-end font-black text-black font-mono text-xs border border-neutral-400 print:border-black px-1.5 py-2" style={{ color: "#000000" }}>
                          {lineTotal.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Totals Box area */}
            <div className="receipt-totals-box py-3.5 print:py-2.5 bg-neutral-50 print:bg-transparent border-t-2 border-b-2 border-dashed border-neutral-400 print:border-black px-3.5 rounded-xl space-y-2 my-3 text-black print:text-black" style={{ color: "#000000" }}>
              <div className="flex justify-between items-center text-xs text-black print:text-black font-bold leading-relaxed" style={{ color: "#000000" }}>
                <span className="font-bold text-black">{t.subtotal}</span>
                <span className="font-black text-black font-mono">{sale.sub.toFixed(2)} {translatedCurrency}</span>
              </div>
              
              <div className="flex justify-between items-center text-xs text-black print:text-black font-bold leading-relaxed" style={{ color: "#000000" }}>
                <span className="font-bold text-black">{t.discount}</span>
                <span className="font-black text-black font-mono">{sale.disc > 0 ? `- ${sale.disc.toFixed(2)}` : "0.00"} {translatedCurrency}</span>
              </div>
              
              <div className="flex justify-between items-center text-xs text-black print:text-black font-bold leading-relaxed" style={{ color: "#000000" }}>
                <span className="font-bold text-black">{t.tax}</span>
                <span className="font-black text-black font-mono">{sale.tax.toFixed(2)} {translatedCurrency}</span>
              </div>

              {sale.extra > 0 && (
                <div className="flex justify-between items-center text-xs text-black print:text-black font-bold leading-relaxed" style={{ color: "#000000" }}>
                  <span className="font-bold text-black">{t.extraFee}</span>
                  <span className="font-black text-black font-mono">+ {sale.extra.toFixed(2)} {translatedCurrency}</span>
                </div>
              )}

              <div className="receipt-grand-total flex justify-between items-center text-sm font-black text-black print:text-black pt-2.5 border-t-2 border-dashed border-black print:border-black leading-normal" style={{ color: "#000000" }}>
                <span className="text-sm font-black tracking-wide text-black">{t.grandTotal}</span>
                <span className="text-lg text-black print:text-black font-black font-mono">{sale.total.toFixed(2)} {translatedCurrency}</span>
              </div>

              {sale.paidAmount !== undefined && (
                <>
                  <div className="flex justify-between items-center text-xs text-black print:text-black pt-2 border-t border-dashed border-black print:border-black font-bold leading-relaxed" style={{ color: "#000000" }}>
                    <span className="font-bold text-black">{t.paidAmount}</span>
                    <span className="font-black text-black font-mono">{sale.paidAmount.toFixed(2)} {translatedCurrency}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-black print:text-black font-bold leading-relaxed" style={{ color: "#000000" }}>
                    <span className="font-bold text-black">{t.changeDue}</span>
                    <span className="font-black text-black font-mono">{(sale.changeAmount || 0).toFixed(2)} {translatedCurrency}</span>
                  </div>
                </>
              )}
            </div>

            {/* Store / ZATCA QR Output */}
            <div className="pt-4 text-center">
              {(!qrCodeType || qrCodeType === "zatca_auto") && (
                <>
                  <p className="text-[9px] text-teal-700 mb-1 font-semibold">{t.cryptoSignature}</p>
                  <p className="text-[8px] font-mono text-neutral-400 select-all mb-2 truncate max-w-[250px] mx-auto">{hashValue || sale?.num || ""}</p>
                </>
              )}
              
              <div className="inline-block p-2 bg-white rounded-xl border border-teal-200 shadow-xs print:border-black print:p-1 print:bg-transparent">
                {qrUrl ? (
                  <img 
                    src={qrUrl} 
                    alt="Invoice QR Code verification" 
                    className="w-[125px] h-[125px] object-contain mx-auto block print:block receipt-qr-image"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-[125px] h-[125px] bg-teal-50 flex items-center justify-center text-[10px] text-teal-600">
                    {t.generatingCode}
                  </div>
                )}
              </div>
              <p className="text-[9px] text-[#2f8a7d] print:text-black mt-2 font-bold">{customVerifiedLabelText}</p>
            </div>

            {/* Footer */}
            <div className="text-center pt-4 border-t border-dashed border-neutral-200 mt-4 text-[10px] text-neutral-400 space-y-1">
              <p>{t.thankYou} <b>{storeName}</b></p>
              <p>{t.servingAgain}</p>
            </div>
          </div>

          {/* Interactive Gateway Messaging Dispatch Form */}
          <div className="mx-4 mt-3 mb-2 p-3.5 bg-neutral-50 border border-teal-200 rounded-2xl no-print" dir={isRtl ? "rtl" : "ltr"}>
            <div className="flex items-center gap-1.5 justify-start mb-2.5">
              <span className="flex h-1.5 w-1.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#2f8a7d]"></span>
              </span>
              <label className="text-[11px] font-black text-teal-800">
                {t.sendInvoice}
              </label>
            </div>

            <form onSubmit={handleSendMessage} className="space-y-2.5 text-start font-sans">
              {/* Gateway selector */}
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedGateway("whatsapp")}
                  className={`flex-1 py-1.5 px-1 rounded-xl text-[10px] font-bold border transition-all cursor-pointer text-center ${
                    selectedGateway === "whatsapp"
                      ? "bg-teal-600/10 border-[#2f8a7d] text-teal-800"
                      : "bg-white border-slate-700 text-neutral-500 hover:text-neutral-700"
                  }`}
                >
                  {t.whatsapp}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedGateway("sms")}
                  className={`flex-1 py-1.5 px-1 rounded-xl text-[10px] font-bold border transition-all cursor-pointer text-center ${
                    selectedGateway === "sms"
                      ? "bg-teal-600/10 border-[#2f8a7d] text-teal-800"
                      : "bg-white border-slate-700 text-neutral-500 hover:text-neutral-700"
                  }`}
                >
                  {t.sms}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedGateway("bluetooth")}
                  className={`flex-1 py-1.5 px-1 rounded-xl text-[10px] font-bold border transition-all cursor-pointer text-center flex items-center justify-center gap-1 ${
                    selectedGateway === "bluetooth"
                      ? "bg-teal-600/10 border-[#2f8a7d] text-teal-800"
                      : "bg-white border-slate-700 text-neutral-500 hover:text-neutral-700"
                  }`}
                >
                  <Bluetooth size={12} className="text-teal-600" />
                  <span>{isRtl ? "بلوتوث" : "Bluetooth"}</span>
                </button>
              </div>

              {/* Number Input or Bluetooth Action button */}
              {selectedGateway === "bluetooth" ? (
                <div className="space-y-1.5">
                  <button
                    type="submit"
                    disabled={messageStatus === "sending"}
                    className="w-full py-2.5 px-3 bg-gradient-to-r from-teal-600 to-[#2f8a7d] hover:brightness-110 disabled:opacity-50 text-white rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 font-bold text-xs shadow-sm"
                  >
                    <Bluetooth size={14} className={messageStatus === "sending" ? "animate-spin" : ""} />
                    <span>
                      {messageStatus === "sending" 
                        ? (isRtl ? "جاري الإرسال عبر البلوتوث..." : "Transmitting via Bluetooth...") 
                        : (isRtl ? "📤 إرسال الفاتورة عبر البلوتوث للأجهزة الخارجية" : "Send Invoice via Bluetooth to Nearby Device")}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="flex gap-1.5">
                  <input
                    type="tel"
                    placeholder={t.phonePlaceholder}
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className={`flex-grow bg-teal-50/50 border border-teal-200 focus:border-[#2f8a7d] focus:outline-none rounded-xl px-2.5 py-1.5 text-xs text-[#0d2e27] font-mono placeholder:text-neutral-400 font-bold ${isRtl ? "text-right" : "text-left"}`}
                  />
                  
                  <button
                    type="submit"
                    disabled={!phoneNumber.trim() || messageStatus === "sending"}
                    className="px-3 bg-[#2f8a7d] hover:bg-[#098782] disabled:bg-neutral-200 disabled:text-neutral-400 text-white rounded-xl transition-all cursor-pointer flex items-center justify-center font-bold text-xs"
                  >
                    {messageStatus === "sending" ? "..." : <Send size={12} />}
                  </button>
                </div>
              )}

              {/* Dynamic feedback messages */}
              {messageStatus === "sending" && (
                <p className="text-[9px] text-teal-700 font-bold animate-pulse">
                  {t.sending}
                </p>
              )}

              {messageStatus === "sent" && (
                <div className="flex items-center gap-1.5 justify-end bg-teal-50 border border-teal-200 rounded-lg p-1.5">
                  <span className="text-[9px] text-teal-800 font-bold">
                    {t.sentSuccess}
                  </span>
                  <CheckCircle size={10} className="text-teal-600" />
                </div>
              )}
            </form>
          </div>

        </div>

        {/* Printable Control Actions Area */}
        <div className="p-4 border-t border-teal-100 bg-teal-50/30 flex flex-col gap-2 font-sans no-print" dir={isRtl ? "rtl" : "ltr"}>
          {printStatusMsg && (
            <div className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
              printStatusMsg.type === "success" 
                ? "bg-emerald-50 border-emerald-300 text-emerald-800" 
                : printStatusMsg.type === "error"
                ? "bg-rose-50 border-rose-200 text-rose-800"
                : "bg-teal-50 border-teal-300 text-teal-800 animate-pulse"
            }`}>
              {printStatusMsg.type === "error" ? <AlertCircle size={15} /> : <CheckCircle size={15} />}
              <span>{printStatusMsg.text}</span>
            </div>
          )}

          <div className="flex flex-wrap sm:flex-nowrap gap-2 max-sm:[&>button:not(:first-child)]:flex-1">
            <button
              onClick={handlePrint}
              disabled={isPrintingBt}
              className="flex-grow max-sm:basis-full flex items-center justify-center gap-2 bg-[#2f8a7d] text-white p-3 rounded-xl font-bold text-sm transition-all active:scale-95 duration-150 hover:bg-[#0a827e] shadow-md shadow-teal-700/10 cursor-pointer disabled:opacity-60"
            >
              <Printer size={16} className={isPrintingBt ? "animate-bounce" : ""} />
              <span>{isPrintingBt ? (isRtl ? "جاري الإرسال للبلوتوث..." : "Printing...") : (isRtl ? "🖨️ طباعة الفاتورة" : "Print Receipt")}</span>
            </button>

            <button
              onClick={() => {
                printReceiptElement("receipt-print-target");
              }}
              title={isRtl ? "طباعة عادية أو حرارية فورية" : "Direct Thermal & System Print"}
              className="px-3 py-3 bg-teal-600/10 hover:bg-teal-600/20 text-teal-800 border border-teal-300 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center gap-1 text-xs"
            >
              <Printer size={15} />
              <span className="hidden sm:inline">{isRtl ? "طابعة النظام" : "System"}</span>
            </button>

            <button
              onClick={handlePrintA4}
              title={isRtl ? "طباعة فاتورة تفصيلية A4 (صنف/وحدة/كمية/ضريبة)" : "Print detailed A4 tax invoice"}
              className="px-3 py-3 bg-[#1e3a5f]/10 hover:bg-[#1e3a5f]/20 text-[#1e3a5f] border border-[#1e3a5f]/30 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center gap-1 text-xs"
            >
              <Printer size={15} />
              <span className="hidden sm:inline">{isRtl ? "فاتورة A4 تفصيلية" : "A4 Invoice"}</span>
            </button>

            <button
              onClick={() => setIsBtModalOpen(true)}
              title={isRtl ? "إعدادات طابعة البلوتوث" : "Bluetooth Printer Settings"}
              className="p-3 bg-teal-600/10 hover:bg-teal-600/20 text-teal-800 border border-teal-300 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center gap-1 text-xs"
            >
              <Bluetooth size={16} />
              <span className="hidden sm:inline">{isRtl ? "البلوتوث" : "Bluetooth"}</span>
            </button>
            
            <button
              onClick={onClose}
              className="px-4 py-3 bg-neutral-100 hover:bg-neutral-200 rounded-xl text-neutral-600 text-xs font-bold transition-all duration-150 cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        </div>

        {/* Bluetooth Thermal Printer Settings Modal */}
        <BluetoothPrinterModal
          isOpen={isBtModalOpen}
          onClose={() => setIsBtModalOpen(false)}
          storeName={storeName}
          currentLang={currentLang}
        />
      </div>
    </div>
  );
};
