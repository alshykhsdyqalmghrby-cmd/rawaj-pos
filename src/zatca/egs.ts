// This device as a ZATCA "EGS unit": onboarding (OTP → compliance CSID → compliance checks →
// production CSID), issuing signed invoices with its own ICV counter and hash chain, and the
// queue that reports/clears them with ZATCA through our server relay.
//
// The private key, counter and chain stay on THIS device (IndexedDB) and are never synced:
// every device that issues invoices is registered as its own EGS unit, as ZATCA requires.
import { safeStorage } from "../utils/storage";
import { robustFetch, getDeviceId } from "../utils/api";
import * as Z from "./einvoice";
import type { Sale, SaleReturn, Settings, StoreCustomer } from "../types";
import { DEFAULT_TAX_CLASSES } from "../data";

export interface ZatcaSettings {
  enabled: boolean;
  env: Z.ZatcaEnv;
  legalName: string; // as on the commercial registration
  vat: string;
  crn: string;
  street: string;
  building: string;
  plot?: string;
  district: string;
  city: string;
  postal: string;
  branch: string; // shown as the EGS branch (OU)
  industry: string;
  zeroRateCode?: string; // exemption code used for 0% items
  zeroRateReason?: string;
}

export const EMPTY_ZATCA: ZatcaSettings = { enabled: false, env: "simulation", legalName: "", vat: "", crn: "", street: "", building: "", district: "", city: "", postal: "", branch: "", industry: "", zeroRateCode: "VATEX-SA-35", zeroRateReason: "Medicines and medical equipment" };

interface Creds { token: string; secret: string; requestId?: string }
export interface DeviceState {
  env: Z.ZatcaEnv;
  privHex: string;
  serial: string;
  commonName: string;
  code: string; // short prefix used in this device's invoice numbers
  compliance?: Creds;
  production?: Creds;
  icv: number;
  pih: string;
  onboardedAt?: string;
  notAfter?: string;
}

export type EStatus = "pending" | "reported" | "cleared" | "warning" | "rejected";
export interface EInvoice {
  id: string; // invoice number on the XML
  uuid: string;
  icv: number;
  hash: string;
  qr: string;
  kind: Z.DocKind;
  profile: Z.Profile;
  source: "pos" | "return" | "credit_invoice" | "credit_note" | "debit_note" | "project";
  ref: string; // sale number / return id / credit invoice number
  billingRef?: string;
  total: number;
  vat: number;
  issuedAt: string;
  status: EStatus;
  messages?: string[];
  attempts: number;
  /** what the printed copy shows: lines at their net (after-discount, before-VAT) unit price */
  print?: { lines: { name: string; qty: number; unit: string; price: number }[]; sub: number; buyer?: string; buyerVat?: string; payment?: string; reason?: string };
  submittedAt?: string;
  env: Z.ZatcaEnv;
  device: string;
}

const devKey = (tenant: string, env: Z.ZatcaEnv) => `nx_t${tenant}_zatca_device_${env}`;
const xmlKey = (tenant: string, id: string) => `nx_t${tenant}_zatca_xml_${id}`;

export function loadDevice(tenant: string, env: Z.ZatcaEnv): DeviceState | null {
  try { const v = safeStorage.getItem(devKey(tenant, env)); return v ? JSON.parse(v) : null; } catch { return null; }
}
const saveDevice = (tenant: string, d: DeviceState) => safeStorage.setItem(devKey(tenant, d.env), JSON.stringify(d));
/** Forget the certificates (to register again) but keep the counter and hash chain: they never restart. */
export function unlinkDevice(tenant: string, env: Z.ZatcaEnv) {
  const d = loadDevice(tenant, env);
  if (!d) return;
  delete d.production;
  delete d.compliance;
  saveDevice(tenant, d);
}
export const getXml = (tenant: string, id: string) => safeStorage.getItem(xmlKey(tenant, id)) || "";

export function deviceReady(tenant: string | null, z?: ZatcaSettings): boolean {
  if (!tenant || !z?.enabled) return false;
  const d = loadDevice(tenant, z.env);
  return !!d?.production?.token;
}

/** Problems that must be fixed before onboarding; ZATCA rejects invoices without these. */
export function sellerProblems(z: ZatcaSettings): string[] {
  const p: string[] = [];
  if (!z.legalName.trim()) p.push("الاسم القانوني للمنشأة");
  if (!/^3\d{13}3$/.test(z.vat)) p.push("الرقم الضريبي (15 رقم يبدأ وينتهي بـ 3)");
  if (!/^\d{10}$/.test(z.crn)) p.push("رقم السجل التجاري (10 أرقام)");
  if (!z.street.trim()) p.push("اسم الشارع");
  if (!/^\d{4}$/.test(z.building)) p.push("رقم المبنى (4 أرقام من العنوان الوطني)");
  if (!z.district.trim()) p.push("الحي");
  if (!z.city.trim()) p.push("المدينة");
  if (!/^\d{5}$/.test(z.postal)) p.push("الرمز البريدي (5 أرقام)");
  return p;
}

const sellerOf = (z: ZatcaSettings): Z.Seller => ({ name: z.legalName.trim(), vat: z.vat, crn: z.crn, street: z.street, building: z.building, plot: z.plot, district: z.district, city: z.city, postal: z.postal, country: "SA" });
const basic = (c: Creds) => btoa(`${c.token}:${c.secret}`);

async function call(env: Z.ZatcaEnv, path: string, body: any, h: { otp?: string; auth?: string; clearance?: "0" | "1" } = {}) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (h.otp) headers["X-Zatca-Otp"] = h.otp;
  if (h.auth) headers["X-Zatca-Auth"] = h.auth;
  if (h.clearance) headers["X-Zatca-Clearance"] = h.clearance;
  const r = await robustFetch(`/api/zatca/${env}/${path}`, { method: "POST", headers, body: JSON.stringify(body) });
  if (r.status === 401) throw new Error("انتهت جلسة الدخول على السيرفر. سجّل الخروج ثم ادخل مرة أخرى.");
  const d = await r.json().catch(() => ({}));
  return { ok: !!d.success, status: Number(d.status) || 0, body: d.body || {} };
}

const messagesOf = (body: any): string[] => {
  const v = body?.validationResults || {};
  const m = [...(v.errorMessages || []), ...(v.warningMessages || [])].map((x: any) => `${x.code || x.category || ""}: ${x.message || ""}`.trim());
  if (!m.length && body?.errors) m.push(...[].concat(body.errors).map((e: any) => `${e.code || ""}: ${e.message || e}`));
  if (!m.length && body?.message) m.push(String(body.message));
  if (!m.length && body?.error) m.push(String(body.error));
  return m;
};

const uuid = () => (crypto as any).randomUUID ? (crypto as any).randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 0x3) | 0x8).toString(16); });

/** Sample documents ZATCA must accept before it issues the production certificate. */
function complianceDocs(z: ZatcaSettings): Z.DocInput[] {
  const seller = sellerOf(z);
  const buyer: Z.Buyer = { name: "Compliance check buyer", vat: "399999999800003", street: "Prince Sultan", building: "1111", district: "Al-Murooj", city: "Riyadh", postal: "12222" };
  const lines: Z.Line[] = [{ name: "Compliance check item", qty: 1, unitPrice: 100, taxRate: 15 }];
  const now = new Date();
  const mk = (kind: Z.DocKind, profile: Z.Profile, n: number): Z.DocInput => ({
    kind, profile, id: `COMP-${n}`, uuid: uuid(), issuedAt: now, icv: n, pih: Z.FIRST_PIH, seller, buyer: profile === "standard" ? buyer : undefined,
    lines, pricesIncludeTax: false, paymentMeans: "10", billingRef: kind === "invoice" ? undefined : "COMP-1", reason: kind === "invoice" ? undefined : "Compliance check"
  });
  return [mk("invoice", "standard", 1), mk("credit", "standard", 2), mk("debit", "standard", 3), mk("invoice", "simplified", 4), mk("credit", "simplified", 5), mk("debit", "simplified", 6)];
}

/** Registers this device with ZATCA. `onStep` reports progress for the screen. */
export async function onboard(tenant: string, z: ZatcaSettings, otp: string, onStep: (msg: string) => void): Promise<DeviceState> {
  const problems = sellerProblems(z);
  if (problems.length) throw new Error(`أكمل بيانات المنشأة أولاً: ${problems.join("، ")}`);
  const devId = getDeviceId().replace(/[^a-zA-Z0-9-]/g, "").slice(0, 36) || uuid();
  const code = `D${devId.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
  const prev = loadDevice(tenant, z.env);
  const d: DeviceState = {
    env: z.env,
    privHex: Z.newPrivateKeyHex(),
    serial: `1-Rawaj|2-POS9|3-${devId}`,
    commonName: `RWJ-${code}-${z.vat}`,
    code,
    // a re-registered device keeps counting: ICV and the hash chain never restart for an EGS
    icv: prev?.icv || 0,
    pih: prev?.pih || Z.FIRST_PIH
  };

  onStep("إنشاء مفتاح التوقيع وطلب الشهادة (CSR)...");
  const csr = Z.buildCsr(d.privHex, {
    env: z.env, commonName: d.commonName, orgUnit: (z.branch || z.city || "Main").slice(0, 64), orgName: z.legalName.slice(0, 64),
    serial: d.serial, vat: z.vat, invoiceTypes: "1100", location: `${z.building} ${z.street}, ${z.district}, ${z.city}`.slice(0, 128), industry: (z.industry || "Retail").slice(0, 64)
  });

  onStep("إرسال الطلب لهيئة الزكاة مع رمز OTP...");
  const c = await call(z.env, "compliance", { csr: csr.base64 }, { otp: otp.trim() });
  if (!c.ok || !c.body.binarySecurityToken) throw new Error(`رفضت الهيئة طلب الشهادة: ${messagesOf(c.body).join(" | ") || c.status}`);
  d.compliance = { token: c.body.binarySecurityToken, secret: c.body.secret, requestId: String(c.body.requestID) };

  onStep("اختبارات المطابقة: إرسال 6 فواتير تجريبية...");
  const cert = Z.readCertificate(d.compliance.token);
  let pih = Z.FIRST_PIH;
  for (const doc of complianceDocs(z)) {
    doc.pih = pih;
    const s = Z.signDocument(doc, { privHex: d.privHex, cert });
    pih = s.hash;
    const r = await call(z.env, "compliance/invoices", { invoiceHash: s.hash, uuid: doc.uuid, invoice: btoaUtf8(s.xml) }, { auth: basic(d.compliance) });
    const status = r.body?.validationResults?.status;
    if (!r.ok || status === "ERROR") throw new Error(`فشل اختبار المطابقة (${doc.profile} ${doc.kind}): ${messagesOf(r.body).join(" | ") || r.status}`);
  }

  onStep("طلب شهادة الإنتاج (Production CSID)...");
  const p = await call(z.env, "production/csids", { compliance_request_id: d.compliance.requestId }, { auth: basic(d.compliance) });
  if (!p.ok || !p.body.binarySecurityToken) throw new Error(`لم تصدر شهادة الإنتاج: ${messagesOf(p.body).join(" | ") || p.status}`);
  d.production = { token: p.body.binarySecurityToken, secret: p.body.secret, requestId: String(p.body.requestID) };
  try { d.notAfter = Z.readCertificate(d.production.token).notAfter; } catch { /* informational only */ }
  d.onboardedAt = new Date().toISOString();
  saveDevice(tenant, d);
  onStep("تم ربط هذا الجهاز بنجاح ✓");
  return d;
}

function btoaUtf8(s: string): string {
  const b = new TextEncoder().encode(s);
  let bin = "";
  for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(bin);
}

// ------------------------------------------------------------------ issuing
const rateOf = (it: { taxRate?: number; taxClassId?: string }, def: number) => {
  if (it.taxRate !== undefined) return it.taxRate;
  if (it.taxClassId) { const tc = DEFAULT_TAX_CLASSES.find((x) => x.id === it.taxClassId); if (tc) return tc.rate; }
  return def;
};
const means = (m: string): Z.DocInput["paymentMeans"] => {
  const c = String(m || "").toLowerCase();
  if (c.includes("card") || c.includes("مدى") || c.includes("شبكة")) return "48";
  if (c.includes("transfer") || c.includes("تحويل")) return "42";
  if (c.includes("credit") || c.includes("آجل")) return "30";
  if (c.includes("cash") || c.includes("نقد")) return "10";
  return "1";
};

export interface IssueInput {
  kind: Z.DocKind;
  source: EInvoice["source"];
  ref: string;
  lines: { name: string; qty: number; price: number; taxRate: number; discountPct?: number; unit?: string }[];
  pricesIncludeTax: boolean;
  buyer?: Z.Buyer;
  charge?: { amount: number; taxRate: number; reason: string };
  payment?: string;
  billingRef?: string;
  billingProfile?: Z.Profile;
  reason?: string;
  total?: number;
  issuedAt?: Date;
}

const hasAddress = (b?: Z.Buyer) => !!(b && b.street && b.building && b.city && b.postal && b.district);

/**
 * Signs one document on this device and stores its XML. Throws when the device is not
 * registered. The caller saves the returned record and the queue submits it.
 */
export function issue(tenant: string, z: ZatcaSettings, inp: IssueInput): EInvoice {
  const d = loadDevice(tenant, z.env);
  if (!d?.production) throw new Error("هذا الجهاز غير مربوط بهيئة الزكاة");
  const cert = Z.readCertificate(d.production.token);
  // Standard (B2B) needs the buyer's VAT number and full national address; otherwise simplified
  const profile: Z.Profile = inp.billingProfile || (inp.buyer?.vat && hasAddress(inp.buyer) ? "standard" : "simplified");
  const icv = d.icv + 1;
  const doc: Z.DocInput = {
    kind: inp.kind,
    profile,
    id: `${d.code}-${String(icv).padStart(6, "0")}`,
    uuid: uuid(),
    issuedAt: inp.issuedAt || new Date(),
    icv,
    pih: d.pih,
    seller: sellerOf(z),
    buyer: inp.buyer,
    lines: inp.lines.map((l) => {
      const zero = l.taxRate === 0;
      return { name: l.name, qty: l.qty, unitPrice: l.price, discountPct: l.discountPct, taxRate: l.taxRate, unit: l.unit, taxCat: zero ? "Z" : "S", exemptionCode: zero ? z.zeroRateCode : undefined, exemptionReason: zero ? z.zeroRateReason : undefined };
    }),
    pricesIncludeTax: inp.pricesIncludeTax,
    charge: inp.charge,
    paymentMeans: means(inp.payment || ""),
    billingRef: inp.billingRef,
    reason: inp.reason,
    payableTarget: inp.total
  };
  const s = Z.signDocument(doc, { privHex: d.privHex, cert });
  // advance the chain FIRST: a signed document consumes its counter even if later rejected
  d.icv = icv;
  d.pih = s.hash;
  saveDevice(tenant, d);
  safeStorage.setItem(xmlKey(tenant, doc.id), s.xml);
  return {
    id: doc.id, uuid: doc.uuid, icv, hash: s.hash, qr: s.qr, kind: inp.kind, profile, source: inp.source, ref: inp.ref, billingRef: inp.billingRef,
    total: s.totals.payable, vat: s.totals.vat, issuedAt: doc.issuedAt.toISOString(), status: "pending", attempts: 0, env: z.env, device: getDeviceId(),
    print: {
      lines: [
        ...inp.lines.map((l, i) => ({ name: l.name, qty: l.qty, unit: l.unit || "", price: l.qty ? Math.round((s.totals.lines[i]?.net ?? 0) / l.qty * 10000) / 10000 : 0 })),
        ...(s.totals.charges ? [{ name: inp.charge?.reason || "رسوم إضافية", qty: 1, unit: "", price: s.totals.charges }] : [])
      ],
      sub: s.totals.taxExcl, buyer: inp.buyer?.name, buyerVat: inp.buyer?.vat, payment: inp.payment, reason: inp.reason
    }
  };
}

// ------------------------------------------------------------------ mapping from the app's records
export function buyerFromCustomer(name: string | undefined, vat: string | undefined, customers: StoreCustomer[]): Z.Buyer | undefined {
  if (!name && !vat) return undefined;
  const c = customers.find((x) => (vat && (x as any).vatNumber === vat) || (name && x.name === name)) as any;
  return {
    name: c?.legalName || name || c?.name, vat: vat || c?.vatNumber,
    street: c?.street, building: c?.building, district: c?.district, city: c?.city, postal: c?.postal, country: "SA"
  };
}

export function saleInput(sale: Sale, settings: Settings, customers: StoreCustomer[]): IssueInput {
  const raw = sale.items.reduce((a, it) => a + it.price * it.qty, 0);
  const discPct = raw > 0 ? Math.min(100, Math.max(0, (sale.disc / raw) * 100)) : 0;
  return {
    kind: "invoice", source: "pos", ref: sale.num,
    lines: sale.items.map((it) => ({ name: it.name, qty: it.qty, price: it.price, taxRate: rateOf(it, settings.taxRate), discountPct: discPct, unit: it.isWeighted ? "KGM" : "PCE" })),
    pricesIncludeTax: !!settings.priceIncludesTax,
    buyer: sale.customerVat ? buyerFromCustomer(sale.customerOrg || sale.customer, sale.customerVat, customers) : undefined,
    charge: sale.extra > 0 ? { amount: sale.extra, taxRate: settings.taxRate, reason: "رسوم إضافية" } : undefined,
    payment: sale.method,
    total: sale.total,
    issuedAt: new Date(sale.date)
  };
}

export function returnInput(r: SaleReturn, sale: Sale | undefined, original: EInvoice | undefined, settings: Settings, customers: StoreCustomer[]): IssueInput {
  const raw = sale ? sale.items.reduce((a, it) => a + it.price * it.qty, 0) : 0;
  const discPct = sale && raw > 0 ? Math.min(100, Math.max(0, (sale.disc / raw) * 100)) : 0;
  return {
    kind: "credit", source: "return", ref: String(r.id),
    lines: r.items.map((it) => {
      const src = sale?.items.find((x) => x.id === it.id);
      return { name: it.name, qty: it.qty, price: it.price, taxRate: src ? rateOf(src, settings.taxRate) : settings.taxRate, discountPct: discPct, unit: src?.isWeighted ? "KGM" : "PCE" };
    }),
    pricesIncludeTax: !!settings.priceIncludesTax,
    buyer: sale?.customerVat ? buyerFromCustomer(sale.customerOrg || sale.customer, sale.customerVat, customers) : undefined,
    payment: r.method,
    billingRef: original?.id || r.saleNum,
    billingProfile: original?.profile,
    reason: r.reason?.trim() || "إرجاع بضاعة | Goods returned",
    total: r.refund,
    issuedAt: new Date(r.date)
  };
}

// ------------------------------------------------------------------ submission queue
/** Sends one pending document. Simplified → reporting, standard → clearance. */
export async function submit(tenant: string, z: ZatcaSettings, e: EInvoice): Promise<EInvoice> {
  const d = loadDevice(tenant, e.env);
  if (!d?.production) return e;
  const xml = getXml(tenant, e.id);
  if (!xml) return { ...e, status: "rejected", messages: ["ملف XML غير موجود على هذا الجهاز"] };
  const clearance = e.profile === "standard";
  try {
    let r = await call(e.env, clearance ? "invoices/clearance/single" : "invoices/reporting/single", { invoiceHash: e.hash, uuid: e.uuid, invoice: btoaUtf8(xml) }, { auth: basic(d.production), clearance: clearance ? "1" : "0" });
    // ZATCA may switch clearance off: then standard documents are reported instead
    if (clearance && r.status === 303) r = await call(e.env, "invoices/reporting/single", { invoiceHash: e.hash, uuid: e.uuid, invoice: btoaUtf8(xml) }, { auth: basic(d.production), clearance: "0" });
    const msgs = messagesOf(r.body);
    const st = String(r.body?.reportingStatus || r.body?.clearanceStatus || "");
    const base = { ...e, attempts: e.attempts + 1, submittedAt: new Date().toISOString(), messages: msgs };
    if (r.status === 200 || r.status === 202 || st === "REPORTED" || st === "CLEARED") {
      if (r.body?.clearedInvoice) {
        // the cleared XML (with ZATCA's stamp) is the legal copy for the buyer; keep it and its QR
        const cleared = decodeB64Utf8(r.body.clearedInvoice);
        safeStorage.setItem(xmlKey(tenant, e.id), cleared);
        const q = cleared.match(/<cbc:ID>QR<\/cbc:ID>[\s\S]*?<cbc:EmbeddedDocumentBinaryObject[^>]*>([^<]+)</);
        if (q) base.qr = q[1];
      }
      return { ...base, status: r.status === 202 || msgs.length ? "warning" : clearance && st !== "REPORTED" ? "cleared" : "reported" };
    }
    if (r.status === 400 || st === "NOT_REPORTED" || st === "NOT_CLEARED") return { ...base, status: "rejected" };
    return { ...base, status: "pending" }; // network/server trouble: retry later
  } catch (err: any) {
    return { ...e, attempts: e.attempts + 1, messages: [String(err?.message || err)], status: "pending" };
  }
}

function decodeB64Utf8(s: string): string {
  const bin = atob(s);
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(b);
}

/** zero-rated (category Z) reasons a 0% line can carry on the e-invoice */
export const ZERO_RATE_CODES: { code: string; ar: string; en: string }[] = [
  { code: "VATEX-SA-32", ar: "تصدير سلع", en: "Export of goods" },
  { code: "VATEX-SA-33", ar: "تصدير خدمات", en: "Export of services" },
  { code: "VATEX-SA-34-1", ar: "النقل الدولي للسلع", en: "The international transport of Goods" },
  { code: "VATEX-SA-34-2", ar: "النقل الدولي للركاب", en: "International transport of passengers" },
  { code: "VATEX-SA-34-3", ar: "خدمات مرتبطة بالنقل الدولي للركاب", en: "Services directly connected and incidental to a Supply of international passenger transport" },
  { code: "VATEX-SA-34-4", ar: "توريد وسائل نقل مؤهلة", en: "Supply of a qualifying means of transport" },
  { code: "VATEX-SA-34-5", ar: "خدمات متعلقة بالسلع أو الركاب المنقولين دوليًا", en: "Any services relating to Goods or passenger transportation, as defined in article twenty five of these Regulations" },
  { code: "VATEX-SA-35", ar: "الأدوية والمعدات الطبية", en: "Medicines and medical equipment" },
  { code: "VATEX-SA-36", ar: "المعادن المؤهلة", en: "Qualifying metals" },
  { code: "VATEX-SA-EDU", ar: "التعليم الخاص للمواطن", en: "Private education to citizen" },
  { code: "VATEX-SA-HEA", ar: "الرعاية الصحية الخاصة للمواطن", en: "Private healthcare to citizen" }
];

export const STATUS_AR: Record<EStatus, string> = { pending: "بانتظار الإرسال", reported: "تم الإبلاغ", cleared: "تم الاعتماد", warning: "مقبولة مع ملاحظات", rejected: "مرفوضة" };
