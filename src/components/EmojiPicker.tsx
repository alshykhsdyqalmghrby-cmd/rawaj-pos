import React, { useMemo, useState } from "react";
import { Search, X } from "lucide-react";

const g = (s: string) => Array.from(new Set(s.split(/\s+/).filter(Boolean)));

export const EMOJI_GROUPS: { key: string; ar: string; icon: string; items: string[] }[] = [
  { key: "meals", ar: "وجبات", icon: "🍔", items: g("🍔 🍟 🌭 🍕 🥪 🌮 🌯 🥙 🧆 🥗 🍝 🍜 🍲 🍛 🍣 🍱 🥟 🍤 🍙 🍚 🍘 🥘 🍳 🥞 🧇 🥓 🥩 🍗 🍖 🦴 🥚 🧀 🥫 🍿 🥠 🥡 🫔 🥣 🥧 🍽️ 🍴 🥄") },
  { key: "bakery", ar: "مخبوزات وحلويات", icon: "🍰", items: g("🍞 🥖 🥐 🥨 🥯 🫓 🧁 🍰 🎂 🍮 🍭 🍬 🍫 🍩 🍪 🍯 🍦 🍧 🍨 🥧 🍡 🍢 🍥 🥮 🧈 🧂") },
  { key: "drinks", ar: "مشروبات", icon: "☕", items: g("☕ 🍵 🫖 🧋 🥤 🧃 🧉 🥛 🍼 🍶 🍺 🍻 🥂 🍷 🥃 🍸 🍹 🍾 🧊 🥢 🫗 💧 🚰") },
  { key: "fruit", ar: "فواكه", icon: "🍎", items: g("🍎 🍏 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🫒 🥑") },
  { key: "veg", ar: "خضروات", icon: "🥕", items: g("🥕 🌽 🌶️ 🫑 🥒 🥬 🥦 🧄 🧅 🥔 🍠 🍄 🥜 🌰 🫘 🍆 🫛 🌾 🌿 🍃 🍀") },
  { key: "meat", ar: "لحوم وبحريات", icon: "🥩", items: g("🥩 🍗 🍖 🥓 🌭 🐟 🐠 🦐 🦞 🦀 🦑 🐙 🥚 🐔 🐄 🐑 🐐 🐖") },
  { key: "grocery", ar: "بقالة ومعلبات", icon: "🛒", items: g("🛒 🛍️ 🧺 🥫 🧂 🫙 🍯 🧈 🥛 🍞 🥚 🛢️ 📦 🧴 🧼 🧻 🧽 🍼 🐾 🐶 🐱") },
  { key: "home", ar: "منزل ومنظفات", icon: "🧼", items: g("🧼 🧴 🧽 🧹 🧺 🧻 🪣 🚿 🛁 🚽 🪥 🪒 🕯️ 💡 🔦 🪑 🛋️ 🛏️ 🚪 🪟 🧯 🔑 🗝️ 🪞 🖼️ 🧸 🪴 🏺 🍽️ 🥄 🍴 🔪 🫖") },
  { key: "care", ar: "صيدلية وعناية", icon: "💊", items: g("💊 💉 🩺 🩹 🩸 🧬 🔬 🌡️ 😷 🦷 👓 🕶️ 🧴 💄 💅 💇 🧖 🪮 🧼 🌸 🌹 🌺 🌼 🪷 🧪 ⚕️ 🧫 🩻") },
  { key: "clothes", ar: "ملابس وأزياء", icon: "👗", items: g("👗 👔 👕 👖 🧥 🥼 🦺 👚 👘 🥻 🩱 🩳 🧣 🧤 🧦 👞 👟 🥾 👠 👡 👢 👒 🎩 🧢 👜 👝 👛 🎒 💼 👑 💍 💎 ⌚ 🕶️ 🩲") },
  { key: "tech", ar: "إلكترونيات", icon: "📱", items: g("📱 💻 🖥️ ⌨️ 🖱️ 🖨️ 📷 📸 📹 🎥 📺 📻 🎧 🎤 🎮 🕹️ 🔌 🔋 💾 💿 📀 📡 🔭 🛰️ ⌚ 📞 ☎️ 📟 🔊 📲 🧮 💡 🪫") },
  { key: "tools", ar: "أدوات وورش", icon: "🔧", items: g("🔧 🔨 ⛏️ 🪓 🪚 🔩 ⚙️ 🧰 🪛 🧲 🔗 ⛓️ 📏 📐 ✂️ 🪡 🧵 🧶 🪢 🛠️ 🔌 💡 🪜 🛢️ ⛽ 🏗️ 🧱 🪵 🪨 🔥") },
  { key: "office", ar: "مكتب وقرطاسية", icon: "📚", items: g("📚 📖 📒 📓 📔 📕 📗 📘 📙 📝 ✏️ 🖊️ 🖋️ 🖌️ 🖍️ 📎 🖇️ 📌 📍 📋 📁 📂 🗂️ 🗃️ 🗄️ 📅 📆 📇 💼 📊 📈 📉 🧾 ✉️ 📧 📦 🏷️ 🔖") },
  { key: "sport", ar: "رياضة وألعاب", icon: "⚽", items: g("⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🎱 🏓 🏸 🥊 🥋 🏋️ 🚴 🏊 ⛳ 🎣 🛹 🎿 🏆 🥇 🎯 🎳 🎲 ♟️ 🧩 🎮 🪀 🪁 🧸 🎨 🎭 🎸 🎹 🥁 🎷 🎺 🎻") },
  { key: "gifts", ar: "هدايا ومناسبات", icon: "🎁", items: g("🎁 🎀 🎉 🎊 🎈 🎂 🕯️ 💐 🌹 💝 💌 🎄 🎃 🧧 🪅 🎎 🏮 🪔 🌙 ⭐ ✨ 🎆 🎇 🧸 📿 🕌 🕋") },
  { key: "auto", ar: "سيارات ونقل", icon: "🚗", items: g("🚗 🚕 🚙 🚌 🚚 🚛 🏍️ 🛵 🚲 🛴 🚜 🚑 🚒 🚓 ✈️ 🚀 🚢 ⛵ 🛞 ⛽ 🔧 🛢️ 🪫 🔋 🅿️ 🚦 🛣️ 📦 🚚") },
  { key: "pets", ar: "حيوانات وزراعة", icon: "🐾", items: g("🐾 🐶 🐱 🐰 🐹 🐦 🦜 🐠 🐴 🐄 🐑 🐓 🐝 🦋 🌱 🌳 🌴 🌵 🌻 🌷 🌾 🪴 🧑‍🌾 🚜 🪱") },
  { key: "services", ar: "خدمات ومكاتب", icon: "⚖️", items: g("⚖️ 📜 🖋️ 🏛️ 🏦 💳 💵 💰 🪙 🧾 📊 📈 🧮 🤝 📞 💬 🗂️ 🏢 🏠 🏭 🏗️ 🛠️ 🎓 🩺 🧑‍💼 🧑‍🔧 🧑‍🍳 ✂️ 💇 🧖") },
  { key: "symbols", ar: "رموز وأشكال", icon: "⭐", items: g("⭐ 🌟 ✨ 🔥 ❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🏷️ 🔖 ✅ ❌ ⚠️ ❗ ❓ 💯 🆕 🆓 🔝 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ 🟥 🟧 🟨 🟩 🟦 🟪 ♻️ ➕ ➖ ✖️ ➗ 💲 ⚡ ☀️ 🌙 ☁️ ❄️ 💧") }
];

interface Props { value: string; onPick: (e: string) => void; onClose: () => void; ar?: boolean }

/** Full-width emoji picker with categories, a search over category names and a free "paste any emoji" box. */
export const EmojiPicker: React.FC<Props> = ({ value, onPick, onClose, ar = true }) => {
  const [group, setGroup] = useState(EMOJI_GROUPS[0].key);
  const [q, setQ] = useState("");
  const [custom, setCustom] = useState("");
  const recent = useMemo(() => { try { return JSON.parse(localStorage.getItem("barq_recent_emoji") || "[]") as string[]; } catch { return []; } }, []);
  const pick = (e: string) => {
    try { localStorage.setItem("barq_recent_emoji", JSON.stringify([e, ...recent.filter((x) => x !== e)].slice(0, 16))); } catch { /* ignore */ }
    onPick(e);
  };
  const query = q.trim();
  const shown = query
    ? Array.from(new Set(EMOJI_GROUPS.filter((x) => x.ar.includes(query) || x.key.includes(query.toLowerCase())).flatMap((x) => x.items)))
    : (EMOJI_GROUPS.find((x) => x.key === group) || EMOJI_GROUPS[0]).items;
  const total = EMOJI_GROUPS.reduce((a, x) => a + x.items.length, 0);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden" dir={ar ? "rtl" : "ltr"}>
      <div className="flex items-center gap-2 p-2.5 border-b border-slate-100">
        <div className="relative flex-1">
          <Search size={13} className="absolute top-1/2 -translate-y-1/2 start-2.5 text-slate-400 pointer-events-none" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={ar ? `ابحث باسم القسم (مثال: مشروبات، ملابس)… ${total}+ أيقونة` : `Search a category… ${total}+ icons`} className="w-full bg-slate-50 border border-slate-200 rounded-xl ps-8 pe-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500" />
        </div>
        <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer" title={ar ? "إغلاق" : "Close"}><X size={16} /></button>
      </div>
      {!query && (
        <div className="flex gap-1 overflow-x-auto no-scrollbar px-2.5 py-2 border-b border-slate-100">
          {EMOJI_GROUPS.map((x) => (
            <button key={x.key} type="button" onClick={() => setGroup(x.key)} className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black cursor-pointer transition-colors ${group === x.key ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
              <span className="text-sm leading-none">{x.icon}</span>{x.ar}
            </button>
          ))}
        </div>
      )}
      {recent.length > 0 && !query && (
        <div className="px-2.5 pt-2 flex items-center gap-1 flex-wrap"><span className="text-[10px] font-black text-slate-400 me-1">{ar ? "الأخيرة" : "Recent"}</span>
          {recent.map((e) => <button key={e} type="button" onClick={() => pick(e)} className="w-8 h-8 text-lg rounded-lg hover:bg-slate-100 cursor-pointer">{e}</button>)}</div>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(40px,1fr))] gap-1 p-2.5 max-h-56 overflow-y-auto" style={{ fontFamily: '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif' }}>
        {shown.length === 0 && <div className="col-span-full text-center text-xs font-bold text-slate-400 py-6">{ar ? "لا نتائج. جرّب اسم قسم آخر أو الصق أيقونة بالأسفل." : "No results"}</div>}
        {shown.map((e) => (
          <button key={e} type="button" onClick={() => pick(e)} className={`h-10 text-2xl leading-none flex items-center justify-center rounded-xl cursor-pointer transition-all hover:bg-teal-50 hover:scale-110 ${value === e ? "bg-teal-100 ring-2 ring-teal-500" : ""}`}>{e}</button>
        ))}
      </div>
      <div className="flex items-center gap-2 p-2.5 border-t border-slate-100 bg-slate-50">
        <span className="text-[11px] font-black text-slate-500 shrink-0">{ar ? "أيقونة أخرى:" : "Other:"}</span>
        <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={ar ? "اكتب أو الصق أي أيقونة 😀 (Win + .)" : "Paste any emoji (Win + .)"} className="flex-1 min-w-0 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-sm font-bold focus:outline-none focus:border-teal-500" />
        <button type="button" disabled={!custom.trim()} onClick={() => { pick(Array.from(custom.trim()).slice(0, 2).join("") === custom.trim() ? custom.trim() : Array.from(custom.trim())[0]); setCustom(""); }} className="px-3 py-1.5 bg-teal-600 disabled:opacity-40 text-white rounded-xl text-xs font-black cursor-pointer">{ar ? "استخدم" : "Use"}</button>
      </div>
    </div>
  );
};
