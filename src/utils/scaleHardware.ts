/**
 * scaleHardware.ts
 * Enterprise-grade electronic smart scale integration service.
 * Supports:
 * 1. Web Serial API (USB / RS232 Serial Scales: CAS, Toledo, Digi, Rongta, Dibal, etc.)
 * 2. Web Bluetooth API (Bluetooth Electronic Scales - BLE Weight Scale Service 0x181D, Nordic UART, ISSC)
 * 3. Barcode Embedded Scale Parsing (EAN-13 / UPC / GS1 20-29 PLU & embedded weight)
 * 4. Continuous background monitoring & stable weight auto-capture
 */

import { safeStorage } from "./storage";

export interface ScaleReading {
  weightKg: number;
  isStable: boolean;
  isNegative: boolean;
  unit: "kg" | "g" | "lb";
  rawString?: string;
  source: "serial" | "bluetooth" | "barcode" | "manual";
  timestamp: number;
}

export type ScaleStatusCallback = (status: {
  connected: boolean;
  deviceName?: string;
  type?: "serial" | "bluetooth" | "barcode" | "none";
  error?: string;
}) => void;

export type ScaleReadingCallback = (reading: ScaleReading) => void;

// BLE Weight Scale Service & Characteristics
export const BLE_WEIGHT_SCALE_SERVICE = "0000181d-0000-1000-8000-00805f9b34fb"; // Weight Scale Service
export const BLE_WEIGHT_MEASUREMENT_CHAR = "00002a9d-0000-1000-8000-00805f9b34fb"; // Weight Measurement
export const BLE_WEIGHT_CUSTOM_SERVICES = [
  "0000fff0-0000-1000-8000-00805f9b34fb",
  "0000ffe0-0000-1000-8000-00805f9b34fb",
  "6e400001-b5a3-f393-e0a9-e50e24dcca9e", // Nordic UART
  "49535343-fe7d-4ae5-8fa9-9fafd205e455", // ISSC Transparent
];

// Active hardware references
let activeSerialPort: any = null;
let activeSerialReader: any = null;
let activeSerialKeepReading = false;

let activeBleDevice: any = null;
let activeBleServer: any = null;
let activeBleChar: any = null;

let readingListeners: Set<ScaleReadingCallback> = new Set();
let statusListeners: Set<ScaleStatusCallback> = new Set();

let lastEmittedReading: ScaleReading | null = null;
let currentConnection: {
  connected: boolean;
  deviceName?: string;
  type?: "serial" | "bluetooth" | "barcode" | "none";
  error?: string;
} = {
  connected: false,
  type: "none"
};

/**
 * Register listeners
 */
export function onScaleReading(cb: ScaleReadingCallback): () => void {
  readingListeners.add(cb);
  if (lastEmittedReading) {
    cb(lastEmittedReading);
  }
  return () => {
    readingListeners.delete(cb);
  };
}

export function onScaleStatus(cb: ScaleStatusCallback): () => void {
  statusListeners.add(cb);
  cb(currentConnection);
  return () => {
    statusListeners.delete(cb);
  };
}

function notifyStatus(status: {
  connected: boolean;
  deviceName?: string;
  type?: "serial" | "bluetooth" | "barcode" | "none";
  error?: string;
}) {
  currentConnection = status;
  statusListeners.forEach((cb) => cb(status));
}

function notifyReading(reading: ScaleReading) {
  lastEmittedReading = reading;
  readingListeners.forEach((cb) => cb(reading));
}

export function getLastScaleReading(): ScaleReading | null {
  return lastEmittedReading;
}

export function getScaleConnectionState() {
  return currentConnection;
}

/**
 * Check if Web Serial is supported (Chrome, Edge, Opera on Windows, Mac, Linux, Android)
 */
export function isSerialSupported(): boolean {
  return typeof navigator !== "undefined" && "serial" in navigator;
}

/**
 * Check if Web Bluetooth is supported
 */
export function isBluetoothSupported(): boolean {
  return typeof navigator !== "undefined" && "bluetooth" in navigator;
}

/**
 * Standard Scale ASCII regex parser for CAS, Toledo, Rongta, Digi & standard POS scales:
 * Common formats:
 * - "ST,GS,+  1.250kg" (CAS standard)
 * - "US,GS,+  1.250kg"
 * - "WN   1.250 kg"
 * - "1.250"
 * - "=1.250"
 * - "W: 1.250kg"
 */
export function parseScaleAsciiString(raw: string): ScaleReading | null {
  if (!raw || typeof raw !== "string") return null;
  const clean = raw.trim();
  if (!clean) return null;

  const isStable = clean.includes("ST") || !clean.includes("US");
  const isNegative = clean.includes("-");
  
  // Extract number with optional decimals
  const match = clean.match(/[-+]?\s*(\d+(\.\d+)?)/);
  if (!match) return null;

  let val = parseFloat(match[1]);
  if (isNaN(val)) return null;

  let unit: "kg" | "g" | "lb" = "kg";
  if (clean.toLowerCase().includes("lb")) {
    val = val * 0.45359237; // convert lb to kg
  } else if (clean.toLowerCase().includes(" g") || clean.toLowerCase().endsWith("g") && !clean.toLowerCase().includes("kg")) {
    val = val / 1000;
  }

  val = Number(val.toFixed(3));

  return {
    weightKg: isNegative ? -val : val,
    isStable,
    isNegative,
    unit: "kg",
    rawString: clean,
    source: "serial",
    timestamp: Date.now()
  };
}

/**
 * Parse BLE Weight Scale GATT Characteristic (0x2A9D Weight Measurement standard)
 */
export function parseBleWeightData(dataView: DataView): ScaleReading | null {
  try {
    const flags = dataView.getUint8(0);
    const isImperial = (flags & 0x01) !== 0; // Bit 0: 0 = SI (kg), 1 = Imperial (lb)
    const isTimestampPresent = (flags & 0x02) !== 0;

    let rawWeight = dataView.getUint16(1, true); // little-endian
    let factor = isImperial ? 0.01 : 0.005; // standard BLE scale resolution

    let weightKg = rawWeight * factor;
    if (isImperial) {
      weightKg = weightKg * 0.45359237;
    }

    weightKg = Number(weightKg.toFixed(3));

    return {
      weightKg,
      isStable: true,
      isNegative: false,
      unit: "kg",
      source: "bluetooth",
      timestamp: Date.now()
    };
  } catch (err) {
    console.warn("[ScaleHardware] BLE parse error:", err);
    return null;
  }
}

/**
 * Connect to Electronic Scale via Web Serial API (USB / RS232 cable)
 * Most common POS setup in supermarkets and grocery stores!
 */
export async function connectSerialScale(baudRate: number = 9600): Promise<boolean> {
  if (!isSerialSupported()) {
    throw new Error("Web Serial API غير مدعوم في هذا المتصفح. يرجى استخدام متصفح Chrome أو Edge على جهاز الكمبيوتر أو الأندرويد.");
  }

  try {
    disconnectScale();

    const port = await (navigator as any).serial.requestPort();
    await port.open({ baudRate });

    activeSerialPort = port;
    activeSerialKeepReading = true;

    notifyStatus({
      connected: true,
      deviceName: "ميزان USB/COM إلكتروني",
      type: "serial"
    });

    safeStorage.setItem("barq_last_scale_type", "serial");
    safeStorage.setItem("barq_last_scale_baud", String(baudRate));

    // Start background reader loop
    readSerialLoop(port);
    return true;
  } catch (err: any) {
    console.error("[ScaleHardware] Serial connection error:", err);
    notifyStatus({
      connected: false,
      type: "none",
      error: err.message || "فشل الاتصال بالميزان عبر USB"
    });
    throw err;
  }
}

async function readSerialLoop(port: any) {
  let textDecoder = new TextDecoderStream();
  let readableStreamClosed = port.readable.pipeTo(textDecoder.writable);
  let reader = textDecoder.readable.getReader();
  activeSerialReader = reader;

  let buffer = "";

  try {
    while (activeSerialKeepReading) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        buffer += value;
        // Scales transmit data delimited by CR/LF or STX/ETX
        const lines = buffer.split(/[\r\n]+/);
        if (lines.length > 1) {
          // Keep the last partial chunk in buffer
          buffer = lines.pop() || "";
          for (const line of lines) {
            const reading = parseScaleAsciiString(line);
            if (reading && reading.weightKg >= 0) {
              notifyReading(reading);
            }
          }
        }
      }
    }
  } catch (err) {
    console.warn("[ScaleHardware] Serial reading loop exited:", err);
  } finally {
    try {
      reader.releaseLock();
    } catch (_) {}
  }
}

/**
 * Connect to Electronic Scale via Web Bluetooth (BLE)
 */
export async function connectBluetoothScale(): Promise<boolean> {
  if (!isBluetoothSupported()) {
    throw new Error("تقنية البلوتوث غير مدعومة في هذا المتصفح.");
  }

  try {
    disconnectScale();

    const device = await (navigator as any).bluetooth.requestDevice({
      filters: [
        { services: [BLE_WEIGHT_SCALE_SERVICE] },
        { namePrefix: "Scale" },
        { namePrefix: "SCALE" },
        { namePrefix: "CAS" },
        { namePrefix: "BLE" },
        { namePrefix: "Weight" },
        { namePrefix: "WT" },
        { namePrefix: "Electronic" },
        { namePrefix: "Digi" },
        { namePrefix: "Toledo" },
        { namePrefix: "ميزان" }
      ],
      optionalServices: [
        BLE_WEIGHT_SCALE_SERVICE,
        ...BLE_WEIGHT_CUSTOM_SERVICES
      ]
    });

    const server = await device.gatt.connect();
    activeBleDevice = device;
    activeBleServer = server;

    device.addEventListener("gattserverdisconnected", () => {
      notifyStatus({
        connected: false,
        type: "none",
        error: "تم قطع اتصال ميزان البلوتوث"
      });
    });

    // Try standard weight scale service first
    try {
      const service = await server.getPrimaryService(BLE_WEIGHT_SCALE_SERVICE);
      const char = await service.getCharacteristic(BLE_WEIGHT_MEASUREMENT_CHAR);
      activeBleChar = char;
      await char.startNotifications();
      char.addEventListener("characteristicvaluechanged", (e: any) => {
        const val = e.target.value as DataView;
        const reading = parseBleWeightData(val);
        if (reading) notifyReading(reading);
      });
    } catch (stdErr) {
      console.log("[ScaleHardware] Standard BLE Weight service not found, trying UART/custom services...");
      // Try custom notification characteristics
      for (const customUuid of BLE_WEIGHT_CUSTOM_SERVICES) {
        try {
          const service = await server.getPrimaryService(customUuid);
          const chars = await service.getCharacteristics();
          for (const ch of chars) {
            if (ch.properties.notify || ch.properties.indicate) {
              await ch.startNotifications();
              ch.addEventListener("characteristicvaluechanged", (e: any) => {
                const text = new TextDecoder().decode(e.target.value);
                const reading = parseScaleAsciiString(text);
                if (reading) notifyReading(reading);
              });
              break;
            }
          }
        } catch (_) {}
      }
    }

    notifyStatus({
      connected: true,
      deviceName: device.name || "ميزان بلوتوث ذكي",
      type: "bluetooth"
    });

    safeStorage.setItem("barq_last_scale_type", "bluetooth");
    safeStorage.setItem("barq_last_scale_name", device.name || "ميزان بلوتوث");
    return true;
  } catch (err: any) {
    console.error("[ScaleHardware] Bluetooth scale error:", err);
    notifyStatus({
      connected: false,
      type: "none",
      error: err.message || "فشل الاقتران بميزان البلوتوث"
    });
    throw err;
  }
}

/**
 * Disconnect and release all scale hardware
 */
export function disconnectScale() {
  activeSerialKeepReading = false;
  if (activeSerialReader) {
    try {
      activeSerialReader.cancel();
      activeSerialReader.releaseLock();
    } catch (_) {}
    activeSerialReader = null;
  }

  if (activeSerialPort) {
    try {
      activeSerialPort.close();
    } catch (_) {}
    activeSerialPort = null;
  }

  if (activeBleDevice && activeBleDevice.gatt && activeBleDevice.gatt.connected) {
    try {
      activeBleDevice.gatt.disconnect();
    } catch (_) {}
  }
  activeBleDevice = null;
  activeBleServer = null;
  activeBleChar = null;

  notifyStatus({
    connected: false,
    type: "none"
  });
}

/**
 * Parse Weight-Embedded Barcodes (EAN-13 / UPC prefixes 20, 21, 22, 23, 24, 25, 26, 27, 28, 29)
 * Used worldwide by retail scales (Digi, CAS, Toledo, Bizerba, Dibal):
 * - Format: PPCCCCCWWWWWC
 *   PP: Prefix (e.g. 20, 21, 22)
 *   CCCCC: 5-digit Product PLU
 *   WWWWW: 5-digit Weight in Grams (or price in cents)
 *   C: Check digit
 */
export function parseWeightBarcode(barcodeText: string): {
  isWeightBarcode: boolean;
  pluCode: string;
  weightKg: number;
  weightGrams: number;
  rawBarcode: string;
} | null {
  if (!barcodeText) return null;
  const clean = barcodeText.replace(/\D/g, "");

  if ((clean.length === 12 || clean.length === 13) && /^(20|21|22|23|24|25|26|27|28|29)/.test(clean)) {
    const pluCode = clean.slice(2, 7); // 5-digit PLU
    const weightGrams = parseInt(clean.slice(7, 12), 10);
    if (!isNaN(weightGrams) && weightGrams > 0) {
      const weightKg = Number((weightGrams / 1000).toFixed(3));
      return {
        isWeightBarcode: true,
        pluCode,
        weightKg,
        weightGrams,
        rawBarcode: clean
      };
    }
  }

  return null;
}
