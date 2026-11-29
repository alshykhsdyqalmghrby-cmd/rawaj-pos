import React, { useMemo, useState } from "react";
import { Building2, ArrowLeftRight, CloudUpload, CloudDownload, ArrowRight, ArrowLeft, Plus, Trash2, RefreshCw } from "lucide-react";
import type { Product, Branch } from "../types";
import { MAIN_BRANCH_ID, allBranches, branchStock } from "../utils/branches";
import type { CloudSync } from "../utils/useCloudSync";

interface Props {
  products: Product[];
  branches: Branch[];
  activeBranchId: string;
  currency: string;
  lang: string;
  sync: CloudSync;
  onSaveBranches: (list: Branch[]) => void;
  onSetActiveBranch: (id: string) => void;
  onTransfer: (productId: number, from: string, to: string, qty: number) => void;
  onNavigate: (page: string) => void;
}

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

export const BranchesView: React.FC<Props> = ({ products, branches, activeBranchId, currency, lang, sync, onSaveBranches, onSetActiveBranch, onTransfer, onNavigate }) => {
  const ar = lang === "ar";
  const [tab, setTab] = useState<"branches" | "transfer" | "sync">("branches");
  const [newName, setNewName] = useState("");
  const [tSearch, setTSearch] = useState("");
  const [tProd, setTProd] = useState<number | null>(null);
  const [tFrom, setTFrom] = useState(MAIN_BRANCH_ID);
  const [tTo, setTTo] = useState("");
  const [tQty, setTQty] = useState("1");
  const Arrow = ar ? ArrowRight : ArrowLeft;
  const list = allBranches(branches);
  const active = useMemo(() => products.filter((p) => !p.is_deleted), [products]);

  const summary = useMemo(() => list.map((b) => {
    let units = 0, value = 0;
    for (const p of active) { const q = branchStock(p, b.id); if (q > 0) { units += q; value += q * (p.cost || 0); } }
    return { b, units, value };
  }), [list, active]);

  const matches = useMemo(() => {
    const q = tSearch.trim().toLowerCase();
    if (!q) return [];
    return active.filter((p) => p.name.toLowerCase().includes(q) || (p.barcode || "").includes(q)).slice(0, 6);
  }, [tSearch, active]);
  const selected = tProd !== null ? active.find((p) => p.id === tProd) : undefined;

  const inputCls = "w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500";
  const btn = "px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";
  const ghost = "px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer";
  const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => <div className={`bg-white border border-slate-200 rounded-2xl p-4 shadow-sm ${className}`}>{children}</div>;

  const doTransfer = () => {
    const q = parseFloat(tQty);
    if (!selected || !tTo || tTo === tFrom || !(q > 0)) return;
    if (q > branchStock(selected, tFrom)) { alert(ar ? "الكمية أكبر من رصيد الفرع المصدر" : "Quantity exceeds source branch stock"); return; }
    onTransfer(selected.id, tFrom, tTo, q);
    setTProd(null); setTSearch(""); setTQty("1");
    alert(ar ? "✅ تم تحويل المخزون." : "✅ Stock transferred.");
  };

  const stateText: Record<string, string> = ar
    ? { off: "غير مفعّلة", idle: "جاهزة", syncing: "جارٍ المزامنة…", ok: "متزامنة ✅", conflict: "تعارض ⚠️", error: "خطأ ❌" }
    : { off: "Off", idle: "Ready", syncing: "Syncing…", ok: "Synced ✅", conflict: "Conflict ⚠️", error: "Error ❌" };
  const remoteNewer = sync.remoteRev > sync.localRev;

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4" dir={ar ? "rtl" : "ltr"}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-slate-800">{ar ? "الفروع والمزامنة" : "Branches & Sync"}</h1>
          <p className="text-xs text-slate-500 mt-1">{ar ? "افتح أكثر من فرع أو مخزن، حوّل البضاعة بينها، وزامن بياناتك بين أجهزتك عبر السحابة." : "Run several branches or warehouses, move stock between them, and sync your devices through the cloud."}</p>
        </div>
        <button onClick={() => onNavigate("pos")} className={`${ghost} flex items-center gap-1.5`}><Arrow size={14} />{ar ? "الرجوع للكاشير" : "Back to POS"}</button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto">
        {([["branches", ar ? "الفروع والمخازن" : "Branches", <Building2 size={15} />], ["transfer", ar ? "تحويل مخزون" : "Transfer", <ArrowLeftRight size={15} />], ["sync", ar ? "المزامنة السحابية" : "Cloud sync", <CloudUpload size={15} />]] as const).map(([id, label, icon]) => (
          <button key={id} onClick={() => setTab(id as any)} className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap border cursor-pointer ${tab === id ? "bg-teal-600 text-white border-teal-600" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`}>{icon}{label}</button>
        ))}
      </div>

      {tab === "branches" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <Card className="space-y-3">
            <h3 className="font-black text-sm text-slate-800">{ar ? "الفرع الذي يعمل عليه هذا الجهاز" : "This device works on branch"}</h3>
            <select className={inputCls} value={activeBranchId} onChange={(e) => onSetActiveBranch(e.target.value)}>
              {list.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <p className="text-[11px] text-slate-500">{ar ? "المبيعات والمرتجعات والجرد على هذا الجهاز تُسجَّل على هذا الفرع. المشتريات تدخل المخزن الرئيسي ثم تُحوَّل." : "Sales, returns and stocktakes on this device hit this branch. Purchases land in the main warehouse, then get transferred."}</p>
            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <input className={inputCls} placeholder={ar ? "اسم فرع أو مخزن جديد" : "New branch / warehouse name"} value={newName} onChange={(e) => setNewName(e.target.value)} />
              <button className={`${btn} shrink-0 flex items-center gap-1`} disabled={!newName.trim()} onClick={() => { onSaveBranches([...branches, { id: `b${Date.now().toString(36)}`, name: newName.trim() }]); setNewName(""); }}><Plus size={14} />{ar ? "إضافة" : "Add"}</button>
            </div>
          </Card>
          <Card>
            <h3 className="font-black text-sm text-slate-800 mb-2">{ar ? "المخزون حسب الفرع" : "Stock by branch"}</h3>
            <ul className="divide-y divide-slate-100 text-xs">
              {summary.map(({ b, units, value }) => (
                <li key={b.id} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="font-black text-slate-800">{b.name}{b.id === activeBranchId ? (ar ? " · هذا الجهاز" : " · this device") : ""}</span>
                  <span className="text-slate-500">{fmt(units)} {ar ? "وحدة" : "units"}</span>
                  <span className="font-black text-teal-700">{fmt(value)} {currency}</span>
                  {b.id !== MAIN_BRANCH_ID && <button className="text-red-600 cursor-pointer" title={ar ? "حذف (يجب أن يكون فارغاً)" : "Delete (must be empty)"} onClick={() => { if (units > 0) { alert(ar ? "حوّل مخزون الفرع أولاً ثم احذفه." : "Transfer its stock out first."); return; } onSaveBranches(branches.filter((x) => x.id !== b.id)); if (activeBranchId === b.id) onSetActiveBranch(MAIN_BRANCH_ID); }}><Trash2 size={14} /></button>}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {tab === "transfer" && (
        <Card className="space-y-3 max-w-2xl">
          {list.length < 2 ? <p className="text-xs text-slate-500">{ar ? "أضف فرعاً واحداً على الأقل من تبويب الفروع." : "Add at least one branch first."}</p> : (
            <>
              <div className="relative">
                <input className={inputCls} placeholder={ar ? "ابحث عن المنتج المراد تحويله" : "Search product"} value={selected ? selected.name : tSearch} onChange={(e) => { setTProd(null); setTSearch(e.target.value); }} />
                {!selected && matches.length > 0 && (
                  <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
                    {matches.map((p) => <button key={p.id} type="button" onClick={() => setTProd(p.id)} className="w-full flex justify-between px-3 py-2 text-xs hover:bg-slate-50 cursor-pointer"><span className="font-bold">{p.emoji} {p.name}</span><span className="text-slate-500">{fmt(p.qty)}</span></button>)}
                  </div>
                )}
              </div>
              {selected && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div><label className="text-[11px] font-bold text-slate-500">{ar ? "من" : "From"}</label>
                    <select className={inputCls} value={tFrom} onChange={(e) => setTFrom(e.target.value)}>{list.map((b) => <option key={b.id} value={b.id}>{b.name} ({fmt(branchStock(selected, b.id))})</option>)}</select></div>
                  <div><label className="text-[11px] font-bold text-slate-500">{ar ? "إلى" : "To"}</label>
                    <select className={inputCls} value={tTo} onChange={(e) => setTTo(e.target.value)}><option value="">{ar ? "اختر" : "Choose"}</option>{list.filter((b) => b.id !== tFrom).map((b) => <option key={b.id} value={b.id}>{b.name} ({fmt(branchStock(selected, b.id))})</option>)}</select></div>
                  <div><label className="text-[11px] font-bold text-slate-500">{ar ? "الكمية" : "Qty"}</label>
                    <input type="number" min="0" step="any" className={inputCls} value={tQty} onChange={(e) => setTQty(e.target.value)} /></div>
                </div>
              )}
              <button className={btn} disabled={!selected || !tTo} onClick={doTransfer}>{ar ? "تنفيذ التحويل" : "Transfer"}</button>
            </>
          )}
        </Card>
      )}

      {tab === "sync" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-sm text-slate-800">{ar ? "حالة المزامنة" : "Sync status"}</h3>
              <span className="text-xs font-black px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">{stateText[sync.state] || sync.state}</span>
            </div>
            {!sync.hasSession && <p className="text-xs font-bold text-red-700">{ar ? "المزامنة تحتاج تسجيل دخول عبر الإنترنت بحسابك (وليس دخولاً محلياً)." : "Sync needs an online login with your account."}</p>}
            {sync.message && <p className="text-xs font-bold text-red-700">{sync.message}</p>}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-2"><div className="text-slate-500">{ar ? "على جهازك" : "Local"}</div><div className="font-black text-lg">{sync.localRev}</div></div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-2"><div className="text-slate-500">{ar ? "على السحابة" : "Cloud"}</div><div className="font-black text-lg">{sync.remoteRev}</div></div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-2"><div className="text-slate-500">{ar ? "آخر مزامنة" : "Last"}</div><div className="font-bold text-[10px] mt-1.5">{sync.lastSync ? new Date(sync.lastSync).toLocaleString() : "—"}</div></div>
            </div>
            {remoteNewer && <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-100 rounded-xl p-2.5">{ar ? "يوجد تحديث أحدث على السحابة (من جهاز آخر). اسحبه قبل أن ترفع تعديلاتك." : "A newer version exists in the cloud. Pull it before pushing."}</p>}
            <div className="flex flex-wrap gap-2">
              <button className={`${btn} flex items-center gap-1.5`} disabled={!sync.hasSession || sync.state === "syncing"} onClick={() => sync.pushNow(false)}><CloudUpload size={14} />{ar ? "رفع بياناتي" : "Push"}</button>
              <button className={`${ghost} flex items-center gap-1.5`} disabled={!sync.hasSession || sync.state === "syncing"} onClick={() => { if (confirm(ar ? "سيتم استبدال بيانات هذا الجهاز بنسخة السحابة. متابعة؟" : "This replaces this device's data with the cloud copy. Continue?")) sync.pullNow(); }}><CloudDownload size={14} />{ar ? "سحب من السحابة" : "Pull"}</button>
              <button className={`${ghost} flex items-center gap-1.5`} onClick={() => sync.check()}><RefreshCw size={14} />{ar ? "فحص" : "Check"}</button>
            </div>
            {sync.state === "conflict" && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-100 text-xs space-y-2">
                <p className="font-bold text-red-800">{ar ? "عُدّلت البيانات على جهاز آخر. اختر: سحب نسخته (تخسر تعديلاتك هنا) أو فرض نسختك (تستبدل نسخته)." : "Another device changed the data. Pull theirs (lose local edits) or force yours."}</p>
                <button className={ghost} onClick={() => { if (confirm(ar ? "فرض نسختك سيستبدل ما على السحابة. متأكد؟" : "Forcing replaces the cloud copy. Sure?")) sync.pushNow(true); }}>{ar ? "فرض نسختي" : "Force mine"}</button>
              </div>
            )}
          </Card>
          <Card className="space-y-3">
            <h3 className="font-black text-sm text-slate-800">{ar ? "المزامنة التلقائية" : "Automatic sync"}</h3>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={sync.auto} onChange={(e) => sync.setAuto(e.target.checked)} />
              {ar ? "ارفع بياناتي تلقائياً بعد 30 ثانية من آخر تعديل" : "Push automatically 30 s after the last change"}
            </label>
            <ul className="text-[11px] text-slate-500 space-y-1 leading-relaxed list-disc ps-4">
              <li>{ar ? "الرفع التلقائي لا يكتب فوق نسخة أحدث من جهاز آخر؛ سيُوقف ويعرض تعارضاً لتختار." : "Auto push never overwrites a newer copy from another device; it stops and shows a conflict."}</li>
              <li>{ar ? "السحب دائماً يدوي حتى لا تضيع تعديلاتك بالخطأ." : "Pulling is always manual so you never lose edits by accident."}</li>
              <li>{ar ? "تُحفظ نسخة سابقة واحدة على السيرفر. هذه مزامنة لقطات كاملة وليست دمجاً لحظياً: استخدمها بحيث يعمل جهاز واحد في كل مرة على نفس الفرع." : "Full-snapshot sync, not live merge: let one device edit a branch at a time."}</li>
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
};
