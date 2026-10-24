/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as XLSX from "xlsx";
import { Product, Sale, CashTransaction } from "../types";

/**
 * Downloads a ready-to-use Arabic/English Excel template (.xlsx) for bulk product import.
 * Contains clear explanatory headers and realistic sample rows.
 */
/**
 * Downloads a ready-to-use Arabic/English Excel template (.xlsx) for bulk product import.
 * Contains clear explanatory headers, scale/weighed products examples, and sample rows.
 */
export function downloadProductExcelTemplate(currency = "ر.س") {
  const sampleRows = [
    {
      "اسم المنتج *": "طماطم بلدي طازجة بالكيلو",
      "الباركود": "200001",
      "القسم / التصنيف": "خضار وفواكه",
      "سعر البيع *": 6.5,
      "سعر الشراء (التكلفة)": 4.0,
      "الكمية في المخزن *": 100,
      "يباع بالميزان (بالكيلو)؟": "نعم",
      "وحدة القياس": "كجم",
      "حد التنبيه للمخزون": 15,
      "الأيقونة (إيموجي)": "🍅",
      "ملاحظات": "صنف موزون بالميزان الإلكتروني"
    },
    {
      "اسم المنتج *": "موز صومالي درجة أولى",
      "الباركود": "200002",
      "القسم / التصنيف": "خضار وفواكه",
      "سعر البيع *": 7.5,
      "سعر الشراء (التكلفة)": 5.0,
      "الكمية في المخزن *": 80,
      "يباع بالميزان (بالكيلو)؟": "نعم",
      "وحدة القياس": "كجم",
      "حد التنبيه للمخزون": 10,
      "الأيقونة (إيموجي)": "🍌",
      "ملاحظات": "موزون بالكيلو"
    },
    {
      "اسم المنتج *": "أرز بسمتي هندي فاخر 5 كجم",
      "الباركود": "628100123451",
      "القسم / التصنيف": "بقالة ومواد غذائية",
      "سعر البيع *": 35.0,
      "سعر الشراء (التكلفة)": 24.5,
      "الكمية في المخزن *": 50,
      "يباع بالميزان (بالكيلو)؟": "لا",
      "وحدة القياس": "حبة",
      "حد التنبيه للمخزون": 10,
      "الأيقونة (إيموجي)": "🍚",
      "ملاحظات": "كيس جاهز قطاعي"
    },
    {
      "اسم المنتج *": "زيت دوار الشمس نقي 1.5 لتر",
      "الباركود": "628100123452",
      "القسم / التصنيف": "زيوت وسمن",
      "سعر البيع *": 16.5,
      "سعر الشراء (التكلفة)": 11.8,
      "الكمية في المخزن *": 40,
      "يباع بالميزان (بالكيلو)؟": "لا",
      "وحدة القياس": "حبة",
      "حد التنبيه للمخزون": 8,
      "الأيقونة (إيموجي)": "🌻",
      "ملاحظات": ""
    },
    {
      "اسم المنتج *": "لحم عجل طازج بالعظم",
      "الباركود": "200003",
      "القسم / التصنيف": "ملحمة ولحوم",
      "سعر البيع *": 65.0,
      "سعر الشراء (التكلفة)": 52.0,
      "الكمية في المخزن *": 35,
      "يباع بالميزان (بالكيلو)؟": "نعم",
      "وحدة القياس": "كجم",
      "حد التنبيه للمخزون": 5,
      "الأيقونة (إيموجي)": "🥩",
      "ملاحظات": "يباع بالوزن"
    },
    {
      "اسم المنتج *": "مياه شرب نقية كرتون (40×330 مل)",
      "الباركود": "628100123453",
      "القسم / التصنيف": "مشروبات ومياه",
      "سعر البيع *": 14.0,
      "سعر الشراء (التكلفة)": 9.5,
      "الكمية في المخزن *": 120,
      "يباع بالميزان (بالكيلو)؟": "لا",
      "وحدة القياس": "كرتون",
      "حد التنبيه للمخزون": 20,
      "الأيقونة (إيموجي)": "💧",
      "ملاحظات": ""
    }
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);

  worksheet["!cols"] = [
    { wch: 32 }, // اسم المنتج
    { wch: 18 }, // الباركود
    { wch: 20 }, // القسم
    { wch: 14 }, // سعر البيع
    { wch: 20 }, // سعر الشراء
    { wch: 18 }, // الكمية
    { wch: 24 }, // يباع بالميزان
    { wch: 14 }, // وحدة القياس
    { wch: 18 }, // حد التنبيه
    { wch: 16 }, // الأيقونة
    { wch: 30 }  // ملاحظات
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "نموذج إضافة المنتجات");

  // Detailed instruction sheet
  const instructionRows = [
    { "دليل تعبئة ملف الإكسل السريع": "1. الأعمدة الأساسية المطلوبة: [اسم المنتج] و [سعر البيع] و [الكمية]." },
    { "دليل تعبئة ملف الإكسل السريع": "2. عمود [الباركود]: اختياري، إذا وضعته سيتم حفظه كما هو، وإذا تركته فارغاً سيولّد النظام تلقائياً باركود لكل صنف." },
    { "دليل تعبئة ملف الإكسل السريع": "3. عمود [سعر الشراء / التكلفة]: لحساب أرباح مبيعاتك وقيمة بضاعة المخزن بدقة." },
    { "دليل تعبئة ملف الإكسل السريع": "4. ميزة الميزان الذكي ⚖️: إذا كتبت (بالكيلو) في اسم المنتج أو في عمود الوحدة أو سميت العمود (الكمية بالكيلو)، سيتعرف النظام عليه فوراً كمنتج ميزان ويضيفه لقسم الموزونات." },
    { "دليل تعبئة ملف الإكسل السريع": "5. يمكنك رفع ملف إكسل خاص بك يحتوي على آلاف الأصناف وسيتعرف البرنامج على أعمدتك تلقائياً حتى لو اختلفت مسمياتها." }
  ];
  const instrWorksheet = XLSX.utils.json_to_sheet(instructionRows);
  instrWorksheet["!cols"] = [{ wch: 95 }];
  XLSX.utils.book_append_sheet(workbook, instrWorksheet, "تعليمات وملاحظات");

  XLSX.writeFile(workbook, "نموذج_إضافة_المنتجات_برق_كاشير.xlsx");
}

/**
 * Normalizes any Arabic or Latin header string to a canonical form:
 * - Lowercase
 * - Strip all harakat (tashkeel)
 * - Map Arabic variants: أ/إ/آ -> ا, ة -> ه, ى -> ي
 * - Strip all whitespace, punctuation, asterisks, brackets, colons, dashes
 */
export function normalizeHeaderKey(key: any): string {
  if (key === undefined || key === null) return "";
  return String(key)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "") // tashkeel
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[\u00A0\s\-_*#():/\\.,\t\r\n\[\]{}]/g, "") // remove all whitespace & punctuation
    .trim();
}

/**
 * Robustly parses barcodes, preserving exact user digits without distortion.
 */
export function cleanBarcode(val: any): string {
  if (val === undefined || val === null) return "";
  let str = String(val).trim();
  if (!str) return "";

  // Convert Eastern Arabic numerals (٠-٩) and Persian (۰-۹) to standard digits
  str = str.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString());
  str = str.replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d).toString());

  // Handle scientific notation e.g. 1.2345E+4 or 6.281001234567E+12
  if (str.includes("e") || str.includes("E")) {
    const n = Number(val);
    if (!isNaN(n)) {
      str = Math.floor(n).toLocaleString("fullwide", { useGrouping: false });
    }
  }

  // Strip trailing .0 if integer barcode e.g. "12345.0"
  if (str.endsWith(".0")) {
    str = str.slice(0, -2);
  }

  // Strip any spaces, tabs, dashes
  return str.replace(/[\s\-_]/g, "");
}

/**
 * Parses raw values (including Arabic numbers, units like 'كيلو', commas, formatted currencies) into clean numbers.
 */
export function cleanNumber(val: any, fallback = 0): number {
  if (val === undefined || val === null || val === "") return fallback;
  if (typeof val === "number") return isNaN(val) ? fallback : val;
  let str = String(val).trim();
  if (!str) return fallback;

  // Convert Arabic-Indic and Persian numerals
  str = str.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString());
  str = str.replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d).toString());

  // Replace Arabic comma (،) with standard comma
  str = str.replace(/،/g, ",");

  // Handle thousands separators vs decimal separators:
  // e.g. "1,250.50" -> remove comma -> "1250.50"
  // e.g. "1.250,50" -> remove dot, replace comma with dot -> "1250.50"
  // e.g. "15,5" -> "15.5"
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(str)) {
    str = str.replace(/,/g, "");
  } else if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(str)) {
    str = str.replace(/\./g, "").replace(/,/g, ".");
  } else if (/^\d+,\d+$/.test(str)) {
    str = str.replace(/,/g, ".");
  }

  // Extract first valid decimal number (handles "10 كيلو", "15.5 كجم", "25 ر.س", "SAR 50", etc.)
  const match = str.match(/-?\d+(\.\d+)?/);
  if (match) {
    const num = parseFloat(match[0]);
    return isNaN(num) ? fallback : num;
  }
  return fallback;
}

/**
 * Checks if a string or header mentions weight / scale / kg / بالكيلو
 */
export function isWeightKeyword(text: any): boolean {
  if (!text) return false;
  const s = String(text).toLowerCase()
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
  return (
    s.includes("كيلو") ||
    s.includes("كجم") ||
    s.includes("بالكيلو") ||
    s.includes("ميزان") ||
    s.includes("موزون") ||
    s.includes("وزن") ||
    /\bkg\b/i.test(s) ||
    /\bkilo\b/i.test(s) ||
    /\bscale\b/i.test(s) ||
    /\bweight\b/i.test(s)
  );
}

/**
 * Searches a row dictionary for a field using specific candidates first,
 * with guard words to prevent false cross-matching between price & cost.
 */
function findRowField(
  normRow: Record<string, { rawHeader: string; val: any }>,
  specificCandidates: string[],
  fallbackCandidates: string[] = [],
  excludeWords: string[] = []
): { value: any; matchedHeader: string } | undefined {
  // 1. Direct match on specific candidates
  for (const c of specificCandidates) {
    const normC = normalizeHeaderKey(c);
    if (normRow[normC] && normRow[normC].val !== undefined && normRow[normC].val !== null && String(normRow[normC].val).trim() !== "") {
      return { value: normRow[normC].val, matchedHeader: normRow[normC].rawHeader };
    }
  }

  // 2. Substring match on specific candidates
  for (const c of specificCandidates) {
    const normC = normalizeHeaderKey(c);
    for (const [k, obj] of Object.entries(normRow)) {
      if ((k.includes(normC) || normC.includes(k)) && obj.val !== undefined && obj.val !== null && String(obj.val).trim() !== "") {
        // Check exclusions
        const hasExcluded = excludeWords.some(ew => k.includes(normalizeHeaderKey(ew)));
        if (!hasExcluded) {
          return { value: obj.val, matchedHeader: obj.rawHeader };
        }
      }
    }
  }

  // 3. Fallback candidates (strictly observing excludeWords)
  for (const c of fallbackCandidates) {
    const normC = normalizeHeaderKey(c);
    for (const [k, obj] of Object.entries(normRow)) {
      if ((k.includes(normC) || normC.includes(k)) && obj.val !== undefined && obj.val !== null && String(obj.val).trim() !== "") {
        const hasExcluded = excludeWords.some(ew => k.includes(normalizeHeaderKey(ew)));
        if (!hasExcluded) {
          return { value: obj.val, matchedHeader: obj.rawHeader };
        }
      }
    }
  }

  return undefined;
}

export interface ParsedExcelResult {
  success: boolean;
  products: Product[];
  totalRetailValue: number;
  totalCostValue: number;
  totalQty: number;
  weighedCount: number;
  errors: string[];
  skippedCount: number;
}

/**
 * Parses an Excel or CSV file buffer/arrayBuffer and returns an array of structured Product objects.
 * Features:
 * - Smart header discovery (finds table headers even if preceded by banners, titles or blank rows).
 * - Full Arabic/English column aliases.
 * - Automatic detection of scale/weighted products (بالميزان / بالكيلو / كجم).
 * - Preserves user barcodes without scientific notation or zero distortion.
 * - Robust numbers parsing (handles Arabic digits, currency labels, decimals).
 */
export async function parseProductsFromExcel(
  fileData: ArrayBuffer | Uint8Array,
  startId = 1
): Promise<ParsedExcelResult> {
  const workbook = XLSX.read(fileData, { type: "array" });
  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    return {
      success: false,
      products: [],
      totalRetailValue: 0,
      totalCostValue: 0,
      totalQty: 0,
      weighedCount: 0,
      errors: ["الملف فارغ أو لا يحتوي على أية أوراق عمل (Sheets)."],
      skippedCount: 0
    };
  }

  // Find the best sheet (prioritize sheets named like "منتجات", "أصناف", "المخزون", or with most rows)
  let bestSheetName = workbook.SheetNames[0];
  let maxRows = 0;

  for (const sName of workbook.SheetNames) {
    const ws = workbook.Sheets[sName];
    if (!ws || !ws["!ref"]) continue;
    const norm = normalizeHeaderKey(sName);
    const isPreferred = norm.includes("منتج") || norm.includes("صنف") || norm.includes("مخز") || norm.includes("product") || norm.includes("item");
    const range = XLSX.utils.decode_range(ws["!ref"]);
    const rowCount = range.e.r - range.s.r + 1;

    if (isPreferred || rowCount > maxRows) {
      bestSheetName = sName;
      maxRows = rowCount;
      if (isPreferred) break;
    }
  }

  const sheet = workbook.Sheets[bestSheetName];
  if (!sheet) {
    return {
      success: false,
      products: [],
      totalRetailValue: 0,
      totalCostValue: 0,
      totalQty: 0,
      weighedCount: 0,
      errors: ["تعذر فتح ورقة العمل داخل ملف الإكسل."],
      skippedCount: 0
    };
  }

  // Convert entire sheet to 2D Array of Arrays (aoa)
  const aoa: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
  if (!aoa || aoa.length === 0) {
    return {
      success: false,
      products: [],
      totalRetailValue: 0,
      totalCostValue: 0,
      totalQty: 0,
      weighedCount: 0,
      errors: ["لم يتم العثور على أي بيانات داخل ورقة العمل."],
      skippedCount: 0
    };
  }

  // SMART HEADER ROW DISCOVERY:
  // Scans the first 15 rows to find the row with the most column header keywords
  const headerKeywords = [
    "اسم", "صنف", "منتج", "سلع", "name", "product", "item", "title",
    "بار", "كود", "رمز", "سيريال", "barcode", "code", "sku",
    "سعر", "بيع", "شراء", "تكل", "price", "cost", "retail", "sale",
    "كمي", "عدد", "رصيد", "مخز", "كيلو", "كجم", "وزن", "ميزان", "qty", "stock", "quantity", "weight"
  ];

  let bestHeaderRowIdx = 0;
  let highestScore = -1;

  for (let r = 0; r < Math.min(aoa.length, 15); r++) {
    const row = aoa[r];
    if (!Array.isArray(row) || row.length === 0) continue;
    let score = 0;
    for (const cell of row) {
      if (cell === undefined || cell === null) continue;
      const normCell = normalizeHeaderKey(cell);
      if (normCell && headerKeywords.some(k => normCell.includes(normalizeHeaderKey(k)))) {
        score++;
      }
    }
    if (score > highestScore && score >= 2) {
      highestScore = score;
      bestHeaderRowIdx = r;
    }
  }

  const rawHeaders: string[] = (aoa[bestHeaderRowIdx] || []).map((h: any) => String(h || "").trim());
  const dataRows = aoa.slice(bestHeaderRowIdx + 1);

  const products: Product[] = [];
  const errors: string[] = [];
  let skipped = 0;
  let currentId = startId;
  const usedBarcodes = new Set<string>();

  dataRows.forEach((rowCells) => {
    if (!Array.isArray(rowCells) || rowCells.length === 0) {
      skipped++;
      return;
    }

    // Build normalized row dictionary: normKey -> { rawHeader, val }
    const normRow: Record<string, { rawHeader: string; val: any }> = {};
    rawHeaders.forEach((rawH, colIdx) => {
      const normH = normalizeHeaderKey(rawH);
      const val = rowCells[colIdx];
      if (normH) {
        normRow[normH] = { rawHeader: rawH, val };
      }
    });

    // Also support fallback positional mapping if headers were absent or single column
    if (Object.keys(normRow).length === 0) {
      rowCells.forEach((c, idx) => {
        normRow[`col${idx}`] = { rawHeader: `col${idx}`, val: c };
      });
    }

    // 1. PRODUCT NAME
    const nameMatch = findRowField(normRow, [
      "اسمالمنتج",
      "اسم المنتج",
      "اسم الصنف",
      "اسمالصنف",
      "اسم السلعة",
      "اسم الماده",
      "الصنف",
      "المنتج",
      "السلعة",
      "البيان",
      "الوصف",
      "الاسم",
      "اسم",
      "name",
      "product_name",
      "productname",
      "item_name",
      "itemname",
      "product",
      "item",
      "title",
      "description"
    ]);

    let name = String(nameMatch?.value || "").trim();
    // If name wasn't found by headers, check first cell of the row
    if (!name && rowCells[0] && typeof rowCells[0] === "string" && isNaN(Number(rowCells[0]))) {
      name = String(rowCells[0]).trim();
    }

    // Ignore empty names or header duplicates
    if (!name || name === "اسم المنتج" || name === "اسم الصنف" || name === "الاسم") {
      skipped++;
      return;
    }

    // 2. BARCODE
    const barcodeMatch = findRowField(normRow, [
      "الباركود",
      "باركود",
      "البار كود",
      "بار كود",
      "كودالمنتج",
      "كود المنتج",
      "كودالصنف",
      "كود الصنف",
      "كودالسلعه",
      "كودالقطعه",
      "رقم الباركود",
      "رقم الصنف",
      "رقم المنتج",
      "رمزالمنتج",
      "رمزالصنف",
      "رمزالباركود",
      "سيريال",
      "الرقم التسلسلي",
      "كود",
      "الكود",
      "رمز",
      "الرمز",
      "barcode",
      "bar_code",
      "bar code",
      "item_barcode",
      "code",
      "itemcode",
      "productcode",
      "sku",
      "upc",
      "ean",
      "serial"
    ]);

    let barcode = cleanBarcode(barcodeMatch?.value);

    // If user provided a valid barcode (e.g. 200001 or 628100123), PRESERVE IT!
    // If user didn't provide one, generate a unique barcode
    if (!barcode) {
      barcode = `628${Date.now().toString().slice(-6)}${String(currentId).padStart(3, "0")}`;
    }
    usedBarcodes.add(barcode);

    // 3. SELLING PRICE
    const priceMatch = findRowField(
      normRow,
      [
        "سعرالبيع",
        "سعر البيع",
        "سعربيع",
        "سعر بيع",
        "سعرالتجزئه",
        "سعر التجزئة",
        "سعرالقطاعي",
        "سعر القطاعي",
        "سعرالمستهلك",
        "سعر المستهلك",
        "سعرالعميل",
        "سعرالبيعنقدا",
        "سعرالوحده",
        "سعر الوحدة",
        "سعر بيع الصنف",
        "sellingprice",
        "selling_price",
        "retailprice",
        "retail_price",
        "saleprice",
        "sale_price",
        "unitprice",
        "unit_price"
      ],
      ["البيع", "بيع", "السعر", "سعر", "price", "retail", "sale"],
      ["شراء", "تكلف", "جمل", "مورد", "توريد", "cost", "buy", "purchase"]
    );
    const price = cleanNumber(priceMatch?.value, 0);

    // 4. PURCHASE COST
    const costMatch = findRowField(
      normRow,
      [
        "سعرالشراء",
        "سعر الشراء",
        "سعرشراء",
        "سعر شراء",
        "سعرالتكلفه",
        "سعر التكلفة",
        "سعرالتكلفة",
        "سعر التكلفه",
        "تكلفةالشراء",
        "تكلفهالشراء",
        "سعرالجمله",
        "سعر الجملة",
        "سعرالمورد",
        "سعرالتوريد",
        "costprice",
        "cost_price",
        "purchaseprice",
        "purchase_price",
        "buyprice",
        "buy_price"
      ],
      ["التكلفه", "التكلفة", "تكلفه", "تكلفة", "الشراء", "شراء", "cost", "purchase", "buy"],
      ["بيع", "تجزئ", "قطاع", "مستهلك", "retail", "sale"]
    );
    const cost = cleanNumber(costMatch?.value, 0);

    // 5. QUANTITY (STOCK / BALANCE / WEIGHT)
    const qtyMatch = findRowField(
      normRow,
      [
        "الكميهفيالمخزن",
        "الكمية في المخزن",
        "الكميهبالمخزن",
        "الكمية بالمخزن",
        "الكميهبالكيلو",
        "الكمية بالكيلو",
        "الكميهبالكيلوجرام",
        "الكمية بالكيلوجرام",
        "كميهبالكيلو",
        "كمية بالكيلو",
        "الوزنبالكيلو",
        "الوزن بالكيلو",
        "وزنبالكيلو",
        "وزن بالكيلو",
        "الوزنبالكجم",
        "الوزنكجم",
        "الوزنكيلو",
        "الوزن",
        "وزن",
        "بالكيلو",
        "كيلو",
        "كجم",
        "كميةالميزان",
        "وزنالميزان",
        "رصيدبالكيلو",
        "weight",
        "weight_kg",
        "qty_kg",
        "الكميهالحاليه",
        "الكمية الحالية",
        "الكميهالمتاحه",
        "الكمية المتاحة",
        "الكميهالمتوفره",
        "الكمية المتوفرة",
        "رصيدالمخزن",
        "رصيد اول المده",
        "رصيد أول المدة",
        "الكميهبالمستودع",
        "الكمية بالمستودع",
        "كميةالمخزون",
        "الكميه",
        "الكمية",
        "كميه",
        "كمية",
        "الرصيد",
        "رصيد",
        "المخزون",
        "مخزون",
        "العدد",
        "عدد",
        "qty",
        "quantity",
        "stock",
        "count",
        "balance"
      ]
    );

    const qtyRawVal = qtyMatch?.value;
    const qty = cleanNumber(qtyRawVal, 0);

    // 6. SCALE / WEIGHTED DETECTION (بالميزان / بالكيلو / كجم)
    // Explicit user request: when user writes "بالكيلو" in Excel, automatically register as scale product!
    const weightedColMatch = findRowField(normRow, [
      "يباعبالميزان",
      "يباع بالميزان",
      "يباعبالوزن",
      "يباع بالوزن",
      "يباعبالكيلو",
      "يباع بالكيلو",
      "ميزان",
      "الميزان",
      "موزون",
      "وزن",
      "بالكيلو",
      "بيع بالكيلو",
      "نوع البيع",
      "طريقة البيع",
      "isweighted",
      "weighted",
      "scale",
      "is_scale",
      "by_weight",
      "by_kg"
    ]);

    const unitMatch = findRowField(normRow, [
      "وحدهالقياس",
      "وحدة القياس",
      "الوحده",
      "الوحدة",
      "نوعالوحده",
      "نوع الوحدة",
      "وحده",
      "وحدة",
      "unit",
      "uom"
    ]);

    const weightedColStr = String(weightedColMatch?.value || "").toLowerCase();
    const unitStr = String(unitMatch?.value || "").toLowerCase();
    const qtyHeaderStr = String(qtyMatch?.matchedHeader || "").toLowerCase();
    const qtyRawStr = String(qtyRawVal || "").toLowerCase();
    const nameLower = name.toLowerCase();

    // Dedicated weight/quantity headers (e.g. "الكمية بالكيلو", "الوزن بالكيلو", "وزن", "الوزن")
    const isDedicatedWeightQtyHeader = 
      qtyHeaderStr.includes("كيلو") || 
      qtyHeaderStr.includes("كجم") || 
      qtyHeaderStr.includes("بالكيلو") || 
      qtyHeaderStr.includes("وزن") || 
      qtyHeaderStr.includes("weight");

    // Check cell value of boolean/status columns (e.g. "يباع بالميزان: نعم")
    const isWeightedByColValue = 
      weightedColStr.includes("نعم") || 
      weightedColStr.includes("yes") || 
      weightedColStr.includes("true") || 
      weightedColStr === "1" || 
      weightedColStr.includes("صح") || 
      isWeightKeyword(weightedColStr);

    const isWeightedByUnit = isWeightKeyword(unitStr);
    const isWeightedByQtyValue = isWeightKeyword(qtyRawStr);
    const isWeightedByName = isWeightKeyword(nameLower);

    const isWeighted = 
      isDedicatedWeightQtyHeader || 
      isWeightedByColValue || 
      isWeightedByUnit || 
      isWeightedByQtyValue || 
      isWeightedByName;

    // 7. UNIT (كجم للميزان، أو حبة / كرتون / درزن للقطاعي)
    let unit = "حبة";
    if (unitMatch?.value) {
      unit = String(unitMatch.value).trim();
    } else if (isWeighted) {
      unit = "كجم";
    }

    // Standardize weight units
    if (isWeighted && (unit === "حبة" || isWeightKeyword(unit))) {
      unit = "كجم";
    }

    // 8. CATEGORY
    const categoryMatch = findRowField(normRow, [
      "القسمالتصنيف",
      "القسم / التصنيف",
      "القسم",
      "التصنيف",
      "الفئه",
      "الفئة",
      "المجموعه",
      "المجموعة",
      "category",
      "group",
      "cat"
    ]);

    let category = String(categoryMatch?.value || "").trim();
    if (!category) {
      if (isWeighted) {
        category = "خضار وفواكه وموزونات";
      } else {
        category = "عام";
      }
    }

    // 9. MINIMUM STOCK ALERT
    const minQtyMatch = findRowField(normRow, [
      "الحدالادني",
      "الحد الادني",
      "الحدالادنى",
      "الحد الأدنى",
      "حدالتنبيهللمخزون",
      "حدالتنبيه",
      "حد التنبيه",
      "ادني",
      "ادنى",
      "minqty",
      "minquantity",
      "min",
      "alertlimit",
      "alert"
    ]);
    const minQty = cleanNumber(minQtyMatch?.value, isWeighted ? 5 : 5);

    // 10. EMOJI
    const emojiMatch = findRowField(normRow, [
      "الايقونه",
      "الأيقونة",
      "الرمز",
      "emoji",
      "icon"
    ]);
    let emoji = String(emojiMatch?.value || "").trim();

    if (!emoji || emoji.length > 4) {
      if (isWeighted) {
        if (name.includes("لحم") || name.includes("دجاج") || name.includes("كباب")) emoji = "🥩";
        else if (name.includes("تفاح")) emoji = "🍎";
        else if (name.includes("موز")) emoji = "🍌";
        else if (name.includes("طماطم")) emoji = "🍅";
        else if (name.includes("خيار") || name.includes("خضار")) emoji = "🥒";
        else if (name.includes("برتقال") || name.includes("ليمون")) emoji = "🍊";
        else if (name.includes("مكسرات") || name.includes("فستق")) emoji = "🥜";
        else if (name.includes("قهوة") || name.includes("بن")) emoji = "☕";
        else if (name.includes("سمك") || name.includes("روبيان")) emoji = "🐟";
        else if (name.includes("جبن") || name.includes("رومي")) emoji = "🧀";
        else emoji = "⚖️";
      } else if (category.includes("خضار") || category.includes("فواكه")) {
        emoji = "🍎";
      } else if (category.includes("لحوم") || category.includes("دواجن")) {
        emoji = "🥩";
      } else if (category.includes("مشروب") || category.includes("عصير") || category.includes("مياه")) {
        emoji = "🥤";
      } else if (category.includes("حلويات") || category.includes("شوكولاتة")) {
        emoji = "🍫";
      } else if (category.includes("مخبوزات") || category.includes("خبز")) {
        emoji = "🥖";
      } else if (name.includes("قهوة") || name.includes("شاي") || name.includes("كافيه")) {
        emoji = "☕";
      } else {
        emoji = "📦";
      }
    }

    const descMatch = findRowField(normRow, ["ملاحظات", "الوصف", "notes", "description", "desc"]);
    const desc = String(descMatch?.value || "").trim();

    const product: Product = {
      id: currentId++,
      name,
      barcode,
      category,
      price,
      cost,
      qty,
      minQty,
      emoji,
      isWeighted,
      unit,
      desc: desc || undefined
    };

    products.push(product);
  });

  const totalRetailValue = products.reduce((acc, p) => acc + (p.price * p.qty), 0);
  const totalCostValue = products.reduce((acc, p) => acc + (p.cost * p.qty), 0);
  const totalQty = products.reduce((acc, p) => acc + p.qty, 0);
  const weighedCount = products.filter(p => p.isWeighted).length;

  return {
    success: products.length > 0,
    products,
    totalRetailValue,
    totalCostValue,
    totalQty,
    weighedCount,
    errors,
    skippedCount: skipped
  };
}

/**
 * Exports all active store products into a clean Excel (.xlsx) file.
 */
export function exportProductsToExcel(products: Product[], storeName: string, currency = "ر.س") {
  const active = products.filter(p => !p.is_deleted);
  const rows = active.map((p, idx) => ({
    "م": idx + 1,
    "اسم المنتج": p.name,
    "الباركود": p.barcode || "",
    "القسم": p.category || "عام",
    [`سعر البيع (${currency})`]: p.price,
    [`سعر التكلفة (${currency})`]: p.cost || 0,
    "الكمية الحالية بالمخزن": p.qty,
    "الوحدة": p.unit || "حبة",
    "يباع بالوزن؟": p.isWeighted ? "نعم" : "لا",
    [`إجمالي قيمة المخزون بيع (${currency})`]: (p.price * p.qty),
    [`إجمالي قيمة المخزون تكلفة (${currency})`]: ((p.cost || 0) * p.qty),
    "حد التنبيه": p.minQty ?? 5,
    "الأيقونة": p.emoji || "📦",
    "ملاحظات": p.desc || ""
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);

  worksheet["!cols"] = [
    { wch: 6 },
    { wch: 32 },
    { wch: 18 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
    { wch: 22 },
    { wch: 12 },
    { wch: 14 },
    { wch: 26 },
    { wch: 26 },
    { wch: 12 },
    { wch: 10 },
    { wch: 25 }
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "كتالوج المنتجات");

  // Summary sheet
  const totalRetail = active.reduce((sum, p) => sum + (p.price * p.qty), 0);
  const totalCost = active.reduce((sum, p) => sum + ((p.cost || 0) * p.qty), 0);
  const totalQty = active.reduce((sum, p) => sum + p.qty, 0);

  const summaryRows = [
    { "بيان المستودع والمخزن": "اسم المنشأة / المتجر", "القيمة الإجمالية": storeName },
    { "بيان المستودع والمخزن": "تاريخ تصدير التقرير", "القيمة الإجمالية": new Date().toLocaleString("ar-SA") },
    { "بيان المستودع والمخزن": "إجمالي عدد أصناف المنتجات", "القيمة الإجمالية": `${active.length} صنف` },
    { "بيان المستودع والمخزن": "إجمالي عدد القطع والكميات بالمخزن", "القيمة الإجمالية": `${totalQty} قطعة / وحدة` },
    { "بيان المستودع والمخزن": `إجمالي فلوس وقيمة المخزون بسعر البيع (${currency})`, "القيمة الإجمالية": `${totalRetail.toFixed(2)} ${currency}` },
    { "بيان المستودع والمخزن": `إجمالي قيمة المخزون بسعر التكلفة (${currency})`, "القيمة الإجمالية": `${totalCost.toFixed(2)} ${currency}` },
    { "بيان المستودع والمخزن": `صافي الربح المتوقع في المستودع (${currency})`, "القيمة الإجمالية": `${(totalRetail - totalCost).toFixed(2)} ${currency}` }
  ];
  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  summarySheet["!cols"] = [{ wch: 45 }, { wch: 35 }];
  XLSX.utils.book_append_sheet(workbook, summarySheet, "ملخص القيمة المالية للمخزون");

  const todayStr = new Date().toISOString().slice(0, 10);
  const cleanStore = storeName.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, "_");
  XLSX.writeFile(workbook, `منتجات_${cleanStore}_${todayStr}.xlsx`);
}

/**
 * Exports Daily Sales & Transactions into a readable Excel (.xlsx) file (NO CRYPTIC CODES!).
 */
export function exportDailyTransactionsToExcel(
  sales: Sale[],
  transactions: CashTransaction[],
  storeName: string,
  currency = "ر.س",
  targetDate?: string // YYYY-MM-DD
) {
  const filterDate = targetDate || new Date().toISOString().slice(0, 10);

  // Filter sales for this date or all if none
  const filteredSales = sales.filter(s => {
    if (!targetDate) return true;
    try {
      return s.date && s.date.startsWith(filterDate);
    } catch {
      return false;
    }
  });

  const salesRows = filteredSales.map((s, idx) => {
    let methodArabic = "نقداً (كاش)";
    if (s.method === "card") methodArabic = "بطاقة (شبكة / مدى)";
    else if (s.method === "transfer") methodArabic = "تحويل بنكي";
    else if (s.method === "mixed") methodArabic = "دفع مجزأ / مختلط";
    else if (s.method === "debt") methodArabic = "آجل (دين عميل)";

    const itemsSummary = (s.items || [])
      .map(it => `${it.name} (عدد: ${it.qty} × ${it.price})`)
      .join(" + ");

    return {
      "رقم الفاتورة": s.num || "",
      "تاريخ ووقت الفاتورة": s.date ? new Date(s.date).toLocaleString("ar-SA") : "",
      "الكاشير / الموظف": s.cashier || "الكاشير العام",
      "طريقة الدفع": methodArabic,
      [`الإجمالي قبل الضريبة (${currency})`]: s.sub !== undefined ? Number(s.sub.toFixed(2)) : Number((s.total - (s.tax || 0)).toFixed(2)),
      [`مبلغ الضريبة (${currency})`]: s.tax ? Number(s.tax.toFixed(2)) : 0,
      [`الإجمالي النهائي للفاتورة (${currency})`]: Number(s.total.toFixed(2)),
      "تفاصيل الأصناف المباعة": itemsSummary
    };
  });

  // Filter transactions for this date or all
  const filteredTrans = transactions.filter(t => {
    if (!targetDate) return true;
    try {
      return t.date && t.date.startsWith(filterDate);
    } catch {
      return false;
    }
  });

  const transRows = filteredTrans.map((t, idx) => {
    let typeArabic = "مصروف / سحب";
    if (t.type === "in") typeArabic = "إيداع نقدي";
    else if (t.type === "supplier_pay") typeArabic = "سداد مورد";
    else if (t.type === "salary") typeArabic = "راتب / سلفة موظف";
    else if (t.type === "debt_collect") typeArabic = "تحصيل دين عميل";

    return {
      "م": idx + 1,
      "التاريخ والوقت": t.date ? new Date(t.date).toLocaleString("ar-SA") : "",
      "نوع الحركة": typeArabic,
      [`المبلغ (${currency})`]: Number(t.amount.toFixed(2)),
      "بيان وشرح الحركة": t.desc || "",
      "المسؤول / الكاشير": t.cashier || ""
    };
  });

  const workbook = XLSX.utils.book_new();

  // Sheet 1: Sales
  const salesSheet = XLSX.utils.json_to_sheet(salesRows);
  salesSheet["!cols"] = [
    { wch: 18 },
    { wch: 22 },
    { wch: 18 },
    { wch: 18 },
    { wch: 20 },
    { wch: 16 },
    { wch: 22 },
    { wch: 45 }
  ];
  XLSX.utils.book_append_sheet(workbook, salesSheet, "فواتير المبيعات");

  // Sheet 2: Transactions
  const transSheet = XLSX.utils.json_to_sheet(transRows);
  transSheet["!cols"] = [
    { wch: 6 },
    { wch: 22 },
    { wch: 18 },
    { wch: 16 },
    { wch: 35 },
    { wch: 18 }
  ];
  XLSX.utils.book_append_sheet(workbook, transSheet, "حركات الصندوق والمصروفات");

  // Sheet 3: Daily Balance Summary
  const totalSales = filteredSales.reduce((acc, s) => acc + (s.total || 0), 0);
  const totalTax = filteredSales.reduce((acc, s) => acc + (s.tax || 0), 0);
  const cashSales = filteredSales.filter(s => s.method === "cash").reduce((acc, s) => acc + (s.total || 0), 0);
  const cardSales = filteredSales.filter(s => s.method === "card").reduce((acc, s) => acc + (s.total || 0), 0);
  const transOut = filteredTrans.filter(t => t.type === "out" || t.type === "supplier_pay" || t.type === "salary").reduce((acc, t) => acc + t.amount, 0);
  const transIn = filteredTrans.filter(t => t.type === "in" || t.type === "debt_collect").reduce((acc, t) => acc + t.amount, 0);

  const balanceRows = [
    { "البند": "اسم المتجر", "المبلغ / التفاصيل": storeName },
    { "البند": "تاريخ التقرير", "المبلغ / التفاصيل": filterDate },
    { "البند": "إجمالي عدد الفواتير المنجزة", "المبلغ / التفاصيل": `${filteredSales.length} فاتورة` },
    { "البند": `إجمالي المبيعات الإجمالية (${currency})`, "المبلغ / التفاصيل": `${totalSales.toFixed(2)} ${currency}` },
    { "البند": `إجمالي الضريبة المحصلة (${currency})`, "المبلغ / التفاصيل": `${totalTax.toFixed(2)} ${currency}` },
    { "البند": `المبيعات النقدية (الكاش) (${currency})`, "المبلغ / التفاصيل": `${cashSales.toFixed(2)} ${currency}` },
    { "البند": `مبيعات الشبكة والبطاقات (${currency})`, "المبلغ / التفاصيل": `${cardSales.toFixed(2)} ${currency}` },
    { "البند": `إجمالي المصروفات والمسحوبات (${currency})`, "المبلغ / التفاصيل": `-${transOut.toFixed(2)} ${currency}` },
    { "البند": `إجمالي الإيداعات والتحصيلات (${currency})`, "المبلغ / التفاصيل": `+${transIn.toFixed(2)} ${currency}` },
    { "البند": `صافي التدفق النقدي للصندوق (${currency})`, "المبلغ / التفاصيل": `${(cashSales + transIn - transOut).toFixed(2)} ${currency}` }
  ];

  const balanceSheet = XLSX.utils.json_to_sheet(balanceRows);
  balanceSheet["!cols"] = [{ wch: 35 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(workbook, balanceSheet, "ملخص ختام اليومية");

  const cleanStore = storeName.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, "_");
  XLSX.writeFile(workbook, `يومية_${cleanStore}_${filterDate}.xlsx`);
}
