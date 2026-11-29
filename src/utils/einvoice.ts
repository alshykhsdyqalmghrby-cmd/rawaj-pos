import type { Sale } from "../types";

// UBL 2.1 (ZATCA-style structure) export. NOT cleared/reported with ZATCA:
// that needs a CSID certificate + cryptographic stamp from the authority.
export interface EInvSeller { name: string; vat: string; address: string; currency: string }

const esc = (s: string) => String(s ?? "").replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c] as string));
const n2 = (n: number) => (Number.isFinite(n) ? n : 0).toFixed(2);

export async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const canon = (s: Sale) => `${s.num}|${s.date}|${n2(s.total)}|${n2(s.tax)}`;

/** Ordered chain: ICV = position (1-based), PIH = hash of previous invoice (seed for first). */
export async function buildChain(sales: Sale[]): Promise<{ sale: Sale; icv: number; pih: string; hash: string }[]> {
  const sorted = [...sales].sort((a, b) => a.date.localeCompare(b.date));
  let prev = await sha256Hex("0");
  const out = [];
  for (let i = 0; i < sorted.length; i++) {
    const hash = await sha256Hex(prev + canon(sorted[i]));
    out.push({ sale: sorted[i], icv: i + 1, pih: prev, hash });
    prev = hash;
  }
  return out;
}

export function buildUblXml(sale: Sale, seller: EInvSeller, icv: number, pih: string, qrBase64?: string): string {
  const d = new Date(sale.date);
  const issueDate = d.toISOString().slice(0, 10);
  const issueTime = d.toISOString().slice(11, 19);
  const standard = !!sale.customerVat;
  const cur = esc(seller.currency || "SAR");
  const lines = sale.items.map((it, i) => {
    const rate = it.taxRate ?? 15;
    const ext = it.price * it.qty;
    return `  <cac:InvoiceLine>
    <cbc:ID>${i + 1}</cbc:ID>
    <cbc:InvoicedQuantity unitCode="PCE">${it.qty}</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="${cur}">${n2(ext)}</cbc:LineExtensionAmount>
    <cac:Item><cbc:Name>${esc(it.name)}</cbc:Name><cac:ClassifiedTaxCategory><cbc:ID>${rate > 0 ? "S" : "Z"}</cbc:ID><cbc:Percent>${n2(rate)}</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:ClassifiedTaxCategory></cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="${cur}">${n2(it.price)}</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>`;
  }).join("\n");
  const taxable = sale.total - sale.tax;
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Rawaj POS export. Not cleared or reported with ZATCA. -->
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:ProfileID>reporting:1.0</cbc:ProfileID>
  <cbc:ID>${esc(sale.num)}</cbc:ID>
  <cbc:IssueDate>${issueDate}</cbc:IssueDate>
  <cbc:IssueTime>${issueTime}</cbc:IssueTime>
  <cbc:InvoiceTypeCode name="${standard ? "0100000" : "0200000"}">388</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>${cur}</cbc:DocumentCurrencyCode>
  <cbc:TaxCurrencyCode>${cur}</cbc:TaxCurrencyCode>
  <cac:AdditionalDocumentReference><cbc:ID>ICV</cbc:ID><cbc:UUID>${icv}</cbc:UUID></cac:AdditionalDocumentReference>
  <cac:AdditionalDocumentReference><cbc:ID>PIH</cbc:ID><cac:Attachment><cbc:EmbeddedDocumentBinaryObject mimeCode="text/plain">${esc(pih)}</cbc:EmbeddedDocumentBinaryObject></cac:Attachment></cac:AdditionalDocumentReference>${qrBase64 ? `
  <cac:AdditionalDocumentReference><cbc:ID>QR</cbc:ID><cac:Attachment><cbc:EmbeddedDocumentBinaryObject mimeCode="text/plain">${esc(qrBase64)}</cbc:EmbeddedDocumentBinaryObject></cac:Attachment></cac:AdditionalDocumentReference>` : ""}
  <cac:AccountingSupplierParty><cac:Party>
    <cac:PartyIdentification><cbc:ID schemeID="VAT">${esc(seller.vat)}</cbc:ID></cac:PartyIdentification>
    <cac:PostalAddress><cbc:StreetName>${esc(seller.address)}</cbc:StreetName></cac:PostalAddress>
    <cac:PartyLegalEntity><cbc:RegistrationName>${esc(seller.name)}</cbc:RegistrationName></cac:PartyLegalEntity>
  </cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party>
    ${sale.customerVat ? `<cac:PartyIdentification><cbc:ID schemeID="VAT">${esc(sale.customerVat)}</cbc:ID></cac:PartyIdentification>` : ""}
    <cac:PartyLegalEntity><cbc:RegistrationName>${esc(sale.customerOrg || sale.customer || "")}</cbc:RegistrationName></cac:PartyLegalEntity>
  </cac:Party></cac:AccountingCustomerParty>
  <cac:TaxTotal><cbc:TaxAmount currencyID="${cur}">${n2(sale.tax)}</cbc:TaxAmount></cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="${cur}">${n2(sale.sub)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="${cur}">${n2(taxable)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="${cur}">${n2(sale.total)}</cbc:TaxInclusiveAmount>
    <cbc:AllowanceTotalAmount currencyID="${cur}">${n2(sale.disc)}</cbc:AllowanceTotalAmount>
    <cbc:ChargeTotalAmount currencyID="${cur}">${n2(sale.extra)}</cbc:ChargeTotalAmount>
    <cbc:PayableAmount currencyID="${cur}">${n2(sale.total)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
${lines}
</Invoice>
`;
}

export function downloadText(name: string, text: string, mime = "application/xml") {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
