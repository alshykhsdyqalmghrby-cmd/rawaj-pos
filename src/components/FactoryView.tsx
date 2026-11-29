import React, { useState } from "react";
import { Plus, Trash2, Factory, PlayCircle } from "lucide-react";
import type { Product } from "../types";
import type { BizData, Recipe, ProdOrder, RecipeItem } from "../utils/bizTypes";

interface Props { page: "recipes" | "production"; data: BizData; onChange: (d: BizData) => void; products: Product[]; onProducts: (p: Product[]) => void; currency: string; lang: string; onNavigate: (p: string) => void }
const fmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
const inp = "w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500";
const today = () => new Date().toISOString().slice(0, 10);

export const FactoryView: React.FC<Props> = ({ page, data, onChange, products, onProducts, currency, lang, onNavigate }) => {
  const ar = lang === "ar";
  const live = products.filter((p) => !p.is_deleted);
  const [name, setName] = useState(""); const [outId, setOutId] = useState(""); const [outQty, setOutQty] = useState("1"); const [extra, setExtra] = useState("");
  const [items, setItems] = useState<RecipeItem[]>([]); const [itemId, setItemId] = useState(""); const [itemQty, setItemQty] = useState("");
  const [ordRecipe, setOrdRecipe] = useState(""); const [batches, setBatches] = useState("1"); const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);

  const batchCost = (r: Recipe) => r.items.reduce((a, it) => a + it.qty * (products.find((p) => p.id === it.productId)?.cost || 0), 0) + (r.extraCost || 0);

  const addItem = () => {
    const p = live.find((x) => x.id === parseInt(itemId)); const q = parseFloat(itemQty);
    if (!p || !(q > 0)) return;
    setItems([...items.filter((i) => i.productId !== p.id), { productId: p.id, name: p.name, qty: q }]); setItemId(""); setItemQty("");
  };
  const saveRecipe = () => {
    const out = live.find((x) => x.id === parseInt(outId)); const oq = parseFloat(outQty);
    if (!name.trim() || !out || !(oq > 0) || items.length === 0) { setMsg({ t: ar ? "اكتب الاسم واختر المنتج النهائي وأضف خامة واحدة على الأقل" : "Name, output product and at least one material required", ok: false }); return; }
    const r: Recipe = { id: Date.now(), name: name.trim(), outputProductId: out.id, outputName: out.name, outputQty: oq, items, extraCost: parseFloat(extra) || 0 };
    onChange({ ...data, recipes: [r, ...data.recipes] }); setName(""); setOutId(""); setOutQty("1"); setExtra(""); setItems([]); setMsg({ t: ar ? "تم حفظ الوصفة" : "Recipe saved", ok: true });
  };
  const planOrder = () => {
    const r = data.recipes.find((x) => x.id === parseInt(ordRecipe)); const b = parseFloat(batches);
    if (!r || !(b > 0)) { setMsg({ t: ar ? "اختر الوصفة وعدد الدفعات" : "Pick recipe and batches", ok: false }); return; }
    const o: ProdOrder = { id: Date.now(), recipeId: r.id, recipeName: r.name, batches: b, date: today(), status: "planned", cost: batchCost(r) * b, note: note.trim() };
    onChange({ ...data, prodOrders: [o, ...data.prodOrders] }); setNote(""); setMsg(null);
  };
  const execute = (o: ProdOrder) => {
    const r = data.recipes.find((x) => x.id === o.recipeId);
    if (!r) { setMsg({ t: ar ? "الوصفة محذوفة" : "Recipe missing", ok: false }); return; }
    const short = r.items.filter((it) => (products.find((p) => p.id === it.productId)?.qty || 0) < it.qty * o.batches).map((it) => it.name);
    if (short.length) { setMsg({ t: (ar ? "المخزون لا يكفي: " : "Not enough stock: ") + short.join("، "), ok: false }); return; }
    const cost = batchCost(r) * o.batches; const outTotal = r.outputQty * o.batches;
    const next = products.map((p) => {
      const used = r.items.find((it) => it.productId === p.id);
      if (used) return { ...p, qty: p.qty - used.qty * o.batches };
      if (p.id === r.outputProductId) return { ...p, qty: p.qty + outTotal, cost: outTotal > 0 ? Math.round((cost / outTotal) * 100) / 100 : p.cost };
      return p;
    });
    onProducts(next);
    onChange({ ...data, prodOrders: data.prodOrders.map((x) => (x.id === o.id ? { ...x, status: "done", cost, date: today() } : x)) });
    setMsg({ t: ar ? `تم التصنيع: أُضيف ${fmt(outTotal)} من ${r.outputName} وخُصمت الخامات من المخزون` : "Done", ok: true });
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4" dir={ar ? "rtl" : "ltr"}>
      <div className="flex items-center gap-2"><Factory className="text-teal-700" size={22} /><div><h1 className="text-xl font-black text-slate-800">{page === "recipes" ? (ar ? "وصفات التصنيع" : "Recipes") : (ar ? "أوامر الإنتاج" : "Production orders")}</h1><p className="text-xs text-slate-500 mt-0.5">{page === "recipes" ? (ar ? "حدّد خامات كل منتج وتكلفة الدفعة." : "Define materials per product and batch cost.") : (ar ? "نفّذ أمر إنتاج فتُخصم الخامات من المخزون ويُضاف المنتج الجاهز بتكلفته." : "Executing an order deducts materials and adds finished goods.")}</p></div></div>
      {msg && <div className={`text-xs font-black rounded-xl px-3 py-2 border ${msg.ok ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-rose-50 text-rose-700 border-rose-200"}`}>{msg.t}</div>}
      {live.length < 2 && <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs font-bold text-amber-800">{ar ? "أضف الخامات والمنتجات الجاهزة أولاً من المخزون كمنتجات." : "Add materials and finished products in Inventory first."} <button type="button" className="underline cursor-pointer" onClick={() => onNavigate("inventory")}>{ar ? "المنتجات" : "Products"}</button></div>}

      {page === "recipes" ? (
        <>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
            <h3 className="font-black text-sm text-slate-800">{ar ? "وصفة جديدة" : "New recipe"}</h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              <input className={inp} placeholder={ar ? "اسم الوصفة *" : "Name *"} value={name} onChange={(e) => setName(e.target.value)} />
              <select className={inp} value={outId} onChange={(e) => setOutId(e.target.value)}><option value="">{ar ? "المنتج الناتج *" : "Output product *"}</option>{live.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              <input className={inp} type="number" placeholder={ar ? "الكمية الناتجة من الدفعة" : "Qty per batch"} value={outQty} onChange={(e) => setOutQty(e.target.value)} />
              <input className={inp} type="number" placeholder={ar ? "تكاليف إضافية للدفعة (عمالة/كهرباء)" : "Extra cost"} value={extra} onChange={(e) => setExtra(e.target.value)} />
            </div>
            <div className="border-t border-slate-100 pt-2.5 space-y-2">
              <div className="text-[11px] font-black text-slate-500">{ar ? "الخامات المستخدمة في الدفعة" : "Materials per batch"}</div>
              <div className="flex flex-wrap gap-2">
                <select className={`${inp} max-w-xs`} value={itemId} onChange={(e) => setItemId(e.target.value)}><option value="">{ar ? "اختر خامة" : "Material"}</option>{live.map((p) => <option key={p.id} value={p.id}>{p.name} ({fmt(p.qty)})</option>)}</select>
                <input className={`${inp} max-w-[110px]`} type="number" placeholder={ar ? "الكمية" : "Qty"} value={itemQty} onChange={(e) => setItemQty(e.target.value)} />
                <button type="button" onClick={addItem} className="bg-slate-800 text-white rounded-xl text-xs font-black px-3 py-2 cursor-pointer">{ar ? "أضف خامة" : "Add"}</button>
              </div>
              <div className="flex flex-wrap gap-1.5">{items.map((i) => <span key={i.productId} className="bg-slate-100 rounded-lg px-2.5 py-1 text-[11px] font-black text-slate-700 flex items-center gap-1.5">{i.name} × {fmt(i.qty)}<button type="button" className="text-rose-500 cursor-pointer" onClick={() => setItems(items.filter((x) => x.productId !== i.productId))}>×</button></span>)}</div>
            </div>
            <button type="button" onClick={saveRecipe} className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black px-4 py-2 flex items-center gap-1 cursor-pointer"><Plus size={14} />{ar ? "حفظ الوصفة" : "Save recipe"}</button>
          </div>
          <div className="space-y-2.5">
            {data.recipes.length === 0 && <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center text-xs font-bold text-slate-400">{ar ? "لا توجد وصفات بعد" : "No recipes yet"}</div>}
            {data.recipes.map((r) => (
              <div key={r.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0"><div className="font-black text-sm text-slate-800">{r.name}</div><div className="text-[11px] font-bold text-slate-500 mt-0.5">{ar ? "ينتج" : "Makes"} {fmt(r.outputQty)} × {r.outputName}</div><div className="text-[11px] text-slate-500 mt-1">{r.items.map((i) => `${i.name} ${fmt(i.qty)}`).join(" + ")}</div></div>
                <div className="text-end"><div className="text-[11px] font-bold text-slate-500">{ar ? "تكلفة الدفعة" : "Batch cost"}</div><div className="font-black text-teal-700">{fmt(batchCost(r))} {currency}</div><div className="text-[11px] text-slate-500">{ar ? "للوحدة" : "Per unit"}: {fmt(r.outputQty > 0 ? batchCost(r) / r.outputQty : 0)}</div>
                  <button type="button" className="mt-1 text-rose-500 text-[11px] font-black cursor-pointer flex items-center gap-1 ms-auto" onClick={() => onChange({ ...data, recipes: data.recipes.filter((x) => x.id !== r.id) })}><Trash2 size={12} />{ar ? "حذف" : "Delete"}</button></div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
            <h3 className="font-black text-sm text-slate-800">{ar ? "أمر إنتاج جديد" : "New production order"}</h3>
            {data.recipes.length === 0 ? <div className="text-xs font-bold text-slate-500">{ar ? "أنشئ وصفة أولاً" : "Create a recipe first"} <button type="button" className="text-teal-700 underline cursor-pointer" onClick={() => onNavigate("recipes")}>{ar ? "الوصفات" : "Recipes"}</button></div> : (
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
                <select className={`${inp} col-span-2`} value={ordRecipe} onChange={(e) => setOrdRecipe(e.target.value)}><option value="">{ar ? "اختر الوصفة" : "Recipe"}</option>{data.recipes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
                <input className={inp} type="number" min="1" placeholder={ar ? "عدد الدفعات" : "Batches"} value={batches} onChange={(e) => setBatches(e.target.value)} />
                <input className={inp} placeholder={ar ? "ملاحظة" : "Note"} value={note} onChange={(e) => setNote(e.target.value)} />
                <button type="button" onClick={planOrder} className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black px-3 py-2 cursor-pointer">{ar ? "إنشاء الأمر" : "Create"}</button>
              </div>
            )}
          </div>
          <div className="space-y-2.5">
            {data.prodOrders.length === 0 && <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center text-xs font-bold text-slate-400">{ar ? "لا توجد أوامر إنتاج" : "No orders"}</div>}
            {data.prodOrders.map((o) => (
              <div key={o.id} className="bg-white border border-slate-200 rounded-2xl px-4 py-3 flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[160px]"><div className="font-black text-sm text-slate-800">{o.recipeName} × {fmt(o.batches)}</div><div className="text-[11px] font-bold text-slate-500">{o.date}{o.note ? ` · ${o.note}` : ""} · {ar ? "التكلفة" : "Cost"} {fmt(o.cost)} {currency}</div></div>
                {o.status === "planned" ? <button type="button" onClick={() => execute(o)} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black px-3 py-1.5 flex items-center gap-1 cursor-pointer"><PlayCircle size={14} />{ar ? "تنفيذ" : "Execute"}</button> : <span className="text-[11px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1">{ar ? "تم التنفيذ" : "Done"}</span>}
                {o.status === "planned" && <button type="button" title={ar ? "حذف" : "Delete"} onClick={() => onChange({ ...data, prodOrders: data.prodOrders.filter((x) => x.id !== o.id) })} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"><Trash2 size={14} /></button>}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
