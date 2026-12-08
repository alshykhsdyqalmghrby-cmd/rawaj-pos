import React, { useMemo, useState } from "react";
import { Search, Plus, Pencil, Trash2, MessageCircle, X, UserPlus } from "lucide-react";
import type { StoreCustomer, Sale, Debt } from "../types";

interface Props {
  customers: StoreCustomer[]; sales: Sale[]; debts: Debt[]; currency: string; lang: string;
  onSaveCustomers: (list: StoreCustomer[]) => void; onOpenReceipt: (s: Sale) => void;
}
const fmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
const digits = (p?: string) => (p || "").replace(/\D/g, "");
const norm = (t?: string) => (t || "").trim().toLowerCase();
/** a sale belongs to a customer by phone (POS saves "name (phone)") or by exact name */
export const saleOf = (c: StoreCustomer) => {
  const p8 = digits(c.phone).slice(-8);
  return (s: Sale) => {
    const sp = digits(s.customerPhone || (/\(([\d+\s]{6,})\)\s*$/.exec(s.customer || "")?.[1] || ""));
    if (p8.length >= 8 && sp.length >= 8) return sp.endsWith(p8);
    const nm = norm((s.customer || "").replace(/\s*\([\d+\s]{6,}\)\s*$/, ""));
    return !!nm && nm === norm(c.name);
  };
};
const blank = (): StoreCustomer => ({ id: `c${Date.now().toString(36)}`, name: "", phone: "", email: "", vatNumber: "", orgName: "", totalOrders: 0, totalSpent: 0, lastPurchaseDate: "", firstVisitDate: new Date().toISOString(), targetForOffers: true, notes: "" });

export const CustomersView: React.FC<Props> = ({ customers, sales, debts, currency, lang, onSaveCustomers, onOpenReceipt }) => {
  const ar = lang === "ar";
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<StoreCustomer | null>(null);
  const [view, setView] = useState<StoreCustomer | null>(null);
  const [err, setErr] = useState("");

  const statsFor = useMemo(() => {
    const m = new Map<string, { orders: number; spent: number; last: string }>();
    for (const c of customers) {
      const mine = sales.filter(saleOf(c));
      m.set(c.id, { orders: mine.length || c.totalOrders, spent: mine.length ? mine.reduce((a, s) => a + s.total, 0) : c.totalSpent, last: mine.length ? mine.map((s) => s.date).sort().pop()! : c.lastPurchaseDate });
    }
    return m;
  }, [customers, sales]);
  const owed = (c: StoreCustomer) => {
    const p8 = digits(c.phone).slice(-8);
    return debts.filter((d) => d.type === "customer" && ((p8.length >= 8 && digits(d.phone).endsWith(p8)) || (!digits(d.phone) && norm(d.debtorName) === norm(c.name)))).reduce((a, d) => a + Math.max(0, d.amount - d.paid), 0);
  };
  const list = customers.filter((c) => { const t = q.trim().toLowerCase(); return !t || c.name.toLowerCase().includes(t) || (c.phone || "").includes(t) || (c.orgName || "").toLowerCase().includes(t); });

  const importFromSales = () => {
    const known = new Set(customers.map((c) => c.name.trim().toLowerCase()));
    const add: StoreCustomer[] = [];
    for (const s of sales) {
      const n = (s.customer || "").trim(); if (!n || known.has(n.toLowerCase())) continue;
      known.add(n.toLowerCase());
      add.push({ ...blank(), id: `c${Date.now().toString(36)}${add.length}`, name: n, vatNumber: s.customerVat, orgName: s.customerOrg });
    }
    if (add.length) onSaveCustomers([...customers, ...add]);
    setErr(add.length ? "" : ar ? "لا يوجد عملاء جدد في الفواتير." : "No new customers found in invoices.");
  };
  const save = () => {
    if (!edit) return;
    if (!edit.name.trim()) { setErr(ar ? "اسم العميل مطلوب" : "Name required"); return; }
    const dup = customers.find((c) => c.id !== edit.id && c.name.trim().toLowerCase() === edit.name.trim().toLowerCase());
    if (dup) { setErr(ar ? "يوجد عميل بنفس الاسم" : "Customer already exists"); return; }
    const p8 = digits(edit.phone).slice(-8);
    const dupPhone = p8.length >= 8 && customers.find((c) => c.id !== edit.id && digits(c.phone).endsWith(p8));
    if (dupPhone) { setErr(ar ? `رقم الجوال مسجل للعميل ${dupPhone.name}` : `Phone already used by ${dupPhone.name}`); return; }
    const exists = customers.some((c) => c.id === edit.id);
    onSaveCustomers(exists ? customers.map((c) => (c.id === edit.id ? edit : c)) : [...customers, edit]);
    setEdit(null); setErr("");
  };
  const inp = "w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500";
  const wa = (c: StoreCustomer) => { const p = (c.phone || "").replace(/\D/g, ""); return p ? `https://wa.me/${p.startsWith("0") ? "966" + p.slice(1) : p}` : ""; };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4" dir={ar ? "rtl" : "ltr"}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div><h1 className="text-xl font-black text-slate-800">{ar ? "العملاء" : "Customers"}</h1><p className="text-xs text-slate-500 mt-1">{ar ? "سجل العملاء ومشترياتهم وأرصدتهم." : "Customer records, purchases and balances."}</p></div>
        <div className="flex gap-2">
          <button onClick={importFromSales} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-black text-slate-700 cursor-pointer"><UserPlus size={14} />{ar ? "استيراد من الفواتير" : "Import from invoices"}</button>
          <button onClick={() => { setErr(""); setEdit(blank()); }} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black cursor-pointer"><Plus size={14} />{ar ? "عميل جديد" : "New customer"}</button>
        </div>
      </div>
      {err && !edit && <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-100 rounded-xl p-2.5">{err}</p>}
      <div className="relative max-w-md"><Search size={14} className="absolute top-1/2 -translate-y-1/2 right-3 text-slate-400" /><input className={`${inp} pr-9`} placeholder={ar ? "ابحث بالاسم أو الجوال أو الشركة" : "Search name, phone, company"} value={q} onChange={(e) => setQ(e.target.value)} /></div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-xs min-w-[720px]">
          <thead className="bg-slate-50 text-slate-500"><tr>{[ar ? "العميل" : "Customer", ar ? "الجوال" : "Phone", ar ? "الفواتير" : "Orders", ar ? "إجمالي المشتريات" : "Spent", ar ? "المستحق عليه" : "Owes", ar ? "النقاط" : "Points", ar ? "آخر شراء" : "Last", ""].map((h, i) => <th key={i} className="p-3 text-start font-black">{h}</th>)}</tr></thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={8} className="p-8 text-center text-slate-400">{customers.length ? (ar ? "لا نتائج." : "No results.") : (ar ? "لا عملاء بعد. أضف عميلاً أو استورد من الفواتير." : "No customers yet.")}</td></tr>}
            {list.map((c) => { const st = statsFor.get(c.id)!; const o = owed(c); return (
              <tr key={c.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                <td className="p-3"><button onClick={() => setView(c)} className="font-black text-slate-800 hover:text-teal-700 cursor-pointer text-start">{c.name}</button>{c.orgName && <div className="text-[10px] text-slate-400">{c.orgName}</div>}</td>
                <td className="p-3 text-slate-600 font-mono" dir="ltr">{c.phone || "—"}</td>
                <td className="p-3 font-bold">{st.orders}</td>
                <td className="p-3 font-black">{fmt(st.spent)} {currency}</td>
                <td className={`p-3 font-black ${o > 0 ? "text-rose-600" : "text-slate-400"}`}>{o > 0 ? `${fmt(o)} ${currency}` : "—"}{(c.creditLimit || 0) > 0 && <div className="text-[10px] font-bold text-slate-400">{ar ? "الحد" : "Limit"}: {fmt(c.creditLimit!)}</div>}</td>
                <td className="p-3 font-black text-amber-600">{c.points ? fmt(c.points) : "—"}</td>
                <td className="p-3 text-slate-500">{st.last ? new Date(st.last).toLocaleDateString() : "—"}</td>
                <td className="p-3"><div className="flex gap-1.5 justify-end">
                  {wa(c) && <a href={wa(c)} target="_blank" rel="noreferrer" title="WhatsApp" className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"><MessageCircle size={14} /></a>}
                  <button title={ar ? "تعديل" : "Edit"} onClick={() => { setErr(""); setEdit({ ...c }); }} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"><Pencil size={14} /></button>
                  <button title={ar ? "حذف" : "Delete"} onClick={() => { if (confirm(ar ? `حذف العميل ${c.name}؟` : `Delete ${c.name}?`)) onSaveCustomers(customers.filter((x) => x.id !== c.id)); }} className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600 cursor-pointer"><Trash2 size={14} /></button>
                </div></td>
              </tr>); })}
          </tbody>
        </table>
      </div>

      {edit && (
        <div className="fixed inset-0 z-50 bg-slate-900/30 flex items-center justify-center p-4" onClick={() => setEdit(null)}>
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg p-5 space-y-3 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()} dir={ar ? "rtl" : "ltr"}>
            <div className="flex justify-between items-center"><h3 className="font-black text-slate-800">{customers.some((c) => c.id === edit.id) ? (ar ? "تعديل عميل" : "Edit customer") : (ar ? "عميل جديد" : "New customer")}</h3><button onClick={() => setEdit(null)} className="cursor-pointer text-slate-400"><X size={18} /></button></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input className={inp} placeholder={ar ? "الاسم *" : "Name *"} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
              <input className={inp} placeholder={ar ? "الجوال" : "Phone"} dir="ltr" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} />
              <input className={inp} placeholder={ar ? "البريد" : "Email"} dir="ltr" value={edit.email || ""} onChange={(e) => setEdit({ ...edit, email: e.target.value })} />
              <input className={inp} placeholder={ar ? "اسم الشركة" : "Company"} value={edit.orgName || ""} onChange={(e) => setEdit({ ...edit, orgName: e.target.value })} />
              <input className={inp} placeholder={ar ? "الرقم الضريبي" : "VAT number"} dir="ltr" value={edit.vatNumber || ""} onChange={(e) => setEdit({ ...edit, vatNumber: e.target.value })} />
              {!!edit.vatNumber && (
                <div className="sm:col-span-2 grid grid-cols-2 gap-2 bg-slate-50 rounded-xl p-2.5">
                  <div className="col-span-2 text-[10px] font-black text-slate-500">{ar ? "العنوان الوطني للمنشأة — مطلوب لإصدار فاتورة ضريبية (B2B) معتمدة من الهيئة" : "National address (needed for standard tax invoices)"}</div>
                  <input className={inp} placeholder={ar ? "الاسم القانوني للمنشأة" : "Legal name"} value={edit.legalName || ""} onChange={(e) => setEdit({ ...edit, legalName: e.target.value })} />
                  <input className={inp} placeholder={ar ? "الشارع" : "Street"} value={edit.street || ""} onChange={(e) => setEdit({ ...edit, street: e.target.value })} />
                  <input className={inp} placeholder={ar ? "رقم المبنى (4 أرقام)" : "Building no."} inputMode="numeric" maxLength={4} value={edit.building || ""} onChange={(e) => setEdit({ ...edit, building: e.target.value.replace(/\D/g, "") })} />
                  <input className={inp} placeholder={ar ? "الحي" : "District"} value={edit.district || ""} onChange={(e) => setEdit({ ...edit, district: e.target.value })} />
                  <input className={inp} placeholder={ar ? "المدينة" : "City"} value={edit.city || ""} onChange={(e) => setEdit({ ...edit, city: e.target.value })} />
                  <input className={inp} placeholder={ar ? "الرمز البريدي (5 أرقام)" : "Postal code"} inputMode="numeric" maxLength={5} value={edit.postal || ""} onChange={(e) => setEdit({ ...edit, postal: e.target.value.replace(/\D/g, "") })} />
                </div>
              )}
              <label className="text-[10px] font-black text-slate-500">{ar ? "حد الائتمان (آجل) — فاضي = الافتراضي" : "Credit limit (empty = default)"}
                <input className={inp} type="number" min={0} dir="ltr" value={edit.creditLimit ?? ""} onChange={(e) => setEdit({ ...edit, creditLimit: e.target.value === "" ? undefined : Math.max(0, parseFloat(e.target.value) || 0) })} /></label>
              <label className="text-[10px] font-black text-slate-500">{ar ? "نقاط الولاء" : "Loyalty points"}
                <input className={inp} type="number" min={0} dir="ltr" value={edit.points ?? 0} onChange={(e) => setEdit({ ...edit, points: Math.max(0, Math.floor(parseFloat(e.target.value) || 0)) })} /></label>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600"><input type="checkbox" checked={edit.targetForOffers} onChange={(e) => setEdit({ ...edit, targetForOffers: e.target.checked })} />{ar ? "يستلم العروض" : "Receives offers"}</label>
            </div>
            <textarea className={`${inp} h-20`} placeholder={ar ? "ملاحظات" : "Notes"} value={edit.notes || ""} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} />
            {err && <p className="text-xs font-bold text-rose-700">{err}</p>}
            <div className="flex gap-2 justify-end"><button onClick={() => setEdit(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-black text-slate-600 cursor-pointer">{ar ? "إلغاء" : "Cancel"}</button><button onClick={save} className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black cursor-pointer">{ar ? "حفظ" : "Save"}</button></div>
          </div>
        </div>
      )}

      {view && (() => { const mine = sales.filter(saleOf(view)).sort((a, b) => b.date.localeCompare(a.date)); return (
        <div className="fixed inset-0 z-50 bg-slate-900/30 flex items-center justify-center p-4" onClick={() => setView(null)}>
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg p-5 space-y-3 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()} dir={ar ? "rtl" : "ltr"}>
            <div className="flex justify-between items-center"><h3 className="font-black text-slate-800">{ar ? "كشف حساب" : "Statement"}: {view.name}</h3><button onClick={() => setView(null)} className="cursor-pointer text-slate-400"><X size={18} /></button></div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-slate-50 rounded-xl p-2"><div className="text-slate-500">{ar ? "فواتير" : "Orders"}</div><div className="font-black text-base">{mine.length}</div></div>
              <div className="bg-slate-50 rounded-xl p-2"><div className="text-slate-500">{ar ? "مشتريات" : "Spent"}</div><div className="font-black text-base">{fmt(mine.reduce((a, s) => a + s.total, 0))}</div></div>
              <div className="bg-slate-50 rounded-xl p-2"><div className="text-slate-500">{ar ? "مستحق" : "Owes"}</div><div className="font-black text-base text-rose-600">{fmt(owed(view))}</div></div>
            </div>
            {mine.length === 0 ? <p className="text-xs text-slate-400 text-center py-4">{ar ? "لا فواتير مسجلة باسم هذا العميل." : "No invoices under this name."}</p> : (
              <ul className="divide-y divide-slate-100 text-xs">{mine.slice(0, 30).map((s) => (
                <li key={s.num}><button onClick={() => onOpenReceipt(s)} className="w-full flex justify-between py-2 hover:bg-slate-50 cursor-pointer"><span className="font-black">#{s.num}</span><span className="text-slate-500">{new Date(s.date).toLocaleDateString()}</span><span className="font-black">{fmt(s.total)} {currency}</span></button></li>
              ))}</ul>
            )}
          </div>
        </div>); })()}
    </div>
  );
};
