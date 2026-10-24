/**
 * scaleManager.ts - Real Enterprise Digital Weight Scale Integration Engine
 * Provides direct, continuous hardware communication with physical digital scales via:
 * 1. Web Serial API (USB / RS232 Serial COM ports: CAS, Toledo, Dibal, DIGI, Ohaus, Torrey, Rongta, etc.)
 * 2. Web Bluetooth API (BLE 0x181D & Serial-over-BLE UART)
 * 3. Barcode Embedded Scale Parsing (EAN-13 GS1 standard: 20-29 prefixes)
 * 4. Dual-mode support: Continuous weight stream + periodic inquiry polling (W\r\n / P\r\n) for scales in query mode.
 */

import { safeStorage } from "./storage";

export interface ScaleReading {
  weightKg: number;
  weightGrams: number;
  isStable: boolean;
  unit: "kg" | "g" | "lb";
  rawText?: string;
  source: "serial" | "bluetooth" | "barcode" | "manual";
  timestamp: number;
}

export type ScaleConnectionType = "none" | "serial_usb" | "bluetooth" | "hid_usb";

export interface ScaleConfig {
  connectionType: ScaleConnectionType;
  baudRate: number;
  protocol: "auto" | "cas" | "toledo" | "dibal" | "generic";
  inquiryMode?: "auto" | "continuous" | "query_w" | "query_p" | "disabled";
  autoAddOnStable: boolean;
  tareGrams: number;
  deviceName?: string;
}

type WeightCallback = (reading: ScaleReading) => void;
type StatusCallback = (connected: boolean, deviceName: string, error?: string) => void;

class DigitalScaleManager {
  private serialPort: any = null;
  private serialReader: any = null;
  private serialWriter: any = null;
  private isReadingSerial: boolean = false;
  private pollIntervalId: any = null;
  private lastDataReceivedTime: number = 0;

  private hidDevice: any = null;

  private btDevice: any = null;
  private btServer: any = null;
  private btCharacteristic: any = null;
  
  private isConnected: boolean = false;
  private activeDeviceName: string = "";
  private rawLogs: string[] = [];

  private currentReading: ScaleReading = {
    weightKg: 0,
    weightGrams: 0,
    isStable: false,
    unit: "kg",
    source: "manual",
    timestamp: Date.now()
  };

  private weightListeners: Set<WeightCallback> = new Set();
  private statusListeners: Set<StatusCallback> = new Set();

  private config: ScaleConfig = {
    connectionType: "none",
    baudRate: 9600,
    protocol: "auto",
    inquiryMode: "auto",
    autoAddOnStable: false,
    tareGrams: 0,
    deviceName: ""
  };

  constructor() {
    this.loadConfig();
    this.initHardwareEventListeners();
  }

  private loadConfig() {
    try {
      const saved = safeStorage.getItem("barq_scale_config");
      if (saved) {
        this.config = { ...this.config, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.warn("[ScaleManager] Failed to load config:", e);
    }
  }

  public saveConfig(newConfig: Partial<ScaleConfig>) {
    this.config = { ...this.config, ...newConfig };
    safeStorage.setItem("barq_scale_config", JSON.stringify(this.config));
  }

  public getConfig(): ScaleConfig {
    return { ...this.config };
  }

  public getReading(): ScaleReading {
    return { ...this.currentReading };
  }

  public getIsConnected(): boolean {
    return this.isConnected;
  }

  public getActiveDeviceName(): string {
    return this.activeDeviceName;
  }

  public subscribeWeight(cb: WeightCallback): () => void {
    this.weightListeners.add(cb);
    cb(this.currentReading);
    return () => this.weightListeners.delete(cb);
  }

  public subscribeStatus(cb: StatusCallback): () => void {
    this.statusListeners.add(cb);
    cb(this.isConnected, this.activeDeviceName);
    return () => this.statusListeners.delete(cb);
  }

  private notifyWeight(reading: ScaleReading) {
    this.currentReading = reading;
    this.weightListeners.forEach(cb => {
      try {
        cb(reading);
      } catch (err) {
        console.error("[ScaleManager] Weight listener error:", err);
      }
    });
  }

  private notifyStatus(connected: boolean, name: string, error?: string) {
    this.isConnected = connected;
    this.activeDeviceName = name;
    this.statusListeners.forEach(cb => {
      try {
        cb(connected, name, error);
      } catch (err) {
        console.error("[ScaleManager] Status listener error:", err);
      }
    });
  }

  /**
   * Listen to browser serial connect/disconnect events (e.g. user plugs USB cable into computer)
   */
  private initHardwareEventListeners() {
    if (typeof navigator !== "undefined" && "serial" in navigator) {
      try {
        (navigator as any).serial.addEventListener("connect", () => {
          console.log("[ScaleManager] Physical USB Serial device plugged into computer, attempting connection...");
          this.tryAutoReconnectSerial();
        });
        (navigator as any).serial.addEventListener("disconnect", () => {
          console.warn("[ScaleManager] Physical USB Serial device unplugged.");
          this.disconnect();
        });
      } catch (e) {
        // Ignored if event listener unsupported
      }
    }
  }

  public isSerialSupported(): boolean {
    return typeof navigator !== "undefined" && "serial" in navigator;
  }

  public isHidSupported(): boolean {
    return typeof navigator !== "undefined" && "hid" in navigator;
  }

  public isBluetoothSupported(): boolean {
    return typeof navigator !== "undefined" && "bluetooth" in navigator;
  }

  public getRawLogs(): string[] {
    return [...this.rawLogs];
  }

  public clearRawLogs() {
    this.rawLogs = [];
  }

  private logRaw(entry: string) {
    const time = new Date().toLocaleTimeString("ar-SA", { hour12: false });
    this.rawLogs.unshift(`[${time}] ${entry}`);
    if (this.rawLogs.length > 30) {
      this.rawLogs.pop();
    }
  }

  /**
   * Get list of already authorized Serial COM ports
   */
  public async getKnownSerialPorts(): Promise<any[]> {
    if (!this.isSerialSupported()) return [];
    try {
      const serial = (navigator as any).serial;
      return await serial.getPorts();
    } catch {
      return [];
    }
  }

  /**
   * Connect to physical digital scale via Web Serial (USB / COM cable)
   */
  public async connectSerial(baudRate?: number): Promise<{ success: boolean; message: string }> {
    if (!this.isSerialSupported()) {
      return {
        success: false,
        message: "منفذ الاتصال التسلسلي (Web Serial API) غير مدعوم في هذا المتصفح. يرجى استخدام متصفح Google Chrome أو Microsoft Edge."
      };
    }

    try {
      await this.disconnect();

      const serial = (navigator as any).serial;
      const effectiveBaud = baudRate || this.config.baudRate || 9600;

      // Prompt user to select their scale COM/USB port from browser native popup
      const port = await serial.requestPort();
      if (!port) {
        return { 
          success: false, 
          message: "لم يتم اختيار أي منفذ ميزان. انقر على اسم المنفذ في القائمة المنسدلة أعلى المتصفح ثم اضغط Connect." 
        };
      }

      await port.open({
        baudRate: effectiveBaud,
        dataBits: 8,
        stopBits: 1,
        parity: "none",
        flowControl: "none"
      });

      this.serialPort = port;
      this.isReadingSerial = true;
      this.saveConfig({ connectionType: "serial_usb", baudRate: effectiveBaud });
      this.activeDeviceName = `ميزان إلكتروني (USB/COM - ${effectiveBaud} Baud)`;
      this.notifyStatus(true, this.activeDeviceName);
      this.logRaw(`تم فتح المنفذ التسلسلي بنجاح على سرعة ${effectiveBaud} baud.`);

      // Start continuous background reader loop
      this.startSerialReadLoop();

      // Start query/polling loop for inquiry-mode scales (CAS, Toledo, Dibal)
      this.startInquiryPolling();

      return {
        success: true,
        message: "تم ربط الميزان الإلكتروني الفعلي بنجاح! يتم الآن استشعار الوزن وقراءته لحظياً."
      };
    } catch (err: any) {
      console.error("[ScaleManager] Serial connection failed:", err);
      let msg = "";
      const isIframe = typeof window !== "undefined" && window.self !== window.top;

      if (err.name === "NotFoundError") {
        msg = "تم إغلاق نافذة اختيار منفذ الميزان دون تحديد جهاز. عند الضغط على 'ربط USB'، ستظهر نافذة من المتصفح في أعلى الشاشة: انقر بالفأرة فوق اسم الجهاز أولاً ليصبح مظللاً، ثم اضغط 'اتصال / Connect'. إذا كانت القائمة فارغة، فقد يحتاج كابل الـ USB إلى تثبيت تعريف CH340.";
      } else if (err.name === "SecurityError" || err.name === "NotAllowedError") {
        if (isIframe) {
          msg = "أنت تتصفح النظام حالياً من داخل إطار المعاينة (iFrame). متصفح Google Chrome يحظر المنافذ التسلسلية وكابلات الـ USB أمنياً من داخل الإطارات حتى لو كانت الأذونات كلها مفعلة! اضغط على زر 'فتح البرنامج في نافذة مستقلة ↗️' للاتصال فوراً بالميزان.";
        } else {
          msg = "إذن الوصول للمنافذ التسلسلية محظور في المتصفح. إذا كانت الإعدادات لديك مضبوطة على (Ask / السؤال)، فتأكد من الضغط على زر 'سماح / Allow' عندما يسألك المتصفح في النافذة المنبثقة أعلى الشاشة، أو افتح الرابط في نافذة مستقلة.";
        }
      } else if (err.message && err.message.toLowerCase().includes("failed to open")) {
        msg = "المنفذ مستخدم حالياً من برنامج كاشير آخر أو تم فصل الكابل. يرجى إغلاق أي برنامج ميزان آخر أو إعادة إدخال كابل الـ USB في مدخل آخر.";
      } else {
        msg = `تعذر الاتصال بالميزان: ${err.message || err}`;
      }
      this.logRaw(`خطأ في الاتصال: ${msg}`);
      this.notifyStatus(false, "", msg);
      return { success: false, message: msg };
    }
  }

  /**
   * Connect to Modern Direct USB Scales via WebHID API (zero driver required: CAS USB, Dymo, Brecknell, Toledo)
   */
  public async connectHid(): Promise<{ success: boolean; message: string }> {
    if (!this.isHidSupported()) {
      return {
        success: false,
        message: "خاصية WebHID غير مدعومة في هذا المتصفح. يرجى استخدام متصفح Chrome أو Edge."
      };
    }

    try {
      await this.disconnect();
      const hid = (navigator as any).hid;

      // Single call to avoid user gesture invalidation
      const devices = await hid.requestDevice({
        filters: []
      });

      if (!devices || devices.length === 0) {
        return { 
          success: false, 
          message: "لم يتم اختيار أي جهاز ميزان USB. يرجى اختيار جهازك من القائمة المنبثقة أعلى المتصفح." 
        };
      }

      const device = devices[0];
      if (!device.opened) {
        await device.open();
      }

      this.hidDevice = device;
      const devName = device.productName || "ميزان USB مباشر (HID)";
      this.activeDeviceName = devName;
      this.saveConfig({ connectionType: "hid_usb", deviceName: devName });
      this.notifyStatus(true, devName);
      this.logRaw(`تم الاتصال بميزان USB HID: ${devName}`);

      device.addEventListener("inputreport", (event: any) => {
        this.handleHidInputReport(event);
      });

      return {
        success: true,
        message: `تم ربط ميزان الـ USB المباشر (${devName}) بنجاح!`
      };
    } catch (err: any) {
      console.error("[ScaleManager] HID connection error:", err);
      const msg = err.name === "NotFoundError"
        ? "تم إلغاء اختيار ميزان USB من القائمة المنبثقة أعلى المتصفح."
        : `فشل الاتصال بميزان USB: ${err.message || err}`;
      this.logRaw(`خطأ HID: ${msg}`);
      this.notifyStatus(false, "", msg);
      return { success: false, message: msg };
    }
  }

  /**
   * Handle WebHID raw data reports according to USB POS Scale Standard (Usage Page 0x8D)
   */
  private handleHidInputReport(event: any) {
    const { data } = event;
    if (!data || data.byteLength < 4) return;

    try {
      let statusByte = 0;
      let unitByte = 3;
      let exponent = -3;
      let rawWeight = 0;

      if (data.byteLength >= 6) {
        statusByte = data.getUint8(1);
        unitByte = data.getUint8(2);
        exponent = data.getInt8(3);
        rawWeight = data.getInt16(4, true);
      } else {
        statusByte = data.getUint8(0);
        unitByte = data.getUint8(1);
        exponent = data.getInt8(2);
        rawWeight = data.getInt16(3, true);
      }

      const isStable = statusByte === 4 || statusByte === 2;
      let weightKg = rawWeight * Math.pow(10, exponent);

      // Convert to KG if needed
      if (unitByte === 2) {
        // Grams
        weightKg = weightKg / 1000;
      } else if (unitByte === 12) {
        // Pounds
        weightKg = weightKg * 0.45359237;
      } else if (unitByte === 11) {
        // Ounces
        weightKg = weightKg * 0.0283495;
      }

      weightKg = Math.max(0, Number(weightKg.toFixed(3)));
      const weightGrams = Math.round(weightKg * 1000);

      const reading: ScaleReading = {
        weightKg,
        weightGrams,
        isStable,
        unit: "kg",
        source: "serial",
        rawText: `HID Raw: ${rawWeight} Exp: ${exponent} Status: ${statusByte}`,
        timestamp: Date.now()
      };

      this.logRaw(`HID قراءة: ${weightKg.toFixed(3)} كجم (${isStable ? "مستقر" : "حركة"})`);
      this.notifyWeight(reading);
    } catch (e) {
      console.warn("[ScaleManager] Error parsing HID scale report:", e);
    }
  }

  /**
   * Auto-reconnect to already paired Serial port if available (no popup required!)
   */
  public async tryAutoReconnectSerial(): Promise<boolean> {
    if (!this.isSerialSupported()) return false;
    if (this.isConnected && this.serialPort) return true;

    try {
      const serial = (navigator as any).serial;
      const ports = await serial.getPorts();
      if (ports && ports.length > 0) {
        const port = ports[0];
        const effectiveBaud = this.config.baudRate || 9600;

        await port.open({
          baudRate: effectiveBaud,
          dataBits: 8,
          stopBits: 1,
          parity: "none",
          flowControl: "none"
        });

        this.serialPort = port;
        this.isReadingSerial = true;
        this.activeDeviceName = `ميزان إلكتروني مقترن مسبقاً (${effectiveBaud} Baud)`;
        this.notifyStatus(true, this.activeDeviceName);
        this.logRaw(`تم استعادة الاتصال التلقائي بالمنفذ التسلسلي المقترن (${effectiveBaud} Baud).`);
        
        this.startSerialReadLoop();
        this.startInquiryPolling();
        return true;
      }
    } catch (e) {
      console.warn("[ScaleManager] Auto-reconnect serial skipped:", e);
    }
    return false;
  }

  /**
   * Inquiry Polling Loop:
   * Only polls if no continuous weight stream is currently flowing.
   * This prevents collision with scales operating in Continuous Output mode!
   */
  private startInquiryPolling() {
    if (this.pollIntervalId) {
      clearInterval(this.pollIntervalId);
    }

    // If inquiry mode is explicitly disabled or continuous, don't poll
    if (this.config.inquiryMode === "disabled" || this.config.inquiryMode === "continuous") {
      return;
    }

    this.pollIntervalId = setInterval(async () => {
      if (!this.isReadingSerial || !this.serialPort || !this.serialPort.writable) return;

      // If data was received in the last 1000ms, scale is already streaming continuously!
      if (Date.now() - this.lastDataReceivedTime < 1000) {
        return;
      }

      try {
        const writer = this.serialPort.writable.getWriter();
        const encoder = new TextEncoder();
        const inquiryCmd = this.config.inquiryMode === "query_p" ? "P\r\n" : "W\r\n";
        await writer.write(encoder.encode(inquiryCmd));
        writer.releaseLock();
      } catch (_) {
        // Stream may be busy writing or locked
      }
    }, 400);
  }

  private stopInquiryPolling() {
    if (this.pollIntervalId) {
      clearInterval(this.pollIntervalId);
      this.pollIntervalId = null;
    }
  }

  /**
   * Continuous background reader loop for Serial port
   */
  private async startSerialReadLoop() {
    let accumulated = "";

    try {
      while (this.isReadingSerial && this.serialPort && this.serialPort.readable) {
        const textDecoder = new TextDecoderStream();
        const readableClosed = this.serialPort.readable.pipeTo(textDecoder.writable);
        const reader = textDecoder.readable.getReader();
        this.serialReader = reader;

        try {
          while (this.isReadingSerial) {
            const { value, done } = await reader.read();
            if (done) break;
            if (value) {
              accumulated += value;
              // Scales send weight lines terminated by \r or \n or ETX (0x03)
              if (accumulated.includes("\n") || accumulated.includes("\r") || accumulated.includes("\x03")) {
                const chunks = accumulated.split(/[\r\n\x03\x02]+/);
                accumulated = chunks.pop() || "";

                for (const chunk of chunks) {
                  const trimmed = chunk.trim();
                  if (trimmed.length > 0) {
                    this.parseScaleRawString(trimmed, "serial");
                  }
                }
              }
            }
          }
        } catch (readErr: any) {
          console.warn("[ScaleManager] Serial inner loop interrupted:", readErr);
        } finally {
          try {
            reader.releaseLock();
          } catch (_) {}
        }
      }
    } catch (streamErr: any) {
      console.warn("[ScaleManager] Serial stream error:", streamErr);
      if (this.isConnected) {
        this.notifyStatus(false, "", "انقطع الاتصال بالميزان الإلكتروني.");
      }
    }
  }

  /**
   * Universal Scale Protocol Parser
   * Parses weights accurately from:
   * - CAS (PD-II, SW, ER-Plus): "ST,GS,+  1.250kg", "US,GS,+  1.250kg"
   * - Toledo (Viva, 8217): "=01.250", "  1.250 kg", "STX 01250 ETX"
   * - Digi & Dibal: "WN 01.250 kg", "W: 1.250kg"
   * - Rongta & Generic ASCII: "1.250kg", "+0.450", "WEIGHT: 0.750 KG"
   */
  public parseScaleRawString(raw: string, source: "serial" | "bluetooth" | "barcode" | "manual" = "serial"): ScaleReading | null {
    if (!raw) return null;

    // Remove non-printable control characters except minus, plus, dot, letters, digits
    const clean = raw.replace(/[^\x20-\x7E]/g, " ").trim();
    if (!clean) return null;

    let isStable = false;
    let weightKg = 0;
    let unit: "kg" | "g" | "lb" = "kg";

    // 1. Stability Check
    // "ST" = Stable, "US" = Unstable, "SD" = Stable, "S " = Stable
    if (/^(ST|SD|S\b|STABLE)/i.test(clean) || clean.includes("ST,") || clean.includes("ST ")) {
      isStable = true;
    } else if (/^(US|U\b|D\b|MOTION|UNSTABLE)/i.test(clean) || clean.includes("US,") || clean.includes("US ")) {
      isStable = false;
    } else {
      // Default to stable if no motion flags present
      isStable = true;
    }

    // 2. Unit Detection
    if (/lb/i.test(clean)) {
      unit = "lb";
    } else if (/\bg\b|gram/i.test(clean) && !/kg/i.test(clean)) {
      unit = "g";
    } else {
      unit = "kg";
    }

    // 3. Extract Weight Number (handles negative weights, decimals, and leading zeroes)
    // Matches numbers with optional sign and decimals: +  1.250, 01.250, -0.050, 450
    const match = clean.match(/([+-]?\s*\d+(?:\.\d+)?)/);
    if (match) {
      const cleanNumStr = match[1].replace(/\s+/g, "");
      const parsedNum = parseFloat(cleanNumStr);
      if (!isNaN(parsedNum)) {
        if (unit === "g") {
          weightKg = parsedNum / 1000;
        } else if (unit === "lb") {
          weightKg = parsedNum * 0.45359237;
        } else {
          weightKg = parsedNum;
        }
      }
    }

    // Safeguard bounds: typical retail scales measure 0 to 150 kg
    weightKg = Number(Math.max(0, weightKg).toFixed(3));
    const weightGrams = Math.round(weightKg * 1000);

    const reading: ScaleReading = {
      weightKg,
      weightGrams,
      isStable,
      unit,
      rawText: clean,
      source,
      timestamp: Date.now()
    };

    this.lastDataReceivedTime = Date.now();
    this.logRaw(`قراءة واردة: "${clean}" ⬅️ الوزن: ${weightKg.toFixed(3)} كجم (${isStable ? "مستقر" : "حركة"})`);
    this.notifyWeight(reading);
    return reading;
  }

  /**
   * Connect to Bluetooth digital scale (BLE 0x181D or Serial-over-BLE)
   */
  public async connectBluetooth(): Promise<{ success: boolean; message: string }> {
    if (!this.isBluetoothSupported()) {
      return {
        success: false,
        message: "خاصية البلوتوث (Web Bluetooth API) غير مدعومة في هذا المتصفح. استخدم متصفح Chrome أو Edge."
      };
    }

    try {
      await this.disconnect();
      const bt = (navigator as any).bluetooth;

      this.btDevice = await bt.requestDevice({
        filters: [
          { services: ["weight_scale"] },
          { namePrefix: "Scale" },
          { namePrefix: "SCALE" },
          { namePrefix: "CAS" },
          { namePrefix: "Toledo" },
          { namePrefix: "BT" },
          { namePrefix: "BLE" }
        ],
        optionalServices: [
          "weight_scale",
          0x181D,
          0x1800,
          0x180A,
          "0000181d-0000-1000-8000-00805f9b34fb",
          "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
          "0000fff0-0000-1000-8000-00805f9b34fb"
        ]
      });

      if (!this.btDevice) {
        return { success: false, message: "لم يتم اختيار أي ميزان بلوتوث." };
      }

      this.activeDeviceName = this.btDevice.name || "ميزان بلوتوث";

      this.btDevice.addEventListener("gattserverdisconnected", () => {
        console.warn("[ScaleManager] Bluetooth scale disconnected.");
        this.notifyStatus(false, "", "انقطع اتصال ميزان البلوتوث.");
      });

      this.btServer = await this.btDevice.gatt.connect();

      let service: any = null;
      try {
        service = await this.btServer.getPrimaryService("weight_scale");
      } catch (e) {
        try {
          service = await this.btServer.getPrimaryService("6e400001-b5a3-f393-e0a9-e50e24dcca9e");
        } catch (e2) {
          service = await this.btServer.getPrimaryService("0000fff0-0000-1000-8000-00805f9b34fb");
        }
      }

      if (!service) {
        return { success: false, message: "لم يتم العثور على خدمة بث الوزن في ميزان البلوتوث." };
      }

      let char: any = null;
      try {
        char = await service.getCharacteristic("weight_measurement");
      } catch (e) {
        const characteristics = await service.getCharacteristics();
        char = characteristics.find((c: any) => c.properties.notify || c.properties.indicate || c.properties.read);
      }

      if (!char) {
        return { success: false, message: "لم يتم العثور على قناة قراءة الوزن في هذا الميزان." };
      }

      this.btCharacteristic = char;
      await this.btCharacteristic.startNotifications();
      this.btCharacteristic.addEventListener("characteristicvaluechanged", (event: any) => {
        this.parseBluetoothScaleData(event.target.value);
      });

      this.saveConfig({ connectionType: "bluetooth", deviceName: this.activeDeviceName });
      this.notifyStatus(true, this.activeDeviceName);

      return {
        success: true,
        message: `تم ربط ميزان البلوتوث (${this.activeDeviceName}) بنجاح!`
      };
    } catch (err: any) {
      console.error("[ScaleManager] Bluetooth scale error:", err);
      const msg = err.name === "NotFoundError"
        ? "تم إلغاء عملية البحث عن الميزان."
        : `فشل ربط ميزان البلوتوث: ${err.message || err}`;
      this.notifyStatus(false, "", msg);
      return { success: false, message: msg };
    }
  }

  private parseBluetoothScaleData(dataView: DataView) {
    if (!dataView || dataView.byteLength === 0) return;

    try {
      if (dataView.byteLength >= 3) {
        const flags = dataView.getUint8(0);
        const isImperial = (flags & 0x01) !== 0;
        const rawWeight = dataView.getUint16(1, true);
        
        let kg = rawWeight * 0.005;
        if (isImperial) {
          kg = (rawWeight * 0.01) * 0.45359237;
        }

        if (kg >= 0 && kg < 500) {
          const reading: ScaleReading = {
            weightKg: Number(kg.toFixed(3)),
            weightGrams: Math.round(kg * 1000),
            isStable: true,
            unit: "kg",
            source: "bluetooth",
            timestamp: Date.now()
          };
          this.notifyWeight(reading);
          return;
        }
      }

      const decoder = new TextDecoder("utf-8");
      const text = decoder.decode(dataView.buffer);
      if (text && text.trim().length > 0) {
        this.parseScaleRawString(text.trim(), "bluetooth");
      }
    } catch (e) {
      console.warn("[ScaleManager] Error parsing BLE scale packet:", e);
    }
  }

  /**
   * Send Zero command to physical scale
   */
  public async sendZeroCommand(): Promise<boolean> {
    return await this.sendScaleCommand("Z\r\n");
  }

  /**
   * Send Tare command to physical scale
   */
  public async sendTareCommand(): Promise<boolean> {
    return await this.sendScaleCommand("T\r\n");
  }

  public async sendScaleCommand(cmd: string): Promise<boolean> {
    try {
      if (this.serialPort && this.serialPort.writable) {
        const encoder = new TextEncoder();
        const writer = this.serialPort.writable.getWriter();
        await writer.write(encoder.encode(cmd));
        writer.releaseLock();
        return true;
      }
    } catch (e) {
      console.warn("[ScaleManager] Failed to send scale command:", e);
    }
    return false;
  }

  /**
   * Disconnect any active hardware scale connection
   */
  public async disconnect(): Promise<void> {
    this.stopInquiryPolling();
    this.isReadingSerial = false;

    try {
      if (this.serialReader) {
        await this.serialReader.cancel().catch(() => {});
        this.serialReader = null;
      }
      if (this.serialPort) {
        await this.serialPort.close().catch(() => {});
        this.serialPort = null;
      }
      if (this.hidDevice) {
        await this.hidDevice.close().catch(() => {});
        this.hidDevice = null;
      }
      if (this.btCharacteristic) {
        await this.btCharacteristic.stopNotifications().catch(() => {});
        this.btCharacteristic = null;
      }
      if (this.btServer && this.btServer.connected) {
        this.btServer.disconnect();
      }
      this.btDevice = null;
      this.btServer = null;
    } catch (e) {
      console.warn("[ScaleManager] Error during disconnect:", e);
    } finally {
      this.notifyStatus(false, "");
    }
  }

  /**
   * Parse Electronic Scale Printed Barcodes (EAN-13 GS1 standard: 20-29 prefixes)
   */
  public parseScaleBarcode(barcode: string): {
    isScaleBarcode: boolean;
    prefix: string;
    pluCode: string;
    weightKg: number;
    price: number;
    type: "weight" | "price";
  } | null {
    if (!barcode) return null;
    const clean = barcode.trim().replace(/\D/g, "");
    if (clean.length !== 12 && clean.length !== 13) return null;

    const prefix = clean.substring(0, 2);
    if (!["20", "21", "22", "23", "24", "28", "29"].includes(prefix)) {
      return null;
    }

    const pluCode = clean.substring(2, 7);
    const valueStr = clean.substring(7, 12);
    const valueNum = parseInt(valueStr, 10);

    if (isNaN(valueNum)) return null;

    if (prefix === "20" || prefix === "21") {
      const weightKg = Number((valueNum / 1000).toFixed(3));
      return {
        isScaleBarcode: true,
        prefix,
        pluCode,
        weightKg,
        price: 0,
        type: "weight"
      };
    }

    const price = Number((valueNum / 100).toFixed(2));
    return {
      isScaleBarcode: true,
      prefix,
      pluCode,
      weightKg: 0,
      price,
      type: "price"
    };
  }

  /**
   * Calculate standard GS1 EAN-13 check digit according to GS1 international standard
   */
  public calculateEan13CheckDigit(twelveDigits: string): number {
    if (!twelveDigits || twelveDigits.length < 12) return 0;
    const str = twelveDigits.substring(0, 12);
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const digit = parseInt(str.charAt(i), 10);
      if (isNaN(digit)) return 0;
      sum += (i % 2 === 0) ? digit * 1 : digit * 3;
    }
    const remainder = sum % 10;
    return remainder === 0 ? 0 : 10 - remainder;
  }

  /**
   * Generate Full GS1-compliant 13-digit Weight Scale Barcode:
   * Format: 20 + 5-digit PLU + 5-digit Grams + 1-digit Checksum
   */
  public generateScaleBarcode(plu: string | number, weightKg: number): string {
    const cleanPlu = String(plu || "1").padStart(5, "0").slice(-5);
    const grams = Math.round(Math.max(0.001, weightKg) * 1000);
    const cleanWeight = String(grams).padStart(5, "0").slice(-5);
    const raw12 = `20${cleanPlu}${cleanWeight}`;
    const checkDigit = this.calculateEan13CheckDigit(raw12);
    return `${raw12}${checkDigit}`;
  }

  public setManualWeight(kg: number, isStable: boolean = true) {
    const clamped = Math.max(0, Number(kg.toFixed(3)));
    this.notifyWeight({
      weightKg: clamped,
      weightGrams: Math.round(clamped * 1000),
      isStable,
      unit: "kg",
      source: "manual",
      timestamp: Date.now()
    });
  }
}

export const scaleManager = new DigitalScaleManager();
