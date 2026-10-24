import { safeStorage } from "./storage";
import { Sale } from "../types";
import { getTranslatedCurrency } from "../translations";

// Known Bluetooth Thermal Printer & Serial Device Service UUIDs
export const BLUETOOTH_PRINTER_SERVICES = [
  // Common POS / Thermal Printer Services
  "000018f0-0000-1000-8000-00805f9b34fb",
  "0000e003-0000-1000-8000-00805f9b34fb",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455", // ISSC Transparent Serial
  "00001101-0000-1000-8000-00805f9b34fb", // Serial Port Profile (SPP)
  "0000ff00-0000-1000-8000-00805f9b34fb",
  "0000af00-0000-1000-8000-00805f9b34fb",
  "0000ae00-0000-1000-8000-00805f9b34fb",
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2", // Nordic UART
  "6e400001-b5a3-f393-e0a9-e50e24dcca9e", // Nordic UART v2
  "0000feee-0000-1000-8000-00805f9b34fb",
  "0000fee7-0000-1000-8000-00805f9b34fb",
  "0000fee0-0000-1000-8000-00805f9b34fb",
  "0000fee1-0000-1000-8000-00805f9b34fb",
  "0000fff0-0000-1000-8000-00805f9b34fb",
  "0000ffd0-0000-1000-8000-00805f9b34fb",
  "0000ffe0-0000-1000-8000-00805f9b34fb",
  "00001800-0000-1000-8000-00805f9b34fb", // Generic Access
  "00001801-0000-1000-8000-00805f9b34fb", // Generic Attribute
  "0000180a-0000-1000-8000-00805f9b34fb", // Device Information
  "000018f1-0000-1000-8000-00805f9b34fb"
];

export interface SavedBluetoothDevice {
  id: string;
  name: string;
  type?: "printer" | "external_device" | "pos_terminal";
  connectedAt?: string;
  isGattConnected?: boolean;
}

let activeGattDevice: any = null;
let activeCharacteristic: any = null;

/**
 * Check if Web Bluetooth API is supported on current browser / WebView
 */
export function isBluetoothSupported(): boolean {
  return typeof window !== "undefined" && typeof (navigator as any).bluetooth !== "undefined";
}

/**
 * Check if the active GATT device is currently connected
 */
export function isGattDeviceConnected(): boolean {
  try {
    return !!(activeGattDevice && activeGattDevice.gatt && activeGattDevice.gatt.connected);
  } catch (e) {
    return false;
  }
}

/**
 * Get active GATT device reference
 */
export function getActiveGattDevice(): any {
  return activeGattDevice;
}

/**
 * Get saved Bluetooth printer device from storage
 */
export function getSavedBluetoothPrinter(): SavedBluetoothDevice | null {
  try {
    const data = safeStorage.getItem("barq_bt_printer");
    if (!data) return null;
    const parsed = JSON.parse(data);
    return {
      ...parsed,
      isGattConnected: isGattDeviceConnected()
    };
  } catch (e) {
    return null;
  }
}

/**
 * Save Bluetooth printer details to storage
 */
export function saveBluetoothPrinter(device: SavedBluetoothDevice | null): void {
  if (device) {
    safeStorage.setItem("barq_bt_printer", JSON.stringify(device));
  } else {
    safeStorage.removeItem("barq_bt_printer");
    if (activeGattDevice && activeGattDevice.gatt && activeGattDevice.gatt.connected) {
      try {
        activeGattDevice.gatt.disconnect();
      } catch (_) {}
    }
    activeGattDevice = null;
    activeCharacteristic = null;
  }
}

/**
 * Check if running inside an embedded iframe (where permissions policy may restrict Web Bluetooth)
 */
export function isRunningInIframe(): boolean {
  try {
    return typeof window !== "undefined" && window.self !== window.top;
  } catch (e) {
    return true;
  }
}

/**
 * Dynamically check and request Bluetooth / Nearby Devices permissions
 */
export async function checkAndRequestBluetoothPermissions(): Promise<{ granted: boolean; reason?: string }> {
  // Check navigator.permissions query if available
  if (typeof navigator !== "undefined" && (navigator as any).permissions && (navigator as any).permissions.query) {
    try {
      const status = await (navigator as any).permissions.query({ name: "bluetooth" as any });
      if (status && status.state === "denied") {
        return { 
          granted: false, 
          reason: "تم حظر إذن البلوتوث من إعدادات المتصفح. يرجى تفعيل إذن البلوتوث للموقع." 
        };
      }
    } catch (e) {
      // Browser might not support querying 'bluetooth' permission type
    }
  }

  // Check Capacitor / Cordova Runtime Permissions Plugin if running inside native Android app
  const w = window as any;
  if (w.Capacitor && w.Capacitor.Plugins) {
    const permPlugin = w.Capacitor.Plugins.Permissions || w.Capacitor.Plugins.AndroidPermissions;
    if (permPlugin && typeof permPlugin.requestPermission === "function") {
      try {
        await permPlugin.requestPermission({ name: "android.permission.BLUETOOTH_CONNECT" });
        await permPlugin.requestPermission({ name: "android.permission.BLUETOOTH_SCAN" });
        await permPlugin.requestPermission({ name: "android.permission.ACCESS_FINE_LOCATION" });
      } catch (e) {
        console.warn("Capacitor dynamic permission request caught:", e);
      }
    }
  }

  return { granted: true };
}

/**
 * Scan for and connect to any Bluetooth thermal printer or external device
 */
export async function scanAndConnectBluetoothPrinter(
  deviceType: "printer" | "external_device" = "printer"
): Promise<SavedBluetoothDevice> {
  // Check runtime permissions first
  await checkAndRequestBluetoothPermissions();

  if (!isBluetoothSupported()) {
    throw new Error("البلوتوث المباشر (Web Bluetooth) غير متوفر في هذا المتصفح. إذا كنت تستخدم تطبيق Windows أو هاتف Android، يمكنك استخدام نمط تطبيق الطباعة (RawBT) أو طباعة النظام المباشرة.");
  }

  const bluetooth = (navigator as any).bluetooth;

  try {
    // Request device through standard Web Bluetooth dialog
    let device: any = null;
    try {
      device = await bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: BLUETOOTH_PRINTER_SERVICES
      });
    } catch (reqErr: any) {
      if (
        reqErr.name === "SecurityError" || 
        reqErr.message?.includes("permissions policy") || 
        reqErr.message?.includes("disallowed by permissions policy")
      ) {
        throw reqErr;
      }

      // Fallback with standard prefixes
      device = await bluetooth.requestDevice({
        filters: [
          { namePrefix: "POS" },
          { namePrefix: "RP" },
          { namePrefix: "Printer" },
          { namePrefix: "MPT" },
          { namePrefix: "XP" },
          { namePrefix: "BT" },
          { namePrefix: "Barq" },
          { services: ["000018f0-0000-1000-8000-00805f9b34fb"] }
        ],
        optionalServices: BLUETOOTH_PRINTER_SERVICES
      });
    }

    if (!device) {
      throw new Error("لم يتم اختيار أي جهاز بلوتوث من النافذة.");
    }

    activeGattDevice = device;

    // Actively connect to GATT server to verify connection is genuinely live
    let isConnected = false;
    try {
      if (device.gatt) {
        const gatt = await device.gatt.connect();
        isConnected = !!(gatt && gatt.connected);
      }
    } catch (gattErr: any) {
      console.warn("GATT direct connection attempt warn:", gattErr);
      // Even if GATT direct handshake needs retry, device was paired
    }

    const savedDev: SavedBluetoothDevice = {
      id: device.id,
      name: device.name || (deviceType === "printer" ? "طابعة حرارية بلوتوث (POS Printer)" : "جهاز بلوتوث خارجي (External Device)"),
      type: deviceType,
      connectedAt: new Date().toISOString(),
      isGattConnected: isConnected
    };

    saveBluetoothPrinter(savedDev);

    // Listen for disconnect events to clean up active state
    if (device.addEventListener) {
      device.addEventListener("gattserverdisconnected", () => {
        console.log("Bluetooth device disconnected:", device.name);
        activeCharacteristic = null;
      });
    }

    return savedDev;
  } catch (err: any) {
    console.error("Bluetooth Scan/Connect Error:", err);
    if (
      err.name === "SecurityError" || 
      err.message?.includes("permissions policy") || 
      err.message?.includes("disallowed by permissions policy")
    ) {
      throw new Error("تم تقييد البلوتوث بواسطة سياسة الأمان داخل نافذة المعاينة. في تطبيق الويندوز أو الأندرويد، أو عند استخدام خيار RawBT أو طباعة النظام، ستعمل الطباعة فوراً.");
    }
    if (err.name === "NotFoundError" || err.message?.includes("User cancelled") || err.message?.includes("User cancelled the requestDevice() chooser")) {
      throw new Error("تم إلغاء نافذة اختيار جهاز البلوتوث أو لم يتم اختيار طابعة.");
    }
    throw new Error(err.message || "فشل الاتصال بجهاز البلوتوث. تأكد من تشغيل البلوتوث والطابعة وجعلها مرئية.");
  }
}

/**
 * Get active Bluetooth characteristic for writing binary ESC/POS data or text
 */
async function getOrConnectCharacteristic(): Promise<any> {
  if (activeCharacteristic && activeGattDevice && activeGattDevice.gatt && activeGattDevice.gatt.connected) {
    return activeCharacteristic;
  }

  if (!isBluetoothSupported()) {
    throw new Error("البلوتوث غير مدعوم على هذا النظام.");
  }

  const saved = getSavedBluetoothPrinter();
  const bluetooth = (navigator as any).bluetooth;

  if (!activeGattDevice) {
    activeGattDevice = await bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: BLUETOOTH_PRINTER_SERVICES
    });
  }

  if (!activeGattDevice) {
    throw new Error("يرجى اختيار جهاز أو طابعة البلوتوث أولاً من الإعدادات.");
  }

  let gatt = activeGattDevice.gatt;
  if (!gatt.connected) {
    gatt = await activeGattDevice.gatt.connect();
  }

  // Retrieve primary services
  let services: any[] = [];
  try {
    services = await gatt.getPrimaryServices();
  } catch (srvErr) {
    console.warn("Could not get all primary services, trying standard UUIDs...", srvErr);
    for (const uuid of BLUETOOTH_PRINTER_SERVICES) {
      try {
        const s = await gatt.getPrimaryService(uuid);
        if (s) services.push(s);
      } catch (e) {}
    }
  }

  if (!services || services.length === 0) {
    throw new Error("لم يتم العثور على خدمات بيانات البلوتوث في الجهاز المقترن.");
  }

  for (const service of services) {
    try {
      const characteristics = await service.getCharacteristics();
      for (const char of characteristics) {
        if (char.properties.write || char.properties.writeWithoutResponse || char.properties.authenticatedSignedWrites) {
          activeCharacteristic = char;
          return activeCharacteristic;
        }
      }
    } catch (e) {
      console.warn("Could not get characteristics for service:", service, e);
    }
  }

  throw new Error("لم يتم العثور على قناة إرسال بيانات (Write Characteristic) في الجهاز المقترن.");
}

/**
 * Send raw binary array to Bluetooth printer in chunks
 */
export async function sendDataToBluetoothPrinter(uint8Data: Uint8Array): Promise<boolean> {
  const char = await getOrConnectCharacteristic();
  const CHUNK_SIZE = 512;

  for (let offset = 0; offset < uint8Data.length; offset += CHUNK_SIZE) {
    const chunk = uint8Data.slice(offset, offset + CHUNK_SIZE);
    if (char.properties.writeWithoutResponse) {
      await char.writeValueWithoutResponse(chunk);
    } else {
      await char.writeValue(chunk);
    }
    // Small delay between chunks to prevent buffer overflow on slow thermal printers
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  return true;
}

/**
 * Format receipt text to ESC/POS bytes
 */
export function buildEscPosReceiptBuffer(
  sale: Sale,
  storeName: string,
  vatNum: string,
  address: string,
  currency: string,
  currentLang: string = "ar",
  qrData?: string,
  qrTitle?: string
): Uint8Array {
  const encoder = new TextEncoder();
  const bytes: number[] = [];

  const push = (...data: number[]) => bytes.push(...data);
  const pushText = (str: string) => {
    const encoded = encoder.encode(str);
    for (let i = 0; i < encoded.length; i++) {
      bytes.push(encoded[i]);
    }
  };

  // 1. Initialize ESC/POS
  push(0x1B, 0x40); // ESC @ (Reset)

  // 2. Header (Center Alignment, Double Size)
  push(0x1B, 0x61, 0x01); // Center
  push(0x1D, 0x21, 0x11); // Double width & height
  push(0x1B, 0x45, 0x01); // Bold ON
  pushText(`${storeName}\n`);
  
  push(0x1D, 0x21, 0x00); // Normal size
  push(0x1B, 0x45, 0x00); // Bold OFF
  if (address) pushText(`${address}\n`);
  if (vatNum) pushText(`الرقم الضريبي: ${vatNum}\n`);
  pushText("================================\n");

  // 3. Invoice Type & Metadata
  const isTaxInvoice = !!sale.customerVat;
  pushText(isTaxInvoice ? "فاتورة ضريبية إلكترونية\n" : "فاتورة ضريبية مبسطة\n");
  pushText(`رقم الفاتورة: ${sale.num}\n`);
  pushText(`التاريخ: ${new Date(sale.date).toLocaleString("ar-SA")}\n`);
  if (sale.customer) pushText(`العميل: ${sale.customer}\n`);
  if (sale.cashier) pushText(`الكاشير: ${sale.cashier}\n`);
  pushText("--------------------------------\n");

  // 4. Items Table (Left alignment for readability with explicit unit price)
  push(0x1B, 0x61, 0x00); // Align Left
  pushText("المنتج           الكمية    السعر   الإجمالي\n");
  pushText("--------------------------------\n");

  sale.items.forEach((item) => {
    const unitPrice = item.price.toFixed(2);
    const itemTotal = (item.price * item.qty).toFixed(2);
    const isKg = item.isWeighted || item.unit === "kg" || item.qty % 1 !== 0;
    const formattedQty = isKg ? `${item.qty.toFixed(3).replace(/\.?0+$/, '')}kg` : `x${item.qty}`;
    
    // Print product name on first line
    pushText(`${item.name}\n`);
    // Print Qty, Unit Price, Total on second line aligned cleanly
    const detailLine = `   ${formattedQty.padEnd(8)} ${unitPrice.padStart(8)} ${itemTotal.padStart(9)}\n`;
    pushText(detailLine);
  });

  pushText("--------------------------------\n");

  // 5. Totals (Center & Right alignment with high contrast)
  push(0x1B, 0x61, 0x02); // Align Right
  const curr = getTranslatedCurrency(currency, currentLang as any);
  pushText(`المجموع الفرعي (Subtotal): ${sale.sub.toFixed(2)} ${curr}\n`);
  if (sale.disc > 0) pushText(`الخصم (Discount): -${sale.disc.toFixed(2)} ${curr}\n`);
  if (sale.extra > 0) pushText(`رسوم إضافية (Extra): +${sale.extra.toFixed(2)} ${curr}\n`);
  pushText(`الضريبة (VAT): ${sale.tax.toFixed(2)} ${curr}\n`);
  pushText("================================\n");
  
  // Grand Total in Large Double-Size Bold Font & Center Alignment
  push(0x1B, 0x61, 0x01); // Center
  push(0x1D, 0x21, 0x11); // Double width & Double height
  push(0x1B, 0x45, 0x01); // Bold ON
  pushText(`TOTAL: ${sale.total.toFixed(2)} ${curr}\n`);
  pushText(`الإجمالي: ${sale.total.toFixed(2)}\n`);
  
  push(0x1D, 0x21, 0x00); // Normal size
  push(0x1B, 0x45, 0x00); // Bold OFF
  push(0x1B, 0x61, 0x02); // Align Right
  pushText("================================\n");

  if (sale.paidAmount !== undefined) {
    pushText(`المدفوع (Paid): ${sale.paidAmount.toFixed(2)} ${curr}\n`);
    pushText(`المتبقي (Change): ${(sale.changeAmount || 0).toFixed(2)} ${curr}\n`);
    pushText("--------------------------------\n");
  }

  // 6. QR Code (Standard ESC/POS GS ( k commands)
  if (qrData && !qrData.startsWith("data:image")) {
    try {
      push(0x1B, 0x61, 0x01); // Center
      if (qrTitle) {
        pushText(`${qrTitle}\n`);
      } else {
        pushText("رمز التحقق QR Code\n");
      }
      
      const qrBytes = encoder.encode(qrData);
      const len = qrBytes.length + 3;
      const pL = len % 256;
      const pH = Math.floor(len / 256);

      // Model 2
      push(0x1D, 0x28, 0x6B, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00);
      // Module size (5 dots)
      push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x43, 0x05);
      // Error correction level (M)
      push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x45, 0x31);
      // Store data
      push(0x1D, 0x28, 0x6B, pL, pH, 0x31, 0x50, 0x30);
      for (let i = 0; i < qrBytes.length; i++) {
        push(qrBytes[i]);
      }
      // Print QR
      push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x51, 0x30);
      pushText("\n");
    } catch (e) {
      console.warn("ESC/POS QR code push failed:", e);
    }
  }

  // 7. Footer (Center alignment)
  push(0x1B, 0x61, 0x01); // Center
  pushText(`شكراً لتسوقكم من ${storeName}\n`);
  pushText("Thank you for your visit!\n");
  pushText("برق كاشير - نظام الفوترة الإلكترونية\n");
  
  // 8. Critical: Generous Paper Feed so the Total & Footer clear the cutter blade
  pushText("\n\n\n\n\n\n"); // 6 blank lines feed
  push(0x1B, 0x64, 0x05); // ESC d 5 (Feed 5 lines)

  // 9. Full Cut command
  push(0x1D, 0x56, 0x42, 0x00); // GS V B 0 (Cut paper after feed)

  return new Uint8Array(bytes);
}

/**
 * Send print request to Android RawBT App via URL Intent if Bluetooth GATT fails or app preference
 */
export function sendToRawBTApp(
  sale: Sale,
  storeName: string,
  vatNum: string,
  address: string,
  currency: string,
  currentLang: string = "ar",
  qrData?: string,
  qrTitle?: string
): void {
  const buffer = buildEscPosReceiptBuffer(sale, storeName, vatNum, address, currency, currentLang, qrData, qrTitle);
  
  // Base64 encode the ESC/POS binary data
  let binary = "";
  for (let i = 0; i < buffer.byteLength; i++) {
    binary += String.fromCharCode(buffer[i]);
  }
  const base64Data = btoa(binary);

  // RawBT Intent URL scheme for Android
  const rawbtUrl = `rawbt:base64,${base64Data}`;
  
  window.location.href = rawbtUrl;
}

/**
 * Test Print over Bluetooth
 */
export async function sendBluetoothTestPrint(storeName: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const bytes: number[] = [];

  const push = (...data: number[]) => bytes.push(...data);
  const pushText = (str: string) => {
    const encoded = encoder.encode(str);
    for (let i = 0; i < encoded.length; i++) {
      bytes.push(encoded[i]);
    }
  };

  push(0x1B, 0x40); // Reset
  push(0x1B, 0x61, 0x01); // Center
  push(0x1D, 0x21, 0x11); // Double size
  pushText("⚡ برق كاشير ⚡\n");
  push(0x1D, 0x21, 0x00); // Normal
  pushText(`متجر: ${storeName || "برق كاشير"}\n`);
  pushText("اختبار طابعة البلوتوث الحرارية\n");
  pushText(`التاريخ: ${new Date().toLocaleString("ar-SA")}\n`);
  pushText("--------------------------------\n");
  pushText("✓ الاتصال بالطابعة البلوتوث يعمل بنجاح!\n");
  pushText("--------------------------------\n\n\n");
  push(0x1D, 0x56, 0x42, 0x03); // Feed & Cut

  return await sendDataToBluetoothPrinter(new Uint8Array(bytes));
}

/**
 * Format complete invoice text for external dispatch
 */
export function formatInvoicePlainText(
  sale: Sale,
  storeName: string,
  vatNum: string,
  address: string,
  currency: string,
  currentLang: string = "ar"
): string {
  const isRtl = currentLang === "ar";
  const curr = getTranslatedCurrency(currency, currentLang as any);
  const itemsText = sale.items
    .map((item) => `▪ ${item.name} | ${item.qty} × ${item.price.toFixed(2)} ${curr} = ${(item.qty * item.price).toFixed(2)} ${curr}`)
    .join("\n");

  return [
    `🧾 ${isRtl ? "فاتورة إلكترونية معتمدة" : "E-Invoice Receipt"} - ${storeName}`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `${isRtl ? "رقم الفاتورة" : "Invoice No"}: ${sale.num}`,
    `${isRtl ? "التاريخ" : "Date"}: ${new Date(sale.date).toLocaleString(isRtl ? "ar-SA" : "en-US")}`,
    `${isRtl ? "العميل" : "Customer"}: ${sale.customer || (isRtl ? "عميل نقدي" : "Cash Customer")}`,
    sale.customerVat ? `${isRtl ? "الرقم الضريبي للعميل" : "Customer VAT"}: ${sale.customerVat}` : "",
    sale.cashier ? `${isRtl ? "الكاشير" : "Cashier"}: ${sale.cashier}` : "",
    `━━━━━━━━━━━━━━━━━━━━`,
    `${isRtl ? "المنتجات" : "Items"}:`,
    itemsText,
    `━━━━━━━━━━━━━━━━━━━━`,
    `${isRtl ? "المجموع الفرعي" : "Subtotal"}: ${sale.sub.toFixed(2)} ${curr}`,
    sale.disc > 0 ? `${isRtl ? "الخصم" : "Discount"}: -${sale.disc.toFixed(2)} ${curr}` : "",
    `${isRtl ? "ضريبة القيمة المضافة (15%)" : "VAT (15%)"}: ${sale.tax.toFixed(2)} ${curr}`,
    `💰 ${isRtl ? "الإجمالي النهائي" : "Grand Total"}: ${sale.total.toFixed(2)} ${curr}`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `${isRtl ? "الرقم الضريبي للمتجر" : "Store VAT"}: ${vatNum || "311222333444553"}`,
    `${isRtl ? "شكرًا لتسوقكم!" : "Thank you for your visit!"}`
  ].filter(Boolean).join("\n");
}

/**
 * Share invoice to nearby external Bluetooth devices, phones, or tablets
 */
export async function shareInvoiceViaBluetooth(
  sale: Sale,
  storeName: string,
  vatNum: string,
  address: string,
  currency: string,
  currentLang: string = "ar"
): Promise<{ success: boolean; method: "gatt_device" | "web_share" | "clipboard"; message: string }> {
  const isRtl = currentLang === "ar";
  const invoiceText = formatInvoicePlainText(sale, storeName, vatNum, address, currency, currentLang);

  // 1. Check if we have an active paired Bluetooth device with GATT write channel
  if (activeCharacteristic && activeGattDevice && activeGattDevice.gatt?.connected) {
    try {
      const encoder = new TextEncoder();
      const encoded = encoder.encode(invoiceText + "\n\n");
      await sendDataToBluetoothPrinter(encoded);
      return {
        success: true,
        method: "gatt_device",
        message: isRtl 
          ? `✓ تم إرسال الفاتورة مباشرة لجهاز البلوتوث المقترن: ${activeGattDevice.name || "جهاز بلوتوث"}` 
          : `✓ Invoice sent directly to Bluetooth device: ${activeGattDevice.name}`
      };
    } catch (gattErr) {
      console.warn("Direct Bluetooth GATT transmit failed, trying system share:", gattErr);
    }
  }

  // 2. Use Native Web Share / Bluetooth File & Nearby Share
  if (typeof navigator !== "undefined" && (navigator as any).share) {
    try {
      await (navigator as any).share({
        title: `${isRtl ? "فاتورة رقم" : "Invoice"} ${sale.num} - ${storeName}`,
        text: invoiceText
      });
      return {
        success: true,
        method: "web_share",
        message: isRtl 
          ? "✓ تم فتح نافذة الإرسال عبر البلوتوث والأجهزة المجاورة بنجاح." 
          : "✓ Bluetooth & Nearby Share dialog opened successfully."
      };
    } catch (shareErr: any) {
      if (shareErr.name === "AbortError") {
        return {
          success: false,
          method: "web_share",
          message: isRtl ? "تم إلغاء عملية الإرسال." : "Sharing was cancelled."
        };
      }
      console.warn("Web share failed:", shareErr);
    }
  }

  // 3. Fallback: Copy to clipboard with notice
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(invoiceText);
      return {
        success: true,
        method: "clipboard",
        message: isRtl 
          ? "📋 تم نسخ نص الفاتورة للحافظة لسهولة إرساله عبر البلوتوث لأي جهاز خارجي." 
          : "📋 Invoice copied to clipboard for easy Bluetooth sharing."
      };
    }
  } catch (clipErr) {}

  return {
    success: false,
    method: "clipboard",
    message: isRtl ? "تعذر إرسال الفاتورة عبر البلوتوث." : "Failed to share invoice via Bluetooth."
  };
}
