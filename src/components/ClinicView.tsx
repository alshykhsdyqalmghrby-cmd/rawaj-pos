import React, { useMemo, useState } from "react";
import { Plus, Trash2, Check, X, Search, Stethoscope, ChevronDown, ChevronUp, AlertTriangle, Phone, Pencil, Copy } from "lucide-react";
import type { BizData, Patient, Appointment } from "../utils/bizTypes";

export interface ClinicPerson { id: number; name: string }
interface Props {
  page: "patients" | "appointments"; data: BizData; onChange: (d: BizData) => void; currency: string; lang: string;
  onNavigate: (p: string) => void; doctors: ClinicPerson[]; myId: number | null; officeName: string;
}
const fmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
const inp = "w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500";
const lbl = "block text-[11px] font-black text-slate-500 mb-1";
const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const today = () => iso(new Date());
const addDays = (n: number) => iso(new Date(Date.now() + n * 864e5));

export const ClinicView: React.FC<Props> = ({ page, data, onChange, currency, lang, onNavigate, doctors, myId, officeName }) => {
  const ar = lang === "ar";
  const [q, setQ] = useState("");
  const [pf, setPf] = useState<null | { id?: number; name: string; phone: string; age: string; notes: string }>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [af, setAf] = useState<null | { patientId: string; date: string; time: string; reason: string; doctorId: string; fee: string }>(null);
  const [dc, setDc] = useState<Record<number, { diagnosis: string; fee: string }>>({});
  const [dr, setDr] = useState<string>("all");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState<number | null>(null);
  const [confirmDel, setConfirmDel] = useState<number | null>(null);

  const doctorName = (id?: number) => doctors.find((d) => d.id === id)?.name;
  const patientById = (id: number) => data.patients.find((p) => p.id === id);
  const appts = useMemo(() => [...data.appointments].sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || ""))), [data.appointments]);
  const t0 = today(), t1 = addDays(1), t7 = addDays(7);

  const patients = useMemo(() => data.patients.filter((p) => !q || (p.name + (p.phone || "")).includes(q)).sort((a, b) => b.id - a.id), [data.patients, q]);
  const todayAppts = appts.filter((a) => !a.done && a.date === t0);
  const week = appts.filter((a) => !a.done && a.date >= t0 && a.date <= t7);
  const unpaid = data.appointments.filter((a) => a.done && a.fee && !a.paid);
  const totalUnpaid = unpaid.reduce((s, a) => s + (a.fee || 0), 0);

  const savePatient = () => {
    if (!pf || !pf.name.trim()) { setErr(ar ? "اكتب اسم المريض" : "Name required"); return; }
    if (pf.id) onChange({ ...data, patients: data.patients.map((p) => (p.id === pf.id ? { ...p, name: pf.name.trim(), phone: pf.phone.trim(), age: pf.age.trim(), notes: pf.notes.trim() } : p)) });
    else onChange({ ...data, patients: [{ id: Date.now(), name: pf.name.trim(), phone: pf.phone.trim(), age: pf.age.trim(), notes: pf.notes.trim(), createdAt: today() }, ...data.patients] });
    setPf(null); setErr("");
  };
  const delPatient = (id: number) => { if (openId === id) setOpenId(null); onChange({ ...data, patients: data.patients.filter((p) => p.id !== id), appointments: data.appointments.filter((a) => a.patientId !== id) }); };

  const addAppt = () => {
    if (!af) return; const pid = parseInt(af.patientId); if (!pid || !af.date) { setErr(ar ? "اختر المريض والتاريخ" : "Required"); return; }
    const did = af.doctorId ? parseInt(af.doctorId) : undefined;
    onChange({ ...data, appointments: [...data.appointments, { id: Date.now(), patientId: pid, date: af.date, time: af.time, reason: af.reason.trim(), doctorId: did, doctorName: doctorName(did), done: false, fee: af.fee ? parseFloat(af.fee) : undefined, paid: false }] });
    setAf(null); setErr("");
  };
  const finishAppt = (a: Appointment) => {
    const v = dc[a.id] || { diagnosis: "", fee: a.fee ? String(a.fee) : "" };
    onChange({ ...data, appointments: data.appointments.map((x) => (x.id === a.id ? { ...x, done: true, diagnosis: v.diagnosis.trim(), fee: v.fee ? parseFloat(v.fee) : x.fee } : x)) });
  };
  const togglePaid = (a: Appointment) => onChange({ ...data, appointments: data.appointments.map((x) => (x.id === a.id ? { ...x, paid: !x.paid } : x)) });

  const reminder = (a: Appointment) => { const p = patientById(a.patientId); return `السيد/ة ${p?.name || ""}، نذكّركم بموعدكم${a.reason ? ` (${a.reason})` : ""} يوم ${a.date}${a.time ? ` الساعة ${a.time}` : ""}.\n${officeName}`; };
  const copyReminder = async (a: Appointment) => { try { await navigator.clipboard.writeText(reminder(a)); setCopied(a.id); setTimeout(() => setCopied(null), 1500); } catch { /* ignore */ } };

  const Kpi = ({ label, value, tone = "text-slate-800", onClick, alert }: { label: string; value: string; tone?: string; onClick?: () => void; alert?: boolean }) => (
    <button type="button" disabled={!onClick} onClick={onClick} className={`text-start bg-white border rounded-2xl px-4 py-3 ${onClick ? "cursor-pointer hover:border-slate-300" : "cursor-default"} ${alert ? "border-rose-300" : "border-slate-200"}`}>
      <div className="text-[11px] font-bold text-slate-500">{label}</div><div className={`text-xl font-black ${tone}`}>{value}</div>
    </button>
  );

  const apptRow = (a: Appointment) => {
    const p = patientById(a.patientId); const late = !a.done && a.date < t0;
    const draft = dc[a.id] || { diagnosis: a.diagnosis || "", fee: a.fee ? String(a.fee) : "" };
    return (
      <div key={a.id} className={`bg-white border rounded-2xl px-4 py-3 space-y-2 ${late ? "border-rose-300" : "border-slate-200"}`}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-24 shrink-0"><div className="text-xs font-black text-slate-800">{a.time || "—"}</div><div className="text-[11px] font-bold text-slate-500">{a.date}</div></div>
          <div className="flex-1 min-w-[160px]">
            <div className="text-xs font-black text-slate-800">{p?.name || "—"}{p?.phone ? <span className="text-slate-400 font-bold"> · {p.phone}</span> : ""}</div>
            <div className="text-[11px] text-slate-500 font-bold">{a.reason}{a.doctorName ? ` · ${a.doctorName}` : ""}</div>
            {a.done && a.diagnosis && <div className="text-[11px] text-emerald-700 font-bold mt-0.5">{a.diagnosis}</div>}
          </div>
          {a.done && a.fee ? (
            <button type="button" onClick={() => togglePaid(a)} className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black border cursor-pointer ${a.paid ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>{fmt(a.fee)} {currency} · {a.paid ? (ar ? "مدفوع" : "Paid") : (ar ? "غير مدفوع" : "Unpaid")}</button>
          ) : null}
          {!a.done && <button type="button" onClick={() => copyReminder(a)} className="px-2.5 py-1.5 rounded-lg text-[11px] font-black border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer flex items-center gap-1"><Copy size={12} />{copied === a.id ? (ar ? "تم النسخ" : "Copied") : (ar ? "نسخ تذكير" : "Reminder")}</button>}
          <button type="button" title={ar ? "حذف" : "Delete"} onClick={() => onChange({ ...data, appointments: data.appointments.filter((x) => x.id !== a.id) })} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"><Trash2 size={14} /></button>
        </div>
        {!a.done && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 bg-slate-50 rounded-xl p-3">
            <input className={`${inp} col-span-2`} placeholder={ar ? "التشخيص / ملاحظة الكشف" : "Diagnosis"} value={draft.diagnosis} onChange={(e) => setDc({ ...dc, [a.id]: { ...draft, diagnosis: e.target.value } })} />
            <input className={inp} type="number" placeholder={ar ? `رسوم الكشف (${currency})` : "Fee"} value={draft.fee} onChange={(e) => setDc({ ...dc, [a.id]: { ...draft, fee: e.target.value } })} />
            <button type="button" onClick={() => finishAppt(a)} className="px-4 py-2 rounded-xl text-xs font-black bg-teal-600 text-white cursor-pointer flex items-center justify-center gap-1"><Check size={13} />{ar ? "إنهاء الكشف" : "Finish"}</button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4" dir={ar ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-800 flex items-center gap-2"><Stethoscope size={20} className="text-teal-700" />{page === "patients" ? (ar ? "المرضى" : "Patients") : (ar ? "المواعيد" : "Appointments")}</h1>
          <p className="text-xs text-slate-500 mt-1 font-bold">{page === "patients" ? (ar ? "ملف لكل مريض: بياناته ومواعيده وتاريخه مع العيادة." : "") : (ar ? "جدول اليوم أولًا، وسجّل تشخيص ورسوم كل كشف بضغطة." : "")}</p>
        </div>
        <div>
          {page === "patients" ? (
            <button type="button" onClick={() => setPf({ name: "", phone: "", age: "", notes: "" })} className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-black px-4 py-2.5 rounded-xl text-xs cursor-pointer"><Plus size={15} />{ar ? "مريض جديد" : "New patient"}</button>
          ) : (
            <button type="button" disabled={data.patients.length === 0} onClick={() => setAf({ patientId: "", date: today(), time: "", reason: "", doctorId: myId && doctors.some((d) => d.id === myId) ? String(myId) : "", fee: "" })} className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white font-black px-4 py-2.5 rounded-xl text-xs cursor-pointer"><Plus size={15} />{ar ? "موعد جديد" : "New appointment"}</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <Kpi label={ar ? "عدد المرضى" : "Patients"} value={String(data.patients.length)} onClick={() => onNavigate("patients")} />
        <Kpi label={ar ? "مواعيد اليوم" : "Today"} value={String(todayAppts.length)} tone="text-teal-700" onClick={() => onNavigate("appointments")} />
        <Kpi label={ar ? "خلال 7 أيام" : "Next 7 days"} value={String(week.length)} tone="text-sky-700" onClick={() => onNavigate("appointments")} />
        <Kpi label={ar ? `رسوم غير محصّلة (${currency})` : "Unpaid fees"} value={fmt(totalUnpaid)} tone={totalUnpaid ? "text-rose-600" : "text-slate-800"} alert={totalUnpaid > 0} />
      </div>

      {err && !pf && !af && <div className="text-xs font-bold text-rose-600">{err}</div>}

      {page === "patients" ? (
        <>
          <div className="relative max-w-sm"><Search size={14} className="absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" /><input className={`${inp} ps-9`} placeholder={ar ? "ابحث بالاسم أو الجوال…" : "Search…"} value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="space-y-2.5">
            {patients.length === 0 && <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-xs font-bold text-slate-400">{ar ? "لا يوجد مرضى بعد." : "No patients"}</div>}
            {patients.map((p) => {
              const open = openId === p.id; const hist = appts.filter((a) => a.patientId === p.id);
              const next = hist.find((a) => !a.done && a.date >= t0);
              return (
                <div key={p.id} className={`bg-white border rounded-2xl ${open ? "border-teal-300" : "border-slate-200"}`}>
                  <div className="p-4 flex flex-wrap items-center gap-3 cursor-pointer" onClick={() => setOpenId(open ? null : p.id)}>
                    <div className="w-9 h-9 rounded-full bg-teal-50 text-teal-700 font-black flex items-center justify-center shrink-0">{p.name.trim().charAt(0)}</div>
                    <div className="min-w-0 flex-1">
                      <div className="font-black text-sm text-slate-800">{p.name}</div>
                      <div className="text-[11px] font-bold text-slate-500 mt-0.5 flex items-center gap-2">{p.phone && <span className="flex items-center gap-1"><Phone size={11} />{p.phone}</span>}{p.age && <span>{p.age}</span>}{next && <span className="text-sky-700">{ar ? "الموعد القادم" : "Next"}: {next.date}</span>}</div>
                    </div>
                    <span className="text-[11px] font-black text-slate-500">{hist.length} {ar ? "كشف" : "visits"}</span>
                    {open ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                  </div>
                  {open && (
                    <div className="border-t border-slate-100 p-4 space-y-3 bg-slate-50/50 rounded-b-2xl">
                      {p.notes && <div className="text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">{p.notes}</div>}
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => setPf({ id: p.id, name: p.name, phone: p.phone || "", age: p.age || "", notes: p.notes || "" })} className="px-3 py-2 rounded-xl text-[11px] font-black border border-slate-200 bg-white text-slate-700 cursor-pointer flex items-center gap-1"><Pencil size={12} />{ar ? "تعديل" : "Edit"}</button>
                        <button type="button" onClick={() => setAf({ patientId: String(p.id), date: today(), time: "", reason: "", doctorId: "", fee: "" })} className="px-3 py-2 rounded-xl text-[11px] font-black border border-slate-200 bg-white text-slate-700 cursor-pointer flex items-center gap-1"><Plus size={12} />{ar ? "حجز موعد" : "New appointment"}</button>
                        {confirmDel === p.id ? (
                          <button type="button" onClick={() => { delPatient(p.id); setConfirmDel(null); }} className="px-3 py-2 rounded-xl text-[11px] font-black bg-rose-600 text-white cursor-pointer">{ar ? "تأكيد حذف الملف" : "Confirm"}</button>
                        ) : (
                          <button type="button" onClick={() => setConfirmDel(p.id)} className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 cursor-pointer ms-auto"><Trash2 size={14} /></button>
                        )}
                      </div>
                      <div className="text-xs font-black text-slate-700">{ar ? "سجل الكشوفات" : "Visit history"}</div>
                      {hist.length === 0 && <div className="text-xs font-bold text-slate-400">{ar ? "لا يوجد بعد." : "None"}</div>}
                      {hist.map((a) => (
                        <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold bg-white border border-slate-200 rounded-xl px-3 py-2">
                          <span>{a.date}{a.time ? ` ${a.time}` : ""} — {a.reason || (ar ? "بدون سبب مذكور" : "—")}{a.doctorName ? ` · ${a.doctorName}` : ""}</span>
                          <span className={a.done ? "text-emerald-700" : "text-amber-600"}>{a.done ? (a.diagnosis || (ar ? "تمّ الكشف" : "Done")) : (ar ? "لم يحن بعد" : "Upcoming")}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <select className={`${inp} max-w-[200px]`} value={dr} onChange={(e) => setDr(e.target.value)}>
              <option value="all">{ar ? "كل الأطباء" : "All doctors"}</option>
              {myId && doctors.some((d) => d.id === myId) && <option value="mine">{ar ? "مواعيدي أنا" : "Mine"}</option>}
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          {(() => {
            const mine = (a: Appointment) => (dr === "all" ? true : dr === "mine" ? a.doctorId === myId : String(a.doctorId ?? "") === dr);
            const L = appts.filter(mine);
            const groups: { t: string; tone: string; list: Appointment[] }[] = [
              { t: ar ? "متأخرة" : "Overdue", tone: "text-rose-600", list: L.filter((a) => !a.done && a.date < t0) },
              { t: ar ? "اليوم" : "Today", tone: "text-teal-700", list: L.filter((a) => !a.done && a.date === t0) },
              { t: ar ? "غدًا" : "Tomorrow", tone: "text-sky-700", list: L.filter((a) => !a.done && a.date === t1) },
              { t: ar ? "خلال الأسبوع" : "This week", tone: "text-slate-700", list: L.filter((a) => !a.done && a.date > t1 && a.date <= t7) },
              { t: ar ? "لاحقًا" : "Later", tone: "text-slate-600", list: L.filter((a) => !a.done && a.date > t7) },
              { t: ar ? "مكتملة" : "Done", tone: "text-slate-400", list: L.filter((a) => a.done).reverse().slice(0, 30) }
            ];
            if (!L.length) return <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-xs font-bold text-slate-400">{data.patients.length === 0 ? (<>{ar ? "أضف مريضًا أولًا" : "Add a patient first"} <button type="button" onClick={() => onNavigate("patients")} className="text-teal-700 underline cursor-pointer">{ar ? "اذهب للمرضى" : "Patients"}</button></>) : (ar ? "لا مواعيد بعد." : "No appointments")}</div>;
            return groups.filter((g) => g.list.length).map((g) => (
              <div key={g.t} className="space-y-2">
                <h3 className={`font-black text-sm ${g.tone}`}>{g.t} ({g.list.length})</h3>
                {g.list.map((a) => apptRow(a))}
              </div>
            ));
          })()}
        </>
      )}

      {pf && (
        <div className="fixed inset-0 z-[80] bg-slate-900/40 flex items-center justify-center p-3" onClick={() => setPf(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3" onClick={(e) => e.stopPropagation()} dir={ar ? "rtl" : "ltr"}>
            <div className="flex items-center justify-between"><h3 className="font-black text-base text-slate-800">{pf.id ? (ar ? "تعديل بيانات المريض" : "Edit patient") : (ar ? "مريض جديد" : "New patient")}</h3><button type="button" onClick={() => setPf(null)} className="p-1.5 text-slate-400 cursor-pointer"><X size={18} /></button></div>
            <div><label className={lbl}>{ar ? "الاسم *" : "Name *"}</label><input className={inp} value={pf.name} onChange={(e) => setPf({ ...pf, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-2.5">
              <div><label className={lbl}>{ar ? "الجوال" : "Phone"}</label><input className={inp} value={pf.phone} onChange={(e) => setPf({ ...pf, phone: e.target.value })} /></div>
              <div><label className={lbl}>{ar ? "العمر" : "Age"}</label><input className={inp} value={pf.age} onChange={(e) => setPf({ ...pf, age: e.target.value })} /></div>
            </div>
            <div><label className={lbl}>{ar ? "ملاحظات (حساسية، أمراض مزمنة…)" : "Notes"}</label><textarea rows={2} className={inp} value={pf.notes} onChange={(e) => setPf({ ...pf, notes: e.target.value })} /></div>
            {err && <div className="text-xs font-bold text-rose-600">{err}</div>}
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setPf(null)} className="px-4 py-2.5 rounded-xl text-xs font-black border border-slate-200 text-slate-600 cursor-pointer">{ar ? "إلغاء" : "Cancel"}</button><button type="button" onClick={savePatient} className="px-5 py-2.5 rounded-xl text-xs font-black bg-teal-600 text-white cursor-pointer">{ar ? "حفظ" : "Save"}</button></div>
          </div>
        </div>
      )}

      {af && (
        <div className="fixed inset-0 z-[80] bg-slate-900/40 flex items-center justify-center p-3" onClick={() => setAf(null)}>
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-3" onClick={(e) => e.stopPropagation()} dir={ar ? "rtl" : "ltr"}>
            <div className="flex items-center justify-between"><h3 className="font-black text-base text-slate-800">{ar ? "موعد جديد" : "New appointment"}</h3><button type="button" onClick={() => setAf(null)} className="p-1.5 text-slate-400 cursor-pointer"><X size={18} /></button></div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="col-span-2"><label className={lbl}>{ar ? "المريض *" : "Patient *"}</label><select className={inp} value={af.patientId} onChange={(e) => setAf({ ...af, patientId: e.target.value })}><option value="">—</option>{data.patients.map((p) => <option key={p.id} value={p.id}>{p.name}{p.phone ? ` (${p.phone})` : ""}</option>)}</select></div>
              <div><label className={lbl}>{ar ? "التاريخ *" : "Date *"}</label><input className={inp} type="date" value={af.date} onChange={(e) => setAf({ ...af, date: e.target.value })} /></div>
              <div><label className={lbl}>{ar ? "الوقت" : "Time"}</label><input className={inp} type="time" value={af.time} onChange={(e) => setAf({ ...af, time: e.target.value })} /></div>
              <div><label className={lbl}>{ar ? "الطبيب" : "Doctor"}</label><select className={inp} value={af.doctorId} onChange={(e) => setAf({ ...af, doctorId: e.target.value })}><option value="">{ar ? "غير محدد" : "Unassigned"}</option>{doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
              <div><label className={lbl}>{ar ? `رسوم متوقعة (${currency})` : "Fee"}</label><input className={inp} type="number" value={af.fee} onChange={(e) => setAf({ ...af, fee: e.target.value })} /></div>
              <div className="col-span-2"><label className={lbl}>{ar ? "سبب الزيارة" : "Reason"}</label><input className={inp} value={af.reason} onChange={(e) => setAf({ ...af, reason: e.target.value })} /></div>
            </div>
            {err && <div className="text-xs font-bold text-rose-600">{err}</div>}
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setAf(null)} className="px-4 py-2.5 rounded-xl text-xs font-black border border-slate-200 text-slate-600 cursor-pointer">{ar ? "إلغاء" : "Cancel"}</button><button type="button" onClick={addAppt} className="px-5 py-2.5 rounded-xl text-xs font-black bg-teal-600 text-white cursor-pointer">{ar ? "حفظ" : "Save"}</button></div>
          </div>
        </div>
      )}
    </div>
  );
};
