// Minimal DER (ASN.1) encoder/decoder: enough to build a ZATCA CSR and to read the
// fields of the certificate ZATCA returns (issuer, serial number, public key, signature).

export type Bytes = Uint8Array;

export const concat = (...parts: Bytes[]): Bytes => {
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};

const len = (n: number): Bytes => {
  if (n < 0x80) return Uint8Array.of(n);
  const b: number[] = [];
  while (n > 0) { b.unshift(n & 0xff); n >>= 8; }
  return Uint8Array.of(0x80 | b.length, ...b);
};

export const tlv = (tag: number, value: Bytes): Bytes => concat(Uint8Array.of(tag), len(value.length), value);
export const seq = (...items: Bytes[]) => tlv(0x30, concat(...items));
export const set = (...items: Bytes[]) => tlv(0x31, concat(...items));
export const int = (n: number) => tlv(0x02, Uint8Array.of(n));
export const octet = (b: Bytes) => tlv(0x04, b);
export const bitString = (b: Bytes) => tlv(0x03, concat(Uint8Array.of(0), b));
export const utf8 = (s: string) => tlv(0x0c, new TextEncoder().encode(s));
export const printable = (s: string) => tlv(0x13, new TextEncoder().encode(s));
export const ctx = (n: number, b: Bytes, constructed = true) => tlv((constructed ? 0xa0 : 0x80) | n, b);

export const oid = (dotted: string): Bytes => {
  const p = dotted.split(".").map(Number);
  const out: number[] = [40 * p[0] + p[1]];
  for (const v of p.slice(2)) {
    const stack: number[] = [v & 0x7f];
    let x = Math.floor(v / 128);
    while (x > 0) { stack.unshift(0x80 | (x & 0x7f)); x = Math.floor(x / 128); }
    out.push(...stack);
  }
  return tlv(0x06, Uint8Array.from(out));
};

// ---------- decoding ----------
export interface Node { tag: number; start: number; hdr: number; len: number; bytes: Bytes; children?: Node[] }

export function parse(buf: Bytes, offset = 0, end = buf.length): Node[] {
  const out: Node[] = [];
  let i = offset;
  while (i < end) {
    const tag = buf[i];
    let l = buf[i + 1];
    let hdr = 2;
    if (l & 0x80) {
      const n = l & 0x7f;
      l = 0;
      for (let k = 0; k < n; k++) l = l * 256 + buf[i + 2 + k];
      hdr += n;
    }
    const node: Node = { tag, start: i, hdr, len: l, bytes: buf.subarray(i, i + hdr + l) };
    if (tag & 0x20) node.children = parse(buf, i + hdr, i + hdr + l);
    out.push(node);
    i += hdr + l;
  }
  return out;
}

export const content = (n: Node) => n.bytes.subarray(n.hdr);

export function oidToString(b: Bytes): string {
  const parts = [Math.floor(b[0] / 40), b[0] % 40];
  let v = 0;
  for (let i = 1; i < b.length; i++) {
    v = v * 128 + (b[i] & 0x7f);
    if (!(b[i] & 0x80)) { parts.push(v); v = 0; }
  }
  return parts.join(".");
}

export const toB64 = (b: Bytes): string => {
  let s = "";
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s);
};
export const fromB64 = (s: string): Bytes => {
  const bin = atob(s.replace(/\s+/g, ""));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
export const toHex = (b: Bytes) => Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join("");
