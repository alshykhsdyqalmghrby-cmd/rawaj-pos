// ZATCA (Fatoora) Phase 2 e-invoice engine: key + CSR, UBL 2.1 XML, invoice hash,
// XAdES cryptographic stamp, and the 9-tag QR code.
//
// Every rule below was checked against ZATCA's own signed sample invoices
// (SDK 238-R3.4.8 Data/Samples): invoice hash = SHA-256 of the C14N document without
// UBLExtensions / cac:Signature / QR reference; the signature is ECDSA-secp256k1 over that
// hash; certificate and signed-properties digests are base64(hex(sha256(...))).
//
// Runs unchanged in the browser, the phone app, the Windows app and Node.
import { secp256k1 } from "@noble/curves/secp256k1";
import { sha256 } from "@noble/hashes/sha256";
import * as A from "./asn1";

const enc = new TextEncoder();
const b64 = A.toB64;
const sha256b64 = (s: string) => b64(sha256(enc.encode(s)));
const sha256hexB64 = (s: string) => b64(enc.encode(A.toHex(sha256(enc.encode(s)))));

export type ZatcaEnv = "sandbox" | "simulation" | "production";
export const ZATCA_BASE: Record<ZatcaEnv, string> = {
  sandbox: "https://gw-fatoora.zatca.gov.sa/e-invoicing/developer-portal",
  simulation: "https://gw-fatoora.zatca.gov.sa/e-invoicing/simulation",
  production: "https://gw-fatoora.zatca.gov.sa/e-invoicing/core"
};
const TEMPLATE: Record<ZatcaEnv, string> = { sandbox: "TSTZATCA-Code-Signing", simulation: "PREZATCA-Code-Signing", production: "ZATCA-Code-Signing" };

/** PIH of the very first invoice of every EGS unit: base64(hex(sha256("0"))). */
export const FIRST_PIH = "NWZlY2ViNjZmZmM4NmYzOGQ5NTI3ODZjNmQ2OTZjNzljMmRiYzIzOWRkNGU5MWI0NjcyOWQ3M2EyN2ZiNTdlOQ==";

// ---------------------------------------------------------------- keys & CSR
export function newPrivateKeyHex(): string {
  return A.toHex(secp256k1.utils.randomPrivateKey());
}
const hexToBytes = (h: string) => Uint8Array.from(h.match(/.{2}/g)!.map((x) => parseInt(x, 16)));

export interface CsrInput {
  env: ZatcaEnv;
  commonName: string; // unique name of this device (EGS unit)
  orgUnit: string; // branch name, or the 10-digit TIN for a VAT group
  orgName: string; // taxpayer name
  serial: string; // "1-<solution>|2-<model/version>|3-<device serial>"
  vat: string; // 15 digits
  invoiceTypes: "1100" | "1000" | "0100"; // standard+simplified / standard only / simplified only
  location: string; // registered address of the branch
  industry: string; // business category
}

/** PKCS#10 CSR for ZATCA onboarding, as the base64 of its PEM text (the form the API expects). */
export function buildCsr(privHex: string, i: CsrInput): { pem: string; base64: string } {
  const priv = hexToBytes(privHex);
  const pub = secp256k1.getPublicKey(priv, false);
  const spki = A.seq(A.seq(A.oid("1.2.840.10045.2.1"), A.oid("1.3.132.0.10")), A.bitString(pub));
  const rdn = (o: string, v: string) => A.set(A.seq(A.oid(o), A.utf8(v)));
  const subject = A.seq(
    A.set(A.seq(A.oid("2.5.4.6"), A.printable("SA"))),
    rdn("2.5.4.11", i.orgUnit),
    rdn("2.5.4.10", i.orgName),
    rdn("2.5.4.3", i.commonName)
  );
  const dirName = A.seq(
    rdn("2.5.4.4", i.serial), // SN
    rdn("0.9.2342.19200300.100.1.1", i.vat), // UID
    rdn("2.5.4.12", i.invoiceTypes), // title
    rdn("2.5.4.26", i.location), // registeredAddress
    rdn("2.5.4.15", i.industry) // businessCategory
  );
  const exts = A.seq(
    A.seq(A.oid("1.3.6.1.4.1.311.20.2"), A.octet(A.printable(TEMPLATE[i.env]))),
    A.seq(A.oid("2.5.29.17"), A.octet(A.seq(A.ctx(4, dirName))))
  );
  const attrs = A.ctx(0, A.seq(A.oid("1.2.840.113549.1.9.14"), A.set(exts)));
  const info = A.seq(A.int(0), subject, spki, attrs);
  const sig = secp256k1.sign(sha256(info), priv, { lowS: true }).toDERRawBytes();
  const der = A.seq(info, A.seq(A.oid("1.2.840.10045.4.3.2")), A.bitString(sig));
  const pem = `-----BEGIN CERTIFICATE REQUEST-----\n${b64(der).match(/.{1,64}/g)!.join("\n")}\n-----END CERTIFICATE REQUEST-----\n`;
  return { pem, base64: b64(enc.encode(pem)) };
}

// ---------------------------------------------------------------- certificate
export interface CertInfo { base64: string; issuer: string; serial: string; publicKeyDer: Uint8Array; signature: Uint8Array; notAfter?: string }

const RDN_NAMES: Record<string, string> = { "2.5.4.3": "CN", "2.5.4.6": "C", "2.5.4.10": "O", "2.5.4.11": "OU", "2.5.4.7": "L", "2.5.4.8": "ST", "0.9.2342.19200300.100.1.25": "DC", "1.2.840.113549.1.9.1": "E" };

/** Reads the CSID certificate ZATCA returns (binarySecurityToken is base64 of the base64 DER). */
export function readCertificate(binarySecurityToken: string): CertInfo {
  const certB64 = new TextDecoder().decode(A.fromB64(binarySecurityToken)).trim();
  const der = A.fromB64(certB64);
  const [cert] = A.parse(der);
  const [tbs, , sigBits] = cert.children!;
  const t = tbs.children!;
  const k = t[0].tag === 0xa0 ? 1 : 0;
  const serialBytes = A.content(t[k]);
  let serial = 0n;
  for (const b of serialBytes) serial = serial * 256n + BigInt(b);
  const issuerParts = t[k + 2].children!.map((setNode) => {
    const [o, v] = setNode.children![0].children!;
    const name = RDN_NAMES[A.oidToString(A.content(o))] || A.oidToString(A.content(o));
    return `${name}=${new TextDecoder().decode(A.content(v))}`;
  });
  const validity = t[k + 3].children!;
  const notAfter = new TextDecoder().decode(A.content(validity[1]));
  return {
    base64: certB64,
    issuer: issuerParts.reverse().join(", "),
    serial: serial.toString(),
    publicKeyDer: t[k + 5].bytes,
    signature: A.content(sigBits).subarray(1),
    notAfter
  };
}

// ---------------------------------------------------------------- XML model
export type DocKind = "invoice" | "credit" | "debit";
export type Profile = "simplified" | "standard";
export type TaxCat = "S" | "Z" | "E" | "O";

export interface Address { street?: string; building?: string; plot?: string; district?: string; city?: string; postal?: string; country?: string }
export interface Seller extends Address { name: string; vat: string; crn?: string; idScheme?: "CRN" | "MOM" | "MLS" | "700" | "SAG" | "OTH" }
export interface Buyer extends Address { name?: string; vat?: string; otherId?: string; otherIdScheme?: "TIN" | "CRN" | "MOM" | "MLS" | "700" | "SAG" | "NAT" | "GCC" | "IQA" | "PAS" | "OTH" }
export interface Line { name: string; qty: number; unitPrice: number; discountPct?: number; taxRate: number; taxCat?: TaxCat; exemptionCode?: string; exemptionReason?: string; unit?: string }

export interface DocInput {
  kind: DocKind;
  profile: Profile;
  id: string; // invoice number, unique per seller
  uuid: string;
  issuedAt: Date; // issue date + time (local)
  icv: number;
  pih: string;
  seller: Seller;
  buyer?: Buyer;
  lines: Line[];
  pricesIncludeTax: boolean;
  charge?: { amount: number; reason: string; taxRate: number }; // e.g. delivery/service amount
  paymentMeans?: "10" | "30" | "42" | "48" | "1"; // cash, credit, bank transfer, card, not defined
  billingRef?: string; // original invoice number (credit/debit notes)
  reason?: string; // why a credit/debit note was issued
  supplyDate?: string; // YYYY-MM-DD (standard invoices)
  payableTarget?: number; // the exact total charged at the till; a few halalas of rounding become PayableRoundingAmount
}

export interface Totals { lineExt: number; charges: number; taxExcl: number; vat: number; taxIncl: number; rounding: number; payable: number; lines: { net: number; vat: number; price: number }[]; subtotals: { cat: TaxCat; rate: number; taxable: number; vat: number }[] }

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const f2 = (n: number) => r2(n).toFixed(2);
const pct = (n: number) => (Math.round(n * 100) / 100).toFixed(2);
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\r/g, "&#xD;");
const two = (n: number) => String(n).padStart(2, "0");
export const issueDate = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const issueTime = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;

export function computeTotals(doc: DocInput): Totals {
  const lines = doc.lines.map((l) => {
    const rate = l.taxCat && l.taxCat !== "S" ? 0 : l.taxRate;
    const unitNet = doc.pricesIncludeTax ? l.unitPrice / (1 + rate / 100) : l.unitPrice;
    const price = unitNet * (1 - (l.discountPct || 0) / 100);
    const net = r2(price * l.qty);
    return { net, vat: r2((net * rate) / 100), price, rate, cat: (l.taxCat || "S") as TaxCat };
  });
  const lineExt = r2(lines.reduce((a, l) => a + l.net, 0));
  let charges = 0;
  const groups = new Map<string, { cat: TaxCat; rate: number; taxable: number }>();
  for (const l of lines) {
    const k = `${l.cat}|${l.rate}`;
    const g = groups.get(k) || { cat: l.cat, rate: l.rate, taxable: 0 };
    g.taxable = r2(g.taxable + l.net);
    groups.set(k, g);
  }
  if (doc.charge && doc.charge.amount > 0) {
    const cr = doc.charge.taxRate;
    charges = r2(doc.pricesIncludeTax ? doc.charge.amount / (1 + cr / 100) : doc.charge.amount);
    const k = `S|${cr}`;
    const g = groups.get(k) || { cat: "S" as TaxCat, rate: cr, taxable: 0 };
    g.taxable = r2(g.taxable + charges);
    groups.set(k, g);
  }
  const subtotals = [...groups.values()].map((g) => ({ ...g, vat: r2((g.taxable * g.rate) / 100) }));
  const vat = r2(subtotals.reduce((a, s) => a + s.vat, 0));
  const taxExcl = r2(lineExt + charges);
  const taxIncl = r2(taxExcl + vat);
  let rounding = 0;
  if (doc.payableTarget !== undefined) {
    const d = r2(doc.payableTarget - taxIncl);
    if (Math.abs(d) <= 0.05) rounding = d; // absorb till rounding only, never a real difference
  }
  return { lineExt, charges, taxExcl, vat, taxIncl, rounding, payable: r2(taxIncl + rounding), lines: lines.map(({ net, vat: v, price }) => ({ net, vat: v, price })), subtotals };
}

const TYPE_CODE: Record<DocKind, string> = { invoice: "388", credit: "381", debit: "383" };
const NS = 'xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"';

function addressXml(a: Address, ind: string): string {
  const row = (tag: string, v?: string) => (v ? `${ind}    <cbc:${tag}>${esc(v)}</cbc:${tag}>\n` : "");
  return `${ind}<cac:PostalAddress>\n` +
    row("StreetName", a.street) + row("BuildingNumber", a.building) + row("PlotIdentification", a.plot) +
    row("CitySubdivisionName", a.district) + row("CityName", a.city) + row("PostalZone", a.postal) +
    `${ind}    <cac:Country>\n${ind}        <cbc:IdentificationCode>${esc(a.country || "SA")}</cbc:IdentificationCode>\n${ind}    </cac:Country>\n` +
    `${ind}</cac:PostalAddress>\n`;
}

function taxCategoryXml(ind: string, cat: TaxCat, rate: number, reason?: { code?: string; text?: string }, withScheme = true): string {
  const sch = withScheme ? ' schemeAgencyID="6" schemeID="UN/ECE 5305"' : "";
  const sch2 = withScheme ? ' schemeAgencyID="6" schemeID="UN/ECE 5153"' : "";
  return `${ind}<cbc:ID${sch}>${cat}</cbc:ID>\n${ind}<cbc:Percent>${pct(rate)}</cbc:Percent>\n` +
    (reason?.code ? `${ind}<cbc:TaxExemptionReasonCode>${esc(reason.code)}</cbc:TaxExemptionReasonCode>\n` : "") +
    (reason?.text ? `${ind}<cbc:TaxExemptionReason>${esc(reason.text)}</cbc:TaxExemptionReason>\n` : "") +
    `${ind}<cac:TaxScheme>\n${ind}    <cbc:ID${sch2}>VAT</cbc:ID>\n${ind}</cac:TaxScheme>\n`;
}

/**
 * Builds the UBL XML in C14N canonical form (no empty-element shorthand, namespaces on the
 * root, escaped text), WITHOUT the UBLExtensions, QR and cac:Signature parts. Its SHA-256 is
 * therefore the invoice hash ZATCA computes after its own transforms.
 */
export function buildUnsignedXml(doc: DocInput, t = computeTotals(doc)): { pure: string; splitAt: number; totals: Totals } {
  const C = 'currencyID="SAR"';
  const name = doc.profile === "standard" ? "0100000" : "0200000";
  const s = doc.seller;
  const b = doc.buyer || {};
  const reasonOf = (l: Line) => (l.taxCat && l.taxCat !== "S" ? { code: l.exemptionCode, text: l.exemptionReason } : undefined);

  let x = `<Invoice ${NS}>\n`;
  x += `    <cbc:ProfileID>reporting:1.0</cbc:ProfileID>\n`;
  x += `    <cbc:ID>${esc(doc.id)}</cbc:ID>\n`;
  x += `    <cbc:UUID>${esc(doc.uuid)}</cbc:UUID>\n`;
  x += `    <cbc:IssueDate>${issueDate(doc.issuedAt)}</cbc:IssueDate>\n`;
  x += `    <cbc:IssueTime>${issueTime(doc.issuedAt)}</cbc:IssueTime>\n`;
  x += `    <cbc:InvoiceTypeCode name="${name}">${TYPE_CODE[doc.kind]}</cbc:InvoiceTypeCode>\n`;
  x += `    <cbc:DocumentCurrencyCode>SAR</cbc:DocumentCurrencyCode>\n`;
  x += `    <cbc:TaxCurrencyCode>SAR</cbc:TaxCurrencyCode>\n`;
  if (doc.kind !== "invoice") {
    x += `    <cac:BillingReference>\n        <cac:InvoiceDocumentReference>\n            <cbc:ID>${esc(doc.billingRef || "")}</cbc:ID>\n        </cac:InvoiceDocumentReference>\n    </cac:BillingReference>\n`;
  }
  x += `    <cac:AdditionalDocumentReference>\n        <cbc:ID>ICV</cbc:ID>\n        <cbc:UUID>${doc.icv}</cbc:UUID>\n    </cac:AdditionalDocumentReference>\n`;
  x += `    <cac:AdditionalDocumentReference>\n        <cbc:ID>PIH</cbc:ID>\n        <cac:Attachment>\n            <cbc:EmbeddedDocumentBinaryObject mimeCode="text/plain">${doc.pih}</cbc:EmbeddedDocumentBinaryObject>\n        </cac:Attachment>\n    </cac:AdditionalDocumentReference>`;
  const splitAt = x.length; // QR reference + cac:Signature are inserted here, with no whitespace around them
  x += `\n    <cac:AccountingSupplierParty>\n        <cac:Party>\n`;
  if (s.crn) x += `            <cac:PartyIdentification>\n                <cbc:ID schemeID="${s.idScheme || "CRN"}">${esc(s.crn)}</cbc:ID>\n            </cac:PartyIdentification>\n`;
  x += addressXml(s, "            ");
  x += `            <cac:PartyTaxScheme>\n                <cbc:CompanyID>${esc(s.vat)}</cbc:CompanyID>\n                <cac:TaxScheme>\n                    <cbc:ID>VAT</cbc:ID>\n                </cac:TaxScheme>\n            </cac:PartyTaxScheme>\n`;
  x += `            <cac:PartyLegalEntity>\n                <cbc:RegistrationName>${esc(s.name)}</cbc:RegistrationName>\n            </cac:PartyLegalEntity>\n        </cac:Party>\n    </cac:AccountingSupplierParty>\n`;

  const hasBuyer = !!(b.name || b.vat || b.otherId || b.street);
  x += `    <cac:AccountingCustomerParty>\n`;
  if (hasBuyer) {
    x += `        <cac:Party>\n`;
    if (!b.vat && b.otherId) x += `            <cac:PartyIdentification>\n                <cbc:ID schemeID="${b.otherIdScheme || "NAT"}">${esc(b.otherId)}</cbc:ID>\n            </cac:PartyIdentification>\n`;
    if (b.street || b.city || doc.profile === "standard") x += addressXml(b, "            ");
    x += `            <cac:PartyTaxScheme>\n` + (b.vat ? `                <cbc:CompanyID>${esc(b.vat)}</cbc:CompanyID>\n` : "") + `                <cac:TaxScheme>\n                    <cbc:ID>VAT</cbc:ID>\n                </cac:TaxScheme>\n            </cac:PartyTaxScheme>\n`;
    if (b.name) x += `            <cac:PartyLegalEntity>\n                <cbc:RegistrationName>${esc(b.name)}</cbc:RegistrationName>\n            </cac:PartyLegalEntity>\n`;
    x += `        </cac:Party>\n`;
  }
  x += `    </cac:AccountingCustomerParty>\n`;
  if (doc.profile === "standard" || doc.supplyDate) x += `    <cac:Delivery>\n        <cbc:ActualDeliveryDate>${doc.supplyDate || issueDate(doc.issuedAt)}</cbc:ActualDeliveryDate>\n    </cac:Delivery>\n`;
  x += `    <cac:PaymentMeans>\n        <cbc:PaymentMeansCode>${doc.paymentMeans || "10"}</cbc:PaymentMeansCode>\n` +
    (doc.kind !== "invoice" ? `        <cbc:InstructionNote>${esc(doc.reason || "")}</cbc:InstructionNote>\n` : "") + `    </cac:PaymentMeans>\n`;
  if (t.charges > 0 && doc.charge) {
    x += `    <cac:AllowanceCharge>\n        <cbc:ChargeIndicator>true</cbc:ChargeIndicator>\n        <cbc:AllowanceChargeReasonCode>ZZZ</cbc:AllowanceChargeReasonCode>\n        <cbc:AllowanceChargeReason>${esc(doc.charge.reason)}</cbc:AllowanceChargeReason>\n        <cbc:Amount ${C}>${f2(t.charges)}</cbc:Amount>\n        <cac:TaxCategory>\n` +
      taxCategoryXml("            ", "S", doc.charge.taxRate) + `        </cac:TaxCategory>\n    </cac:AllowanceCharge>\n`;
  }
  x += `    <cac:TaxTotal>\n        <cbc:TaxAmount ${C}>${f2(t.vat)}</cbc:TaxAmount>\n    </cac:TaxTotal>\n`;
  x += `    <cac:TaxTotal>\n        <cbc:TaxAmount ${C}>${f2(t.vat)}</cbc:TaxAmount>\n`;
  for (const st of t.subtotals) {
    const l = doc.lines.find((ln) => (ln.taxCat || "S") === st.cat);
    x += `        <cac:TaxSubtotal>\n            <cbc:TaxableAmount ${C}>${f2(st.taxable)}</cbc:TaxableAmount>\n            <cbc:TaxAmount ${C}>${f2(st.vat)}</cbc:TaxAmount>\n            <cac:TaxCategory>\n` +
      taxCategoryXml("                ", st.cat, st.rate, l ? reasonOf(l) : undefined) + `            </cac:TaxCategory>\n        </cac:TaxSubtotal>\n`;
  }
  x += `    </cac:TaxTotal>\n`;
  x += `    <cac:LegalMonetaryTotal>\n        <cbc:LineExtensionAmount ${C}>${f2(t.lineExt)}</cbc:LineExtensionAmount>\n        <cbc:TaxExclusiveAmount ${C}>${f2(t.taxExcl)}</cbc:TaxExclusiveAmount>\n        <cbc:TaxInclusiveAmount ${C}>${f2(t.taxIncl)}</cbc:TaxInclusiveAmount>\n        <cbc:AllowanceTotalAmount ${C}>0.00</cbc:AllowanceTotalAmount>\n` +
    (t.charges > 0 ? `        <cbc:ChargeTotalAmount ${C}>${f2(t.charges)}</cbc:ChargeTotalAmount>\n` : "") +
    `        <cbc:PrepaidAmount ${C}>0.00</cbc:PrepaidAmount>\n` +
    (t.rounding ? `        <cbc:PayableRoundingAmount ${C}>${f2(t.rounding)}</cbc:PayableRoundingAmount>\n` : "") +
    `        <cbc:PayableAmount ${C}>${f2(t.payable)}</cbc:PayableAmount>\n    </cac:LegalMonetaryTotal>\n`;
  doc.lines.forEach((l, i) => {
    const lt = t.lines[i];
    const rate = l.taxCat && l.taxCat !== "S" ? 0 : l.taxRate;
    x += `    <cac:InvoiceLine>\n        <cbc:ID>${i + 1}</cbc:ID>\n        <cbc:InvoicedQuantity unitCode="${l.unit || "PCE"}">${l.qty.toFixed(6)}</cbc:InvoicedQuantity>\n        <cbc:LineExtensionAmount ${C}>${f2(lt.net)}</cbc:LineExtensionAmount>\n` +
      `        <cac:TaxTotal>\n            <cbc:TaxAmount ${C}>${f2(lt.vat)}</cbc:TaxAmount>\n            <cbc:RoundingAmount ${C}>${f2(lt.net + lt.vat)}</cbc:RoundingAmount>\n        </cac:TaxTotal>\n` +
      `        <cac:Item>\n            <cbc:Name>${esc(l.name)}</cbc:Name>\n            <cac:ClassifiedTaxCategory>\n` +
      taxCategoryXml("                ", (l.taxCat || "S") as TaxCat, rate, undefined, false) +
      `            </cac:ClassifiedTaxCategory>\n        </cac:Item>\n        <cac:Price>\n            <cbc:PriceAmount ${C}>${priceText(lt.price, l.qty, lt.net)}</cbc:PriceAmount>\n        </cac:Price>\n    </cac:InvoiceLine>\n`;
  });
  x += `</Invoice>`;
  return { pure: x, splitAt, totals: t };
}

/** Unit price with as many decimals (up to 6) as needed for qty x price to round to the line amount. */
function priceText(price: number, qty: number, net: number): string {
  for (let d = 2; d <= 6; d++) {
    const p = Number(price.toFixed(d));
    if (r2(p * qty) === net) return p.toFixed(d);
  }
  return price.toFixed(6);
}

// ---------------------------------------------------------------- signing
export interface Signer { privHex: string; cert: CertInfo }

export interface SignedDoc { xml: string; hash: string; qr: string; signature: string; totals: Totals; uuid: string; icv: number }

const pad = (n: number) => " ".repeat(n);

export function signDocument(doc: DocInput, signer: Signer, signingTime = new Date()): SignedDoc {
  const { pure, splitAt, totals } = buildUnsignedXml(doc);
  const hashBytes = sha256(enc.encode(pure));
  const hash = b64(hashBytes);
  const priv = hexToBytes(signer.privHex);
  // ECDSA-SHA256 over the invoice hash bytes (i.e. the digest signed is sha256(hash)), as in ZATCA's samples
  const signature = b64(secp256k1.sign(sha256(hashBytes), priv, { lowS: true }).toDERRawBytes());
  const certDigest = sha256hexB64(signer.cert.base64);
  const st = `${issueDate(signingTime)}T${issueTime(signingTime)}`;

  // SignedProperties: hashed in exactly this layout (xmlns on SignedProperties and on each ds:*)
  const DS = ' xmlns:ds="http://www.w3.org/2000/09/xmldsig#"';
  const spBody = (dsNs: string, xadesNs: string) =>
    `<xades:SignedProperties${xadesNs} Id="xadesSignedProperties">\n` +
    `${pad(36)}<xades:SignedSignatureProperties>\n` +
    `${pad(40)}<xades:SigningTime>${st}</xades:SigningTime>\n` +
    `${pad(40)}<xades:SigningCertificate>\n` +
    `${pad(44)}<xades:Cert>\n` +
    `${pad(48)}<xades:CertDigest>\n` +
    `${pad(52)}<ds:DigestMethod${dsNs} Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>\n` +
    `${pad(52)}<ds:DigestValue${dsNs}>${certDigest}</ds:DigestValue>\n` +
    `${pad(48)}</xades:CertDigest>\n` +
    `${pad(48)}<xades:IssuerSerial>\n` +
    `${pad(52)}<ds:X509IssuerName${dsNs}>${esc(signer.cert.issuer)}</ds:X509IssuerName>\n` +
    `${pad(52)}<ds:X509SerialNumber${dsNs}>${signer.cert.serial}</ds:X509SerialNumber>\n` +
    `${pad(48)}</xades:IssuerSerial>\n` +
    `${pad(44)}</xades:Cert>\n` +
    `${pad(40)}</xades:SigningCertificate>\n` +
    `${pad(36)}</xades:SignedSignatureProperties>\n` +
    `${pad(32)}</xades:SignedProperties>`;
  const spDigest = sha256hexB64(spBody(DS, ' xmlns:xades="http://uri.etsi.org/01903/v1.3.2#"'));

  const ext = `<ext:UBLExtensions>
    <ext:UBLExtension>
        <ext:ExtensionURI>urn:oasis:names:specification:ubl:dsig:enveloped:xades</ext:ExtensionURI>
        <ext:ExtensionContent>
            <sig:UBLDocumentSignatures xmlns:sig="urn:oasis:names:specification:ubl:schema:xsd:CommonSignatureComponents-2" xmlns:sac="urn:oasis:names:specification:ubl:schema:xsd:SignatureAggregateComponents-2" xmlns:sbc="urn:oasis:names:specification:ubl:schema:xsd:SignatureBasicComponents-2">
                <sac:SignatureInformation>
                    <cbc:ID>urn:oasis:names:specification:ubl:signature:1</cbc:ID>
                    <sbc:ReferencedSignatureID>urn:oasis:names:specification:ubl:signature:Invoice</sbc:ReferencedSignatureID>
                    <ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#" Id="signature">
                        <ds:SignedInfo>
                            <ds:CanonicalizationMethod Algorithm="http://www.w3.org/2006/12/xml-c14n11"/>
                            <ds:SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#ecdsa-sha256"/>
                            <ds:Reference Id="invoiceSignedData" URI="">
                                <ds:Transforms>
                                    <ds:Transform Algorithm="http://www.w3.org/TR/1999/REC-xpath-19991116">
                                        <ds:XPath>not(//ancestor-or-self::ext:UBLExtensions)</ds:XPath>
                                    </ds:Transform>
                                    <ds:Transform Algorithm="http://www.w3.org/TR/1999/REC-xpath-19991116">
                                        <ds:XPath>not(//ancestor-or-self::cac:Signature)</ds:XPath>
                                    </ds:Transform>
                                    <ds:Transform Algorithm="http://www.w3.org/TR/1999/REC-xpath-19991116">
                                        <ds:XPath>not(//ancestor-or-self::cac:AdditionalDocumentReference[cbc:ID='QR'])</ds:XPath>
                                    </ds:Transform>
                                    <ds:Transform Algorithm="http://www.w3.org/2006/12/xml-c14n11"/>
                                </ds:Transforms>
                                <ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>
                                <ds:DigestValue>${hash}</ds:DigestValue>
                            </ds:Reference>
                            <ds:Reference Type="http://www.w3.org/2000/09/xmldsig#SignatureProperties" URI="#xadesSignedProperties">
                                <ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>
                                <ds:DigestValue>${spDigest}</ds:DigestValue>
                            </ds:Reference>
                        </ds:SignedInfo>
                        <ds:SignatureValue>${signature}</ds:SignatureValue>
                        <ds:KeyInfo>
                            <ds:X509Data>
                                <ds:X509Certificate>${signer.cert.base64}</ds:X509Certificate>
                            </ds:X509Data>
                        </ds:KeyInfo>
                        <ds:Object>
                            <xades:QualifyingProperties xmlns:xades="http://uri.etsi.org/01903/v1.3.2#" Target="signature">
                                ${spBody("", "")}
                            </xades:QualifyingProperties>
                        </ds:Object>
                    </ds:Signature>
                </sac:SignatureInformation>
            </sig:UBLDocumentSignatures>
        </ext:ExtensionContent>
    </ext:UBLExtension>
</ext:UBLExtensions>`;

  const qr = buildQr({
    seller: doc.seller.name,
    vat: doc.seller.vat,
    timestamp: `${issueDate(doc.issuedAt)}T${issueTime(doc.issuedAt)}`,
    total: f2(totals.taxIncl),
    vatTotal: f2(totals.vat),
    hash,
    signature,
    publicKey: signer.cert.publicKeyDer,
    certSignature: doc.profile === "simplified" ? signer.cert.signature : undefined
  });
  const qrRef = `<cac:AdditionalDocumentReference>
        <cbc:ID>QR</cbc:ID>
        <cac:Attachment>
            <cbc:EmbeddedDocumentBinaryObject mimeCode="text/plain">${qr}</cbc:EmbeddedDocumentBinaryObject>
        </cac:Attachment>
</cac:AdditionalDocumentReference><cac:Signature>
      <cbc:ID>urn:oasis:names:specification:ubl:signature:Invoice</cbc:ID>
      <cbc:SignatureMethod>urn:oasis:names:specification:ubl:dsig:enveloped:xades</cbc:SignatureMethod>
</cac:Signature>`;

  const open = pure.indexOf(">") + 1; // end of the <Invoice ...> tag
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n` + pure.slice(0, open) + ext + pure.slice(open, splitAt) + qrRef + pure.slice(splitAt);
  return { xml, hash, qr, signature, totals, uuid: doc.uuid, icv: doc.icv };
}

// ---------------------------------------------------------------- QR (TLV)
export interface QrInput { seller: string; vat: string; timestamp: string; total: string; vatTotal: string; hash?: string; signature?: string; publicKey?: Uint8Array; certSignature?: Uint8Array }

export function buildQr(q: QrInput): string {
  const parts: Uint8Array[] = [];
  const add = (tag: number, value: Uint8Array) => {
    const v = value.length > 255 ? value.subarray(0, 255) : value;
    parts.push(Uint8Array.of(tag, v.length), v);
  };
  add(1, truncUtf8(q.seller, 255));
  add(2, enc.encode(q.vat));
  add(3, enc.encode(q.timestamp));
  add(4, enc.encode(q.total));
  add(5, enc.encode(q.vatTotal));
  if (q.hash) add(6, enc.encode(q.hash));
  if (q.signature) add(7, enc.encode(q.signature));
  if (q.publicKey) add(8, q.publicKey);
  if (q.certSignature) add(9, q.certSignature);
  return b64(A.concat(...parts));
}

function truncUtf8(s: string, max: number): Uint8Array {
  let out = enc.encode(s);
  let str = s;
  while (out.length > max) { str = str.slice(0, -1); out = enc.encode(str); }
  return out;
}

export const invoiceHashOf = (pure: string) => sha256b64(pure);
