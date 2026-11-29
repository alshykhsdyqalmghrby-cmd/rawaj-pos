/**
 * scaleManager.ts - Real Enterprise Digital Weight Scale Integration Engine (FIXED v3)
 * Direct hardware communication with physical digital scales via:
 * 1. Web Serial API (USB / RS232: Avery Berkel, CAS, Toledo, Dibal, DIGI, Ohaus, Rongta ...)
 * 2. Web HID API (USB POS scales: Dymo, Brecknell, CAS USB ...)
 * 3. Web Bluetooth API (BLE 0x181D & Serial-over-BLE UART)
 * 4. Barcode embedded scale parsing (EAN-13 GS1: 20-29 prefixes)
 *
 * What was fixed in this version (compared to the uploaded file):
 *  - disconnect(): port.close() was called while the reader was still locked -> close failed silently
 *    and the NEXT connect failed with "Failed to open serial port". Now we await the read loop first.
 *  - getWriter() was called on every poll / command; overlapping calls threw "locked" and were swallowed.
 *    Now ONE persistent writer + a write queue.
 *  - Status codes like "S14" (sent by POS scales instead of a weight) were parsed as 14 kg. Now ignored safely.
 *  - Polling only every ~1s in query mode (skip-if-data-in-last-600ms logic). Now smart: detects real streaming
 *    (unsolicited lines) and otherwise polls every 250ms, rotating commands until the scale answers.
 *  - Frames without terminator were never parsed -> flush timer.
 *  - 8th bit is masked so parity-bit data never corrupts the text.
 *  - Auto-detect: if the selected profile gets no answer, other baud/parity profiles are tried automatically.
 *  - DTR/RTS asserted (many RS232 adapters need it).
 *  - requestPort()/requestDevice() are now called FIRST (browser needs the user click).
 *  - "serial disconnect" event disconnected the scale when ANY USB device was unplugged.
 *  - Raw log spam (every reading re-rendered the UI log) -> de-duplicated.
 *  - HID: listener leak on reconnect fixed; fault statuses ignored; stability codes corrected.
 *  - Bluetooth: ASCII data was parsed as binary weight; wrong buffer offset. Fixed.
 *  - parse: returns null when there is no number (previously fake 0 kg readings), Toledo reversed digits.
 *
 * NOTE: tareGrams stays in config only (the UI applies it) - the manager does not subtract it,
 * to avoid double subtraction.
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

export interface SerialProfile {
  id: string;
  name: string;
  baudRate: number;
  dataBits: 7 | 8;
  parity: "none" | "even" | "odd";
  stopBits: 1 | 2;
}

export const SCALE_PROFILES: SerialProfile[] = [
  { id: "avery_9600_8n1", name: "Avery Berkel IX Series (9600 - 8,N,1) [الافتراضي]", baudRate: 9600, dataBits: 8, parity: "none", stopBits: 1 },
  { id: "avery_9600_7e1", name: "Avery Berkel IX Series (9600 - 7,E,1)", baudRate: 9600, dataBits: 7, parity: "even", stopBits: 1 },
  { id: "avery_4800_7e1", name: "Avery Berkel IX (4800 - 7,E,1)", baudRate: 4800, dataBits: 7, parity: "even", stopBits: 1 },
  { id: "cas_toledo_9600", name: "CAS / Toledo / عام (9600 - 8,N,1)", baudRate: 9600, dataBits: 8, parity: "none", stopBits: 1 },
  { id: "rongta_9600", name: "Rongta RLS (9600 - 8,N,1)", baudRate: 9600, dataBits: 8, parity: "none", stopBits: 1 },
  { id: "rongta_19200", name: "Rongta RLS (19200 - 8,N,1)", baudRate: 19200, dataBits: 8, parity: "none", stopBits: 1 },
  { id: "fast_115200", name: "ميزان سريع (115200 - 8,N,1)", baudRate: 115200, dataBits: 8, parity: "none", stopBits: 1 }
];

/** Extra profiles tried only during auto-detection */
const EXTRA_PROFILES: SerialProfile[] = [
  { id: "x_4800_8n1", name: "4800 - 8,N,1", baudRate: 4800, dataBits: 8, parity: "none", stopBits: 1 },
  { id: "x_2400_7e1", name: "2400 - 7,E,1", baudRate: 2400, dataBits: 7, parity: "even", stopBits: 1 },
  { id: "x_2400_8n1", name: "2400 - 8,N,1", baudRate: 2400, dataBits: 8, parity: "none", stopBits: 1 },
  { id: "x_19200_8n1", name: "19200 - 8,N,1", baudRate: 19200, dataBits: 8, parity: "none", stopBits: 1 },
  { id: "x_19200_7e1", name: "19200 - 7,E,1", baudRate: 19200, dataBits: 7, parity: "even", stopBits: 1 },
  { id: "x_1200_8n1", name: "1200 - 8,N,1", baudRate: 1200, dataBits: 8, parity: "none", stopBits: 1 },
  { id: "x_38400_8n1", name: "38400 - 8,N,1", baudRate: 38400, dataBits: 8, parity: "none", stopBits: 1 },
  { id: "x_57600_8n1", name: "57600 - 8,N,1", baudRate: 57600, dataBits: 8, parity: "none", stopBits: 1 }
];

/** Inquiry commands rotated (inquiryMode = "auto") until the scale answers */
const INQUIRY_COMMANDS = ["W\r", "\x05", "P\r", "W\r\n", "P\r\n", "SI\r\n", "S\r\n", "Q\r\n"];

export interface ScaleConfig {
  connectionType: ScaleConnectionType;
  baudRate: number;
  dataBits?: 7 | 8;
  parity?: "none" | "even" | "odd";
  stopBits?: 1 | 2;
  profileId?: string;
  /** Config schema version (used to migrate old saved 7-E-1 settings to the new 8-N-1 default) */
  cfgVersion?: number;
  /** Last used USB-Serial adapter: tried first on auto-connect */
  usbVendorId?: number;
  usbProductId?: number;
  protocol: "auto" | "cas" | "toledo" | "avery" | "dibal" | "generic";
  inquiryMode?: "auto" | "continuous" | "query_w" | "query_p" | "disabled";
  autoAddOnStable: boolean;
  tareGrams: number;
  deviceName?: string;
}

export interface ConnectSerialOptions {
  /** Try other baud/parity profiles automatically if the selected one gets no answer (default true) */
  autoDetect?: boolean;
  onProgress?: (message: string) => void;
}

type WeightCallback = (reading: ScaleReading) => void;
type StatusCallback = (connected: boolean, deviceName: string, error?: string) => void;
type RawLogCallback = (logs: string[]) => void;

const sleep = (ms: number) => new Promise<void>(res => setTimeout(res, ms));

class DigitalScaleManager {
  // ---- Serial ----
  private serialPort: any = null;
  private serialReader: any = null;
  private serialWriter: any = null;
  private readLoopPromise: Promise<void> | null = null;
  private isReadingSerial: boolean = false;
  private pollIntervalId: any = null;
  private pollBusy: boolean = false;
  private writeChain: Promise<boolean> = Promise.resolve(true);
  private rxBuffer: string = "";
  private rxFlushTimer: any = null;
  private lastDataReceivedTime: number = 0;
  private validCount: number = 0;
  private cmdIndex: number = 0;
  private cmdTimes: number[] = [];
  private unsolicitedTimes: number[] = [];
  private streaming: boolean = false;
  private probing: boolean = false;
  private isConnecting: boolean = false;
  private autoScanning: boolean = false;
  private cancelAutoScan: boolean = false;
  private totalBytesSeen: number = 0;
  private lastChunkHex: string = "";
  private chunksLogged: number = 0;

  // ---- HID ----
  private hidDevice: any = null;
  private hidListener: any = null;

  // ---- Bluetooth ----
  private btDevice: any = null;
  private btServer: any = null;
  private btCharacteristic: any = null;
  private btListener: any = null;
  private btIsStandard: boolean = false;

  // ---- State ----
  private isConnected: boolean = false;
  private activeDeviceName: string = "";
  private rawLogs: string[] = [];
  private lastLogText: string = "";
  private lastLogAt: number = 0;
  private stabilityHistory: { g: number; t: number }[] = [];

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
  private rawLogListeners: Set<RawLogCallback> = new Set();

  private config: ScaleConfig = {
    connectionType: "none",
    baudRate: 9600,
    dataBits: 8,
    parity: "none",
    stopBits: 1,
    profileId: "avery_9600_8n1",
    cfgVersion: 3,
    protocol: "auto",
    inquiryMode: "auto",
    autoAddOnStable: false,
    tareGrams: 0,
    deviceName: ""
  };

  constructor() {
    this.loadConfig();
    this.initHardwareEventListeners();

    // Silent auto-connect (no popup) to a previously authorized COM port
    if (typeof window !== "undefined") {
      setTimeout(() => {
        if (this.config.connectionType === "serial_usb" && this.isSerialSupported()) {
          this.tryAutoReconnectSerial();
        }
      }, 1000);
    }
  }

  // ============================================================
  // Config / subscriptions / logs
  // ============================================================

  private loadConfig() {
    try {
      const saved = safeStorage.getItem("barq_scale_config");
      if (saved) {
        const parsed = JSON.parse(saved);
        this.config = { ...this.config, ...parsed };
        if (!parsed.cfgVersion || parsed.cfgVersion < 3) {
          // Older versions saved 7-E-1; the Avery Berkel IX default is now 9600 8-N-1
          this.config = {
            ...this.config,
            baudRate: 9600,
            dataBits: 8,
            parity: "none",
            stopBits: 1,
            profileId: "avery_9600_8n1",
            cfgVersion: 3
          };
        }
      }
    } catch (e) {
      console.warn("[ScaleManager] Failed to load config:", e);
    }
  }

  public saveConfig(newConfig: Partial<ScaleConfig>) {
    this.config = { ...this.config, ...newConfig };
    try {
      safeStorage.setItem("barq_scale_config", JSON.stringify(this.config));
    } catch (e) {
      console.warn("[ScaleManager] Failed to save config:", e);
    }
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

  /** Useful when the scale does not answer: shows how many bytes arrived and a HEX sample */
  public getDiagnostics() {
    return {
      connected: this.isConnected,
      bytesReceived: this.totalBytesSeen,
      lastChunkHex: this.lastChunkHex,
      lastValidAt: this.lastDataReceivedTime,
      streaming: this.streaming,
      currentCommand: JSON.stringify(INQUIRY_COMMANDS[this.cmdIndex])
    };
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

  public subscribeRawLogs(cb: RawLogCallback): () => void {
    this.rawLogListeners.add(cb);
    cb([...this.rawLogs]);
    return () => this.rawLogListeners.delete(cb);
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

  public getRawLogs(): string[] {
    return [...this.rawLogs];
  }

  public clearRawLogs() {
    this.rawLogs = [];
    this.lastLogText = "";
    this.rawLogListeners.forEach(cb => {
      try { cb([]); } catch (_) {}
    });
  }

  public logRaw(entry: string) {
    const now = Date.now();
    // Skip identical repeated lines (streaming scales repeat the same weight many times a second)
    if (entry === this.lastLogText && now - this.lastLogAt < 3000) return;
    this.lastLogText = entry;
    this.lastLogAt = now;

    const time = new Date().toLocaleTimeString("ar-SA", { hour12: false });
    this.rawLogs.unshift(`[${time}] ${entry}`);
    if (this.rawLogs.length > 30) this.rawLogs.pop();

    const current = [...this.rawLogs];
    this.rawLogListeners.forEach(cb => {
      try { cb(current); } catch (_) {}
    });
  }

  private initHardwareEventListeners() {
    if (typeof navigator === "undefined") return;

    if ("serial" in navigator) {
      try {
        (navigator as any).serial.addEventListener("connect", () => {
          console.log("[ScaleManager] Serial device plugged in, attempting auto-reconnect...");
          this.tryAutoReconnectSerial();
        });
        (navigator as any).serial.addEventListener("disconnect", (e: any) => {
          // React ONLY if our own port was unplugged (not any random USB device)
          if (this.serialPort && e && e.target === this.serialPort) {
            console.warn("[ScaleManager] Our serial device was unplugged.");
            this.disconnect().then(() => this.notifyStatus(false, "", "تم فصل كابل الميزان."));
          }
        });
      } catch (_) {}
    }

    if ("hid" in navigator) {
      try {
        (navigator as any).hid.addEventListener("disconnect", (e: any) => {
          if (this.hidDevice && e && e.device === this.hidDevice) {
            this.disconnect().then(() => this.notifyStatus(false, "", "تم فصل كابل الميزان."));
          }
        });
      } catch (_) {}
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

  public async getKnownSerialPorts(): Promise<any[]> {
    if (!this.isSerialSupported()) return [];
    try {
      return await (navigator as any).serial.getPorts();
    } catch {
      return [];
    }
  }

  // ============================================================
  // Reading emission + software stability
  // ============================================================

  private softwareStable(grams: number): boolean {
    const now = Date.now();
    this.stabilityHistory.push({ g: grams, t: now });
    this.stabilityHistory = this.stabilityHistory.filter(h => now - h.t <= 1500);
    if (this.stabilityHistory.length < 3) return false;
    if (now - this.stabilityHistory[0].t < 500) return false;
    const gs = this.stabilityHistory.map(h => h.g);
    return Math.max(...gs) - Math.min(...gs) <= 2;
  }

  private emitReading(
    rawKg: number,
    flagStable: boolean | null,
    unit: "kg" | "g" | "lb",
    rawText: string | undefined,
    source: ScaleReading["source"]
  ): ScaleReading {
    const weightKg = Number(Math.max(0, rawKg).toFixed(3));
    const weightGrams = Math.round(weightKg * 1000);
    const soft = this.softwareStable(weightGrams);
    const reading: ScaleReading = {
      weightKg,
      weightGrams,
      isStable: flagStable !== null ? flagStable : soft,
      unit,
      rawText,
      source,
      timestamp: Date.now()
    };
    this.notifyWeight(reading);
    return reading;
  }

  // ============================================================
  // SERIAL (USB / COM)
  // ============================================================

  /** Human readable description of the selected port (Web Serial does not expose the COM name) */
  private describePort(port: any): string {
    try {
      const info = (port && port.getInfo && port.getInfo()) || {};
      if (info.usbVendorId === undefined) return "منفذ تسلسلي (COM / بلوتوث)";
      const names: Record<number, string> = {
        0x1a86: "CH340/CH341",
        0x0403: "FTDI",
        0x067b: "Prolific PL2303",
        0x10c4: "Silicon Labs CP210x",
        0x04b4: "Cypress",
        0x0557: "ATEN"
      };
      const hex = (n: number) => n.toString(16).padStart(4, "0");
      const name = names[info.usbVendorId] || "USB Serial";
      return `${name} (VID ${hex(info.usbVendorId)} : PID ${hex(info.usbProductId || 0)})`;
    } catch (_) {
      return "منفذ تسلسلي";
    }
  }

  /** Remember the adapter so it is tried first next time (auto-detect of the right COM port) */
  private rememberPort(port: any) {
    try {
      const info = (port && port.getInfo && port.getInfo()) || {};
      if (info.usbVendorId !== undefined) {
        this.saveConfig({ usbVendorId: info.usbVendorId, usbProductId: info.usbProductId });
      }
    } catch (_) {}
  }

  private profileLabel(p: { baudRate: number; dataBits: number; parity: string; stopBits: number }): string {
    return `${p.baudRate} Baud, ${p.dataBits}-${p.parity.charAt(0).toUpperCase()}-${p.stopBits}`;
  }

  private resolveProfile(optionsOrBaud?: number | Partial<SerialProfile>): SerialProfile {
    let baudRate = this.config.baudRate || 9600;
    let dataBits: 7 | 8 = this.config.dataBits || 8;
    let parity: "none" | "even" | "odd" = this.config.parity || "none";
    let stopBits: 1 | 2 = this.config.stopBits || 1;

    if (typeof optionsOrBaud === "number") {
      baudRate = optionsOrBaud;
    } else if (optionsOrBaud && typeof optionsOrBaud === "object") {
      baudRate = optionsOrBaud.baudRate || baudRate;
      dataBits = optionsOrBaud.dataBits || dataBits;
      parity = optionsOrBaud.parity || parity;
      stopBits = optionsOrBaud.stopBits || stopBits;
    }

    const known = SCALE_PROFILES.find(
      p => p.baudRate === baudRate && p.dataBits === dataBits && p.parity === parity && p.stopBits === stopBits
    );
    if (known) return known;

    return {
      id: (optionsOrBaud && typeof optionsOrBaud === "object" && optionsOrBaud.id) || "custom",
      name: this.profileLabel({ baudRate, dataBits, parity, stopBits }),
      baudRate,
      dataBits,
      parity,
      stopBits
    };
  }

  private buildCandidates(first: SerialProfile): SerialProfile[] {
    const list: SerialProfile[] = [];
    const push = (p: SerialProfile) => {
      if (
        !list.some(
          x =>
            x.baudRate === p.baudRate &&
            x.dataBits === p.dataBits &&
            x.parity === p.parity &&
            x.stopBits === p.stopBits
        )
      ) {
        list.push(p);
      }
    };
    push(first);
    SCALE_PROFILES.forEach(push);
    EXTRA_PROFILES.forEach(push);
    return list;
  }

  private async openPort(port: any, profile: SerialProfile): Promise<{ ok: boolean; error?: any }> {
    const opts = {
      baudRate: profile.baudRate,
      dataBits: profile.dataBits,
      stopBits: profile.stopBits,
      parity: profile.parity,
      flowControl: "none",
      bufferSize: 1024
    };

    try {
      await port.open(opts);
    } catch (e: any) {
      if (e && e.name === "InvalidStateError") {
        // Port still open from a previous session -> close and reopen
        try {
          await port.close();
          await port.open(opts);
        } catch (e2) {
          return { ok: false, error: e2 };
        }
      } else {
        return { ok: false, error: e };
      }
    }

    // Many RS232 adapters / scales need DTR + RTS asserted
    try {
      await port.setSignals({ dataTerminalReady: true, requestToSend: true });
    } catch (_) {}

    this.serialPort = port;
    this.isReadingSerial = true;
    this.validCount = 0;
    this.lastDataReceivedTime = 0;
    this.cmdIndex = 0;
    this.cmdTimes = [];
    this.unsolicitedTimes = [];
    this.streaming = false;
    this.rxBuffer = "";

    this.startSerialReadLoop(port);
    this.startInquiryPolling();
    return { ok: true };
  }

  private async waitForValid(ms: number, needed: number = 2): Promise<boolean> {
    const start = Date.now();
    while (Date.now() - start < ms) {
      if (this.validCount >= needed) return true;
      if (!this.isReadingSerial) return false;
      await sleep(50);
    }
    return this.validCount >= needed;
  }

  private friendlySerialError(err: any): string {
    const isIframe = typeof window !== "undefined" && window.self !== window.top;
    if (!err) return "";
    if (err.name === "NotFoundError") {
      return "تم إغلاق نافذة اختيار منفذ الميزان دون تحديد جهاز. انقر على اسم الجهاز في القائمة ليصبح مظللاً ثم اضغط 'اتصال / Connect'. إذا كانت القائمة فارغة فقد يحتاج الكابل لتثبيت تعريف (CH340 / FTDI / Prolific).";
    }
    if (err.name === "SecurityError" || err.name === "NotAllowedError") {
      return isIframe
        ? "أنت تتصفح النظام من داخل إطار المعاينة (iFrame). متصفح Chrome يحظر المنافذ التسلسلية من داخل الإطارات. افتح البرنامج في نافذة/تبويب مستقل ثم اضغط ربط الميزان."
        : "إذن الوصول للمنافذ التسلسلية محظور. اضغط 'سماح / Allow' عند سؤال المتصفح، أو افتح الرابط في نافذة مستقلة (يتطلب HTTPS أو localhost).";
    }
    if (err.name === "NetworkError" || (err.message && String(err.message).toLowerCase().includes("failed to open"))) {
      return "تعذر فتح المنفذ: غالباً هو مستخدم من برنامج آخر (برنامج الميزان الأصلي أو تبويب آخر) أو الكابل غير مثبت جيداً. أغلق أي برنامج آخر أو أعد إدخال الكابل في منفذ USB آخر.";
    }
    return `تعذر الاتصال بالميزان: ${err.message || err}`;
  }

  /**
   * Connect to the physical scale via Web Serial (USB / COM).
   * Accepts a baud number or a (partial) SerialProfile. If the chosen profile gets no answer,
   * other baud/parity profiles are tried ONLY if garbage bytes arrive (autoDetect "smart" default; true = always scan, false = never).
   * MUST be called directly from a user click.
   */
  public async connectSerial(
    optionsOrBaud?: number | Partial<SerialProfile>,
    opts: ConnectSerialOptions = {}
  ): Promise<{ success: boolean; message: string }> {
    if (!this.isSerialSupported()) {
      return {
        success: false,
        message: "منفذ الاتصال التسلسلي (Web Serial API) غير مدعوم في هذا المتصفح. يرجى استخدام متصفح Google Chrome أو Microsoft Edge."
      };
    }
    if (this.isConnecting) {
      return { success: false, message: "جاري محاولة الاتصال بالفعل، يرجى الانتظار..." };
    }

    this.isConnecting = true;
    try {
      const serial = (navigator as any).serial;

      // FIRST: ask for the port (needs the user's click)
      const port = await serial.requestPort();
      if (!port) {
        return { success: false, message: "لم يتم اختيار أي منفذ ميزان." };
      }

      // Stop the background auto-scan so it doesn't fight for the same port
      if (this.autoScanning) {
        this.cancelAutoScan = true;
        const t0 = Date.now();
        while (this.autoScanning && Date.now() - t0 < 6000) await sleep(100);
      }

      await this.disconnect();
      this.rememberPort(port);
      this.logRaw(`🔌 المنفذ المختار: ${this.describePort(port)}`);
      this.totalBytesSeen = 0;
      this.lastChunkHex = "";
      this.chunksLogged = 0;

      const requested = this.resolveProfile(optionsOrBaud);
      const reqLabel = this.profileLabel(requested);
      // "smart" (default): scan other baud rates ONLY if garbage bytes arrive (= wrong baud/parity)
      // true  => always scan, false => never scan
      const scanMode = opts.autoDetect === undefined ? "smart" : opts.autoDetect ? "always" : "never";

      let lastError: any = null;
      let firstOpenOk = false;
      this.probing = true;

      const finishConnected = (profile: SerialProfile, message: string, logLine: string) => {
        this.probing = false;
        const label = this.profileLabel(profile);
        this.activeDeviceName = `ميزان Avery Berkel (${label})`;
        this.saveConfig({
          connectionType: "serial_usb",
          baudRate: profile.baudRate,
          dataBits: profile.dataBits,
          parity: profile.parity,
          stopBits: profile.stopBits,
          profileId: profile.id
        });
        this.notifyStatus(true, this.activeDeviceName);
        this.logRaw(logLine);
        return { success: true, message };
      };

      // Step 1 (FAST): open the requested profile and listen for ~1.5 seconds
      opts.onProgress?.(`جاري الاتصال: ${reqLabel}`);
      this.logRaw(`🔍 الاتصال بالإعداد: ${reqLabel}`);
      const first = await this.openPort(port, requested);
      if (first.ok) {
        firstOpenOk = true;
        if (await this.waitForValid(1500, 1)) {
          return finishConnected(
            requested,
            `تم ربط الميزان بنجاح! (${reqLabel}) يتم الآن قراءة الوزن لحظياً.`,
            `✅ بدأ الميزان بإرسال البيانات: ${reqLabel}`
          );
        }

        const garbage = this.totalBytesSeen > 0;
        const shouldScan = scanMode === "always" || (scanMode === "smart" && garbage);

        if (!shouldScan) {
          // Silent scale: stay connected and keep listening (some scales only send when a key is pressed)
          return finishConnected(
            requested,
            "تم فتح المنفذ والميزان في وضع الاستماع، لكنه لم يرسل أي وزن بعد. إذا لم يظهر وزن بعد وضع صنف أو الضغط على زر الإرسال/الطباعة في الميزان، فقد لا يدعم هذا الموديل إرسال الوزن عبر RS232.",
            `ℹ️ المنفذ مفتوح (${reqLabel}) ولم يصل أي بايت من الميزان - وضع الاستماع`
          );
        }
        await this.closeSerial();
      } else {
        lastError = first.error;
      }

      // Step 2 (only when needed): try the other baud/parity profiles
      if (!(lastError && lastError.name === "NetworkError")) {
        for (const profile of this.buildCandidates(requested).slice(1)) {
          const label = this.profileLabel(profile);
          opts.onProgress?.(`جاري تجربة الإعداد: ${label}`);
          this.logRaw(`🔍 تجربة الإعداد: ${label}`);

          const res = await this.openPort(port, profile);
          if (!res.ok) {
            lastError = res.error;
            if (res.error && res.error.name === "NetworkError") break;
            continue;
          }
          if (await this.waitForValid(2000, 2)) {
            return finishConnected(
              profile,
              `تم ربط الميزان بنجاح بعد اكتشاف الإعداد (${label}).`,
              `✅ تم اكتشاف الإعداد الصحيح: ${label}`
            );
          }
          await this.closeSerial();
        }
      }

      this.probing = false;

      if (lastError && !firstOpenOk) {
        const msg = this.friendlySerialError(lastError);
        this.logRaw(`خطأ في الاتصال: ${msg}`);
        this.notifyStatus(false, "", msg);
        return { success: false, message: msg };
      }

      // Nothing answered anywhere: keep the port OPEN with the requested profile so the user can
      // watch the raw log and press "request weight" (some scales only answer when set to PC mode).
      const reopen = await this.openPort(port, requested);
      if (reopen.ok) {
        const label = this.profileLabel(requested);
        this.activeDeviceName = `ميزان Avery Berkel (${label})`;
        this.saveConfig({
          connectionType: "serial_usb",
          baudRate: requested.baudRate,
          dataBits: requested.dataBits,
          parity: requested.parity,
          stopBits: requested.stopBits,
          profileId: requested.id
        });
        this.notifyStatus(true, this.activeDeviceName);

        const detail =
          this.totalBytesSeen > 0
            ? `وصلت بيانات (${this.totalBytesSeen} بايت) لكن لم يُفهم شكلها. عينة HEX: ${this.lastChunkHex || "-"}`
            : "لم يصل أي بايت من الميزان.";
        const msg =
          `⚠️ تم فتح المنفذ لكن لم يرد الميزان بوزن. ${detail}. ` +
          "تأكد من إعداد الاتصال (RS232 / POS / Host) داخل قائمة إعدادات الميزان، ونوع الكابل (قد يحتاج Null-Modem)، " +
          "وأرسل سجل الاستقبال الخام لضبط البروتوكول.";
        this.logRaw(msg);
        return { success: true, message: msg };
      }

      const msg = this.friendlySerialError(reopen.error);
      this.notifyStatus(false, "", msg);
      return { success: false, message: msg };
    } catch (err: any) {
      console.error("[ScaleManager] Serial connection failed:", err);
      this.probing = false;
      await this.closeSerial();
      const msg = this.friendlySerialError(err);
      this.logRaw(`خطأ في الاتصال: ${msg}`);
      this.notifyStatus(false, "", msg);
      return { success: false, message: msg };
    } finally {
      this.isConnecting = false;
    }
  }

  /**
   * Auto-reconnect to an already-authorized port (no popup). Verifies that the scale really answers.
   */
  public async tryAutoReconnectSerial(): Promise<boolean> {
    if (!this.isSerialSupported() || this.isConnecting || this.autoScanning) return false;
    if (this.isConnected && this.serialPort) return true;

    this.autoScanning = true;
    this.cancelAutoScan = false;
    try {
      const serial = (navigator as any).serial;
      let ports: any[] = [...((await serial.getPorts()) || [])];
      if (ports.length === 0) return false;

      // Try the last used USB adapter first
      const score = (p: any) => {
        try {
          const i = p.getInfo ? p.getInfo() : {};
          return i.usbVendorId === this.config.usbVendorId && i.usbProductId === this.config.usbProductId ? 1 : 0;
        } catch (_) {
          return 0;
        }
      };
      ports = ports.sort((a, b) => score(b) - score(a));

      // Saved profile first (default 9600 8N1), then the most common Avery/CAS alternatives
      const profiles = this.buildCandidates(this.resolveProfile()).slice(0, 2);

      this.probing = true;
      for (const port of ports) {
        if (this.cancelAutoScan) break;
        for (let pi = 0; pi < profiles.length; pi++) {
          const profile = profiles[pi];
          if (this.cancelAutoScan) break;

          this.totalBytesSeen = 0;
          const res = await this.openPort(port, profile);
          if (!res.ok) {
            // Busy / no permission: other profiles won't help on this port
            if (res.error && res.error.name === "NetworkError") break;
            continue;
          }

          // Last used adapter + saved profile + no bytes at all = a silent scale (sends only on demand):
          // stay connected and keep listening instead of dropping the connection.
          const isLastAdapter = score(port) === 1;
          const ok =
            (await this.waitForValid(1500, 1)) || (pi === 0 && isLastAdapter && this.totalBytesSeen === 0);
          if (ok) {
            this.probing = false;
            const label = this.profileLabel(profile);
            this.activeDeviceName = `ميزان Avery Berkel (${label})`;
            this.rememberPort(port);
            this.saveConfig({
              connectionType: "serial_usb",
              baudRate: profile.baudRate,
              dataBits: profile.dataBits,
              parity: profile.parity,
              stopBits: profile.stopBits,
              profileId: profile.id
            });
            this.notifyStatus(true, this.activeDeviceName);
            this.logRaw(`✅ تم اكتشاف الميزان تلقائياً على ${this.describePort(port)} (${label})`);
            return true;
          }
          await this.closeSerial();
        }
      }
    } catch (e) {
      console.warn("[ScaleManager] Auto-reconnect serial skipped:", e);
    } finally {
      this.probing = false;
      this.autoScanning = false;
    }
    return false;
  }

  /** One persistent writer + queue: avoids "stream is locked" errors */
  private writeSerial(data: string | Uint8Array): Promise<boolean> {
    const port = this.serialPort;
    if (!port || !port.writable) return Promise.resolve(false);

    const next = this.writeChain
      .then(async () => {
        if (!this.serialPort || this.serialPort !== port) return false;
        if (!this.serialWriter) this.serialWriter = port.writable.getWriter();
        const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
        await this.serialWriter.write(bytes);
        return true;
      })
      .catch(() => false);

    this.writeChain = next;
    return next;
  }

  /**
   * Manual "request weight now" button: sends the common inquiry commands one after another.
   */
  public async requestWeightFromScale(): Promise<{ success: boolean; message: string }> {
    if (!this.serialPort || !this.serialPort.writable) {
      this.logRaw("⚠️ تعذر استدعاء الوزن: المنفذ التسلسلي غير متصل حالياً.");
      return { success: false, message: "منفذ الميزان غير متصل حالياً. اضغط على 'ربط الميزان' أولاً." };
    }

    try {
      await this.writeSerial(new Uint8Array([0x05])); // ENQ
      await sleep(80);
      await this.writeSerial("W\r");
      await sleep(80);
      await this.writeSerial("P\r");
      await sleep(80);
      await this.writeSerial("W\r\n");
      this.logRaw("⚡ تم إرسال أوامر استدعاء الوزن (ENQ, W\\r, P\\r, W\\r\\n)");
      return { success: true, message: "تم إرسال طلب استدعاء الوزن للميزان بنجاح." };
    } catch (err: any) {
      this.logRaw(`تعذر إرسال أمر الوزن: ${err.message || err}`);
      return { success: false, message: `تعذر إرسال أمر الوزن: ${err.message || err}` };
    }
  }

  private currentInquiryCommand(): string {
    const mode = this.config.inquiryMode || "auto";
    if (mode === "query_w") return "W\r";
    if (mode === "query_p") return "P\r";
    return INQUIRY_COMMANDS[this.cmdIndex];
  }

  /**
   * Smart inquiry polling:
   * - "continuous" / "disabled": never writes.
   * - otherwise polls every 250ms; while the scale is silent (auto mode) it rotates through commands;
   *   it stops polling if the scale is really streaming by itself (lines arriving unsolicited).
   */
  private startInquiryPolling() {
    this.stopInquiryPolling();
    const mode = this.config.inquiryMode || "auto";
    if (mode === "disabled" || mode === "continuous") return;

    this.pollIntervalId = setInterval(async () => {
      if (!this.isReadingSerial || !this.serialPort || !this.serialPort.writable || this.pollBusy) return;

      const now = Date.now();
      this.cmdTimes = this.cmdTimes.filter(t => now - t < 1000);
      this.unsolicitedTimes = this.unsolicitedTimes.filter(t => now - t < 1000);
      const sinceValid = now - this.lastDataReceivedTime;

      if (this.streaming) {
        if (sinceValid > 1500) {
          this.streaming = false;
        } else {
          return; // scale streams on its own, don't disturb it
        }
      } else if (this.unsolicitedTimes.length >= 3) {
        this.streaming = true;
        this.logRaw("📡 الميزان يرسل الوزن تلقائياً (بث مستمر) - تم إيقاف أوامر الاستدعاء.");
        return;
      }

      this.pollBusy = true;
      try {
        if (mode === "auto" && sinceValid > 1200) {
          this.cmdIndex = (this.cmdIndex + 1) % INQUIRY_COMMANDS.length;
        }
        this.cmdTimes.push(Date.now());
        await this.writeSerial(this.currentInquiryCommand());
      } finally {
        this.pollBusy = false;
      }
    }, 250);
  }

  private stopInquiryPolling() {
    if (this.pollIntervalId) {
      clearInterval(this.pollIntervalId);
      this.pollIntervalId = null;
    }
    this.pollBusy = false;
  }

  /**
   * Continuous background reader (raw bytes, no stream piping). Survives non-fatal errors.
   */
  private startSerialReadLoop(port: any) {
    this.readLoopPromise = (async () => {
      try {
        while (this.isReadingSerial && this.serialPort === port && port.readable) {
          const reader = port.readable.getReader();
          this.serialReader = reader;
          try {
            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              if (value && value.length) this.handleSerialBytes(value);
            }
          } catch (readErr: any) {
            // Framing / parity / overrun errors are non-fatal: the loop continues with a new readable
            console.warn("[ScaleManager] Serial read interrupted:", readErr && readErr.name);
          } finally {
            try {
              reader.releaseLock();
            } catch (_) {}
            if (this.serialReader === reader) this.serialReader = null;
          }
        }
      } catch (streamErr) {
        console.warn("[ScaleManager] Serial stream error:", streamErr);
      }

      // Loop ended while we still wanted to read -> port died (cable pulled, etc.)
      if (this.isReadingSerial && this.serialPort === port) {
        this.isReadingSerial = false;
        if (this.isConnected) {
          this.notifyStatus(false, "", "انقطع الاتصال بالميزان الإلكتروني.");
        }
      }
    })();
  }

  private handleSerialBytes(bytes: Uint8Array) {
    this.totalBytesSeen += bytes.length;
    this.lastChunkHex = Array.from(bytes.slice(0, 24))
      .map(b => b.toString(16).padStart(2, "0"))
      .join(" ");

    // Show the first raw chunks in the log (very useful to identify the scale protocol)
    if (!this.probing && this.chunksLogged < 8) {
      this.chunksLogged++;
      this.logRaw(`📥 HEX: ${this.lastChunkHex}`);
    }

    // Mask the 8th bit (parity bit) so text is always clean ASCII
    let text = "";
    for (let i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i] & 0x7f);

    this.rxBuffer += text;
    if (this.rxBuffer.length > 512) this.rxBuffer = this.rxBuffer.slice(-128);

    // Frames end with CR / LF / ETX; STX starts one
    if (/[\r\n\x02\x03]/.test(this.rxBuffer)) {
      const parts = this.rxBuffer.split(/[\r\n\x02\x03]+/);
      this.rxBuffer = parts.pop() || "";
      for (const p of parts) this.processLine(p);
    }

    // Frames WITHOUT terminator: flush after a short silence
    if (this.rxFlushTimer) clearTimeout(this.rxFlushTimer);
    if (this.rxBuffer.trim().length > 0) {
      this.rxFlushTimer = setTimeout(() => {
        const rest = this.rxBuffer;
        this.rxBuffer = "";
        this.processLine(rest);
      }, 150);
    }
  }

  /** Filters line noise produced by a wrong baud rate / parity */
  private isPlausibleLine(line: string): boolean {
    const clean = line.replace(/[^\x20-\x7E]/g, " ").replace(/(\d),(\d)/g, "$1.$2");
    const nonSpace = clean.replace(/\s/g, "");
    if (nonSpace.length < 1 || nonSpace.length > 64) return false;

    const allowed = (clean.match(/[A-Za-z0-9 .,+\-=:?%\/*#]/g) || []).length;
    if (allowed / clean.length < 0.95) return false;

    return (
      /\d+\.\d+/.test(clean) ||
      /\d+\s*(kg|g|lb|lbs|oz)\b/i.test(clean) ||
      /^[=+\-\s]*\d+\s*$/.test(clean)
    );
  }

  private markValid() {
    const now = Date.now();
    // A line is "unsolicited" if we did NOT send a command in the last 150ms -> scale streams by itself
    const solicited = this.cmdTimes.some(t => now - t < 150);
    if (!solicited) this.unsolicitedTimes.push(now);
    this.lastDataReceivedTime = now;
    this.validCount++;
  }

  private processLine(line: string) {
    const t = (line || "").trim();
    if (!t) return;

    // POS scales (e.g. NCR/Avery style) send status codes like "S14" INSTEAD of a weight when
    // the weight is not valid (motion / not at zero / over capacity...). Never treat them as kg.
    if (/^S\d{2}$/i.test(t)) {
      this.markValid();
      this.logRaw(`ℹ️ رمز حالة من الميزان: ${t.toUpperCase()} (لا يوجد وزن صالح الآن)`);
      this.notifyWeight({ ...this.currentReading, isStable: false, timestamp: Date.now() });
      return;
    }

    if (!this.isPlausibleLine(t)) {
      if (!this.probing) this.logRaw(`⚠️ بيانات غير مفهومة: "${t}"`);
      return;
    }

    const r = this.parseScaleRawString(t, "serial");
    if (r) this.markValid();
  }

  private async closeSerial(): Promise<void> {
    this.stopInquiryPolling();
    this.isReadingSerial = false;
    if (this.rxFlushTimer) {
      clearTimeout(this.rxFlushTimer);
      this.rxFlushTimer = null;
    }
    this.rxBuffer = "";

    // IMPORTANT: wait for the read loop to release its lock BEFORE closing the port
    try {
      if (this.serialReader) await this.serialReader.cancel().catch(() => {});
    } catch (_) {}
    try {
      if (this.readLoopPromise) await this.readLoopPromise;
    } catch (_) {}
    this.readLoopPromise = null;
    this.serialReader = null;

    try {
      await this.writeChain.catch(() => {});
    } catch (_) {}
    try {
      if (this.serialWriter) this.serialWriter.releaseLock();
    } catch (_) {}
    this.serialWriter = null;
    this.writeChain = Promise.resolve(true);

    const port = this.serialPort;
    this.serialPort = null;
    try {
      if (port) await port.close();
    } catch (_) {}
  }

  // ============================================================
  // PARSER
  // ============================================================

  /**
   * Universal Scale Protocol Parser. Returns null if the text contains no weight.
   * - CAS: "ST,GS,+  1.250kg", "US,GS,+  1.250kg", "01,ST, 1.250"
   * - Toledo: "=052.10" (reversed digits), "=01250" (grams), "  1.250 kg"
   * - Mettler: "S S      1.250 kg", "S D      1.250 kg"
   * - Avery / POS: "0.554", "0.554 kg", "00554"
   * - Digi & Dibal: "WN 01.250 kg", "W: 1.250kg"
   * - Generic: "1.250kg", "+0.450", "WEIGHT: 0.750 KG"
   */
  public parseScaleRawString(
    raw: string,
    source: "serial" | "bluetooth" | "barcode" | "manual" = "serial"
  ): ScaleReading | null {
    if (!raw) return null;

    const clean = raw
      .replace(/[^\x20-\x7E]/g, " ")
      .replace(/(\d),(\d)/g, "$1.$2") // "0,554" -> "0.554"
      .replace(/\s+/g, " ")
      .trim();
    if (!clean) return null;

    // Status-only code (e.g. "S14") is not a weight
    if (/^S\d{2}$/i.test(clean)) return null;

    // 1. Stability flag (null = scale doesn't say -> software detection)
    let flag: boolean | null = null;
    if (/^(US|UN)\b|^S\s+D\b|,US\b|\b(MOTION|UNSTABLE)\b|\?\s*$/i.test(clean)) {
      flag = false;
    } else if (/^ST\b|^S\s+S\b|,ST\b|\bSTABLE\b/i.test(clean)) {
      flag = true;
    }

    // 2. Value + unit
    let valueStr: string | null = null;
    let unitTok: string | null = null;

    if (clean.startsWith("=")) {
      const m = clean.slice(1).match(/[\d.]+/);
      if (m) {
        if (m[0].includes(".")) {
          valueStr = m[0].split("").reverse().join(""); // Toledo reversed digits
        } else {
          valueStr = m[0];
          unitTok = "g"; // "=01250" -> 1250 g
        }
      }
    } else {
      const mu = clean.match(/([+-]?\s*(?:\d+(?:\.\d+)?|\.\d+))\s*(kg|lbs?|oz|g)\b/i);
      if (mu) {
        valueStr = mu[1];
        unitTok = mu[2].toLowerCase();
      } else {
        const md = clean.match(/[+-]?\s*\d+\.\d+|[+-]?\s*\.\d+/);
        if (md) {
          valueStr = md[0];
        } else {
          const mi = clean.match(/[+-]?\s*\d+/);
          if (mi) valueStr = mi[0];
        }
      }
    }

    if (!valueStr) return null;
    // Unit written before/after the number with other text between (e.g. "kg 0.554", "N 0.554 kg")
    if (!unitTok && /\bkg\b/i.test(clean)) unitTok = "kg";
    const num = parseFloat(valueStr.replace(/\s+/g, ""));
    if (isNaN(num)) return null;

    let unit: "kg" | "g" | "lb" = "kg";
    let weightKg = 0;

    if (unitTok === "oz") {
      weightKg = num * 0.0283495231;
    } else if (unitTok === "lb" || unitTok === "lbs") {
      unit = "lb";
      weightKg = num * 0.45359237;
    } else if (unitTok === "g") {
      unit = "g";
      weightKg = num / 1000;
    } else if (unitTok === "kg") {
      weightKg = num;
    } else if (!valueStr.includes(".") && num >= 30) {
      // Bare integer without unit (e.g. "554" / "01250") -> grams
      unit = "g";
      weightKg = num / 1000;
    } else {
      weightKg = num;
    }

    if (!isFinite(weightKg) || weightKg > 1000) return null;

    const reading = this.emitReading(weightKg, flag, unit, clean, source);
    this.logRaw(`قراءة واردة: "${clean}" ⬅️ الوزن: ${reading.weightKg.toFixed(3)} كجم (${reading.isStable ? "مستقر" : "حركة"})`);
    return reading;
  }

  // ============================================================
  // HID (USB POS scales)
  // ============================================================

  public async connectHid(): Promise<{ success: boolean; message: string }> {
    if (!this.isHidSupported()) {
      return {
        success: false,
        message: "خاصية WebHID غير مدعومة في هذا المتصفح. يرجى استخدام متصفح Chrome أو Edge."
      };
    }

    try {
      const hid = (navigator as any).hid;

      // FIRST ask the user (needs the click), then tear down the old connection
      const devices = await hid.requestDevice({ filters: [] });
      if (!devices || devices.length === 0) {
        return {
          success: false,
          message: "لم يتم اختيار أي جهاز ميزان USB. اختر جهازك من القائمة المنبثقة أعلى المتصفح."
        };
      }

      await this.disconnect();

      const device = devices[0];
      if (!device.opened) await device.open();

      this.hidDevice = device;
      const devName = device.productName || "ميزان USB مباشر (HID)";
      this.activeDeviceName = devName;
      this.saveConfig({ connectionType: "hid_usb", deviceName: devName });
      this.notifyStatus(true, devName);
      this.logRaw(`تم الاتصال بميزان USB HID: ${devName}`);

      this.hidListener = (event: any) => this.handleHidInputReport(event);
      device.addEventListener("inputreport", this.hidListener);

      return { success: true, message: `تم ربط ميزان الـ USB المباشر (${devName}) بنجاح!` };
    } catch (err: any) {
      console.error("[ScaleManager] HID connection error:", err);
      const msg =
        err && err.name === "NotFoundError"
          ? "تم إلغاء اختيار ميزان USB."
          : `فشل الاتصال بميزان USB: ${err.message || err}`;
      this.logRaw(`خطأ HID: ${msg}`);
      this.notifyStatus(false, "", msg);
      return { success: false, message: msg };
    }
  }

  /**
   * HID POS scale report (event.data excludes the report id):
   * [status, unit, exponent(int8), weightLo, weightHi]
   * status: 1 fault, 2 stable at zero, 3 in motion, 4 stable, 5 under zero, 6 overweight, 7/8 calibration/re-zero
   * unit:   2 grams, 3 kg, 11 ounces, 12 pounds
   */
  private handleHidInputReport(event: any) {
    const data: DataView = event.data;
    if (!data || data.byteLength < 5) return;

    try {
      const status = data.getUint8(0);
      const unitByte = data.getUint8(1);
      const exponent = data.getInt8(2);
      const rawWeight = data.getInt16(3, true);

      // Fault / overweight / calibration needed -> not a weight
      if (status === 1 || status === 6 || status === 7 || status === 8) {
        this.logRaw(`HID حالة غير صالحة: ${status}`);
        return;
      }

      const value = rawWeight * Math.pow(10, exponent);
      let kg = 0;
      let unit: "kg" | "g" | "lb" = "kg";

      if (unitByte === 2) {
        kg = value / 1000;
        unit = "g";
      } else if (unitByte === 12) {
        kg = value * 0.45359237;
        unit = "lb";
      } else if (unitByte === 11) {
        kg = value * 0.0283495231;
      } else {
        kg = value;
      }

      if (status === 5) kg = 0; // under zero
      const stable = status === 2 || status === 4 ? true : status === 3 ? false : null;

      const reading = this.emitReading(kg, stable, unit, `HID Raw: ${rawWeight} Exp: ${exponent} Status: ${status}`, "serial");
      this.logRaw(`HID قراءة: ${reading.weightKg.toFixed(3)} كجم (${reading.isStable ? "مستقر" : "حركة"})`);
    } catch (e) {
      console.warn("[ScaleManager] Error parsing HID scale report:", e);
    }
  }

  // ============================================================
  // BLUETOOTH
  // ============================================================

  public async connectBluetooth(): Promise<{ success: boolean; message: string }> {
    if (!this.isBluetoothSupported()) {
      return {
        success: false,
        message: "خاصية البلوتوث (Web Bluetooth API) غير مدعومة في هذا المتصفح. استخدم متصفح Chrome أو Edge."
      };
    }

    try {
      const bt = (navigator as any).bluetooth;

      const device = await bt.requestDevice({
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
          0x181d,
          0x1800,
          0x180a,
          "0000181d-0000-1000-8000-00805f9b34fb",
          "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
          "0000fff0-0000-1000-8000-00805f9b34fb"
        ]
      });

      if (!device) {
        return { success: false, message: "لم يتم اختيار أي ميزان بلوتوث." };
      }

      await this.disconnect();
      this.btDevice = device;
      const name = device.name || "ميزان بلوتوث";

      device.addEventListener("gattserverdisconnected", () => {
        console.warn("[ScaleManager] Bluetooth scale disconnected.");
        this.notifyStatus(false, "", "انقطع اتصال ميزان البلوتوث.");
      });

      this.btServer = await device.gatt.connect();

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

      // Binary parsing ONLY for the standard Weight Measurement characteristic (0x2A9D)
      this.btIsStandard = String(char.uuid || "").toLowerCase().startsWith("00002a9d");

      this.btCharacteristic = char;
      this.btListener = (event: any) => this.parseBluetoothScaleData(event.target.value);
      char.addEventListener("characteristicvaluechanged", this.btListener);
      await char.startNotifications();

      this.saveConfig({ connectionType: "bluetooth", deviceName: name });
      this.notifyStatus(true, name);

      return { success: true, message: `تم ربط ميزان البلوتوث (${name}) بنجاح!` };
    } catch (err: any) {
      console.error("[ScaleManager] Bluetooth scale error:", err);
      const msg =
        err && err.name === "NotFoundError"
          ? "تم إلغاء عملية البحث عن الميزان."
          : `فشل ربط ميزان البلوتوث: ${err.message || err}`;
      this.notifyStatus(false, "", msg);
      return { success: false, message: msg };
    }
  }

  private parseBluetoothScaleData(dataView: DataView) {
    if (!dataView || dataView.byteLength === 0) return;

    try {
      if (this.btIsStandard && dataView.byteLength >= 3) {
        const flags = dataView.getUint8(0);
        const isImperial = (flags & 0x01) !== 0;
        const rawWeight = dataView.getUint16(1, true);
        if (rawWeight === 0xffff) return; // measurement unavailable

        const kg = isImperial ? rawWeight * 0.01 * 0.45359237 : rawWeight * 0.005;
        if (kg >= 0 && kg < 500) {
          this.emitReading(kg, null, "kg", undefined, "bluetooth");
        }
        return;
      }

      // Serial-over-BLE (ASCII text)
      const bytes = new Uint8Array(dataView.buffer, dataView.byteOffset, dataView.byteLength);
      let text = "";
      for (let i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i] & 0x7f);
      for (const line of text.split(/[\r\n\x02\x03]+/)) {
        const t = line.trim();
        if (t && !/^S\d{2}$/i.test(t)) this.parseScaleRawString(t, "bluetooth");
      }
    } catch (e) {
      console.warn("[ScaleManager] Error parsing BLE scale packet:", e);
    }
  }

  // ============================================================
  // Commands
  // ============================================================

  public async sendZeroCommand(): Promise<boolean> {
    return await this.sendScaleCommand("Z\r\n");
  }

  public async sendTareCommand(): Promise<boolean> {
    return await this.sendScaleCommand("T\r\n");
  }

  public async sendScaleCommand(cmd: string): Promise<boolean> {
    try {
      return await this.writeSerial(cmd);
    } catch (e) {
      console.warn("[ScaleManager] Failed to send scale command:", e);
      return false;
    }
  }

  // ============================================================
  // Disconnect
  // ============================================================

  public async disconnect(): Promise<void> {
    try {
      await this.closeSerial();

      if (this.hidDevice) {
        try {
          if (this.hidListener) this.hidDevice.removeEventListener("inputreport", this.hidListener);
          if (this.hidDevice.opened) await this.hidDevice.close();
        } catch (_) {}
        this.hidDevice = null;
        this.hidListener = null;
      }

      if (this.btCharacteristic) {
        try {
          if (this.btListener) this.btCharacteristic.removeEventListener("characteristicvaluechanged", this.btListener);
          await this.btCharacteristic.stopNotifications();
        } catch (_) {}
        this.btCharacteristic = null;
        this.btListener = null;
      }
      if (this.btServer && this.btServer.connected) {
        try {
          this.btServer.disconnect();
        } catch (_) {}
      }
      this.btDevice = null;
      this.btServer = null;
    } catch (e) {
      console.warn("[ScaleManager] Error during disconnect:", e);
    } finally {
      this.notifyStatus(false, "");
    }
  }

  // ============================================================
  // Barcode helpers (unchanged logic)
  // ============================================================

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
      return { isScaleBarcode: true, prefix, pluCode, weightKg, price: 0, type: "weight" };
    }

    const price = Number((valueNum / 100).toFixed(2));
    return { isScaleBarcode: true, prefix, pluCode, weightKg: 0, price, type: "price" };
  }

  /** GS1 EAN-13 check digit */
  public calculateEan13CheckDigit(twelveDigits: string): number {
    if (!twelveDigits || twelveDigits.length < 12) return 0;
    const str = twelveDigits.substring(0, 12);
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const digit = parseInt(str.charAt(i), 10);
      if (isNaN(digit)) return 0;
      sum += i % 2 === 0 ? digit * 1 : digit * 3;
    }
    const remainder = sum % 10;
    return remainder === 0 ? 0 : 10 - remainder;
  }

  /** Format: 20 + 5-digit PLU + 5-digit grams + 1-digit checksum */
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
