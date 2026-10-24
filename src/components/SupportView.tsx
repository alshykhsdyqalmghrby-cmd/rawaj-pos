import React, { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Mail, User, Phone, CheckCircle2, MessageSquare, Loader2 } from "lucide-react";
import { Account, Settings } from "../types";
import { getBaseApiUrl, robustFetch } from "../utils/api";

interface SupportViewProps {
  settings: Settings;
  account?: Account;
  onClose?: () => void;
  currentLang?: string;
}

interface ChatMessage {
  sender: "user" | "ai";
  text: string;
  time: string;
}

const LOCAL_SUPPORT_TRANSLATIONS: Record<string, {
  aiGreeting: string;
  supportTitle: string;
  activeStatus: string;
  poweredBy: string;
  closeSupport: string;
  placeholder: string;
  suggestProd: string;
  suggestBarcode: string;
  suggestReports: string;
  formTitle: string;
  formDesc: string;
  labelName: string;
  labelPhone: string;
  labelEmail: string;
  labelMessage: string;
  messagePlaceholder: string;
  submitBtn: string;
  sending: string;
  successMsg: string;
  errorMsg: string;
  aiThinking: string;
}> = {
  ar: {
    aiGreeting: `مرحباً بك في نيكسوس كاشير الذكي! 🤖 أنا الدعم الفني الذكي الخاص بمتجرك.

يسعدني مساعدتك في الإجابة على أي تساؤلات أو اقتراحات لتطوير متجرك. كما يمكنك تسجيل متطلباتك الفنية عبر النموذج الموجود على اليسار لإرسالها فوراً لبريد الدعم الفني:
alshykhsdyqalmghrby@gmail.com `,
    supportTitle: "الدعم الفني والذكي",
    activeStatus: "نشط ومتوفر في خدمتك دائماً",
    poweredBy: "مدعوم بـ Gemini AI",
    closeSupport: "✕ إغلاق الدعم",
    placeholder: "أرسل رسالة للبوت أو اسأله عن أي جزء بالنظام المالي...",
    suggestProd: "📋 إضافة منتج جديد؟",
    suggestBarcode: "📷 تشغيل الكاميرا والباركود",
    suggestReports: "📊 تقارير المبيعات والأرباح",
    formTitle: "إرسال المتطلبات بالبريد الإلكتروني",
    formDesc: "اكتب أي مشاكل، متطلبات خاصة، أو رغبة في التعديل ليقوم الروبوت بتجميعها وإرسالها فوراً إلى البريد الإداري المسجل لمتجرك ومسؤول النظام.",
    labelName: "اسم الكاشير أو العميل",
    labelPhone: "رقم الجوال للاتصال",
    labelEmail: "البريد الإلكتروني للمرسل",
    labelMessage: "رسالة الشرح / المتطلبات الإضافية",
    messagePlaceholder: "اكتب بالتفصيل ما ترغب في إضافته أو تعديله ليتم فحصه فوراً...",
    submitBtn: "إرسال الطلب الآن للدعم فورا",
    sending: "جاري الإرسال...",
    successMsg: "تم بنجاح! تم إرسال متطلباتك وتصميم البوت بالبريد الإلكتروني إلى: alshykhsdyqalmghrby@gmail.com",
    errorMsg: "فشل إرسال البريد الإلكتروني. يرجى مراجعة إعدادات الخادم.",
    aiThinking: "الدعم الفني يفكر في طلبك الآن..."
  },
  en: {
    aiGreeting: `Welcome to BARQ CASHIER! 🤖 I am your store's intelligent technical support assistant.

I'm happy to help answer any questions or suggestions you may have. You can also submit your technical requirements using the form on the right to send them immediately to our technical support email:
alshykhsdyqalmghrby@gmail.com`,
    supportTitle: "Smart Tech Support",
    activeStatus: "Active and always ready to serve you",
    poweredBy: "Powered by Gemini AI",
    closeSupport: "✕ Close Support",
    placeholder: "Send a message to the bot or ask about any part of the system...",
    suggestProd: "📋 Add New Product?",
    suggestBarcode: "📷 Enable Camera & Barcode",
    suggestReports: "📊 Sales & Profits Reports",
    formTitle: "Email Requirements to Support",
    formDesc: "Write down any issues, custom requirements, or edit requests. The system will compile and send them instantly to the admin email & system controller.",
    labelName: "Cashier or Client Name",
    labelPhone: "Contact Phone Number",
    labelEmail: "Sender's Email Address",
    labelMessage: "Detailed Requirements / Description",
    messagePlaceholder: "Write in detail what you want to add or modify for instant review...",
    submitBtn: "Send Request to Support Now",
    sending: "Sending...",
    successMsg: "Successfully sent! Your requirements have been emailed to: alshykhsdyqalmghrby@gmail.com",
    errorMsg: "Failed to send email. Please review your server settings.",
    aiThinking: "Technical support is processing your request..."
  },
  fr: {
    aiGreeting: `Bienvenue sur BARQ CASHIER ! 🤖 Je suis l'assistant intelligent du support de votre boutique.

N'hésitez pas à me poser vos questions ou me faire part de vos suggestions. Vous pouvez également nous envoyer vos besoins techniques par e-mail en utilisant le formulaire de droite:
alshykhsdyqalmghrby@gmail.com`,
    supportTitle: "Support Technique Intelligent",
    activeStatus: "Actif et toujours prêt à vous aider",
    poweredBy: "Propulsé par Gemini AI",
    closeSupport: "✕ Fermer le Support",
    placeholder: "Envoyez un message au robot ou demandez-moi conseil...",
    suggestProd: "📋 Nouveau Produit ?",
    suggestBarcode: "📷 Activer Caméra & Code-barres",
    suggestReports: "📊 Rapports Ventes & Bénéfices",
    formTitle: "Envoyer les exigences par e-mail",
    formDesc: "Décrivez vos problèmes ou demandes d'édition. L'assistant les enverra instantanément à l'adresse du support technique.",
    labelName: "Nom du Caissier ou Client",
    labelPhone: "Numéro de Téléphone",
    labelEmail: "Adresse E-mail",
    labelMessage: "Description détaillée des besoins",
    messagePlaceholder: "Détaillez vos demandes d'ajout...",
    submitBtn: "Envoyer la demande maintenant",
    sending: "Envoi en cours...",
    successMsg: "Envoyé avec succès ! Vos besoins ont été transmis par e-mail à : alshykhsdyqalmghrby@gmail.com",
    errorMsg: "Échec de l'envoi de l'e-mail. Veuillez vérifier les configurations serveur.",
    aiThinking: "Le support technique analyse votre demande..."
  },
  de: {
    aiGreeting: `Willkommen bei BARQ CASHIER! 🤖 Ich bin der intelligente technische Support eurer Kasse.

Gerne beantworte ich dir alle betriebs- oder einstellungstechnischen Fragen. Du kannst uns auch deine speziellen Anforderungen über das rechte Formular senden:
alshykhsdyqalmghrby@gmail.com`,
    supportTitle: "Smarter Tech-Support",
    activeStatus: "Aktiv und jederzeit startbereit",
    poweredBy: "Unterstützt durch Gemini AI",
    closeSupport: "✕ Support Schließen",
    placeholder: "Sende eine Nachricht an den Bot, um mehr zu erfahren...",
    suggestProd: "📋 Neues Produkt anlegen?",
    suggestBarcode: "📷 Barcode über Kamera scannen",
    suggestReports: "📊 Umsatz & Gewinn Berichte",
    formTitle: "Anforderungen per E-Mail senden",
    formDesc: "Spezifiziere deine Wünsche für das System. Der Bot leitet sie direkt an den Administrations-Support weiter.",
    labelName: "Kassierer oder Kundenname",
    labelPhone: "Telefonnummer für Rückfragen",
    labelEmail: "Deine E-Mail-Adresse",
    labelMessage: "Detaillierte Beschreibung",
    messagePlaceholder: "Trage hier genau ein, was du anpassen oder erweitern möchtest...",
    submitBtn: "Anfrage jetzt absenden",
    sending: "Wird gesendet...",
    successMsg: "Erfolgreich übermittelt! Deine Anfrage wurde direkt an alshykhsdyqalmghrby@gmail.com gesendet",
    errorMsg: "Senden fehlgeschlagen. Bitte prüfe die Servereinstellungen.",
    aiThinking: "Der Support-Bot verarbeitet deine Anfrage..."
  },
  es: {
    aiGreeting: `¡Bienvenido a BARQ CASHIER! 🤖 Soy tu asistente de soporte técnico inteligente.

Estoy encantado de ayudarte a resolver cualquier duda. También puedes rellenar el formulario para enviar tus solicitudes al correo de la administración:
alshykhsdyqalmghrby@gmail.com`,
    supportTitle: "Soporte Técnico Inteligente",
    activeStatus: "Activo y a su servicio en todo momento",
    poweredBy: "Desarrollado con Gemini AI",
    closeSupport: "✕ Cerrar Soporte",
    placeholder: "Envía un mensaje al bot o consulta sobre el sistema...",
    suggestProd: "📋 ¿Cómo agregar producto?",
    suggestBarcode: "📷 Activar Cámara y Barcode",
    suggestReports: "📊 Reportes del Panel",
    formTitle: "Enviar requisitos por Email",
    formDesc: "Reporta fallos o solicita ajustes técnicos. El sistema recopilará y enviará la información instantáneamente al soporte de administración.",
    labelName: "Nombre de Cajero o Cliente",
    labelPhone: "Teléfono de Contacto",
    labelEmail: "Correo Electrónico",
    labelMessage: "Requisitos del Sistema",
    messagePlaceholder: "Describe en detalle el desarrollo que deseas solicitar...",
    submitBtn: "Enviar solicitud al soporte ahora",
    sending: "Enviando...",
    successMsg: "¡Sometido con éxito! Sus necesidades de soporte han sido enviadas a: alshykhsdyqalmghrby@gmail.com",
    errorMsg: "Error al enviar el correo. Por favor verifique los servidores.",
    aiThinking: "El soporte técnico está analizando su solicitud..."
  },
  hi: {
    aiGreeting: `नेक्सस कशियर में आपका स्वागत है! 🤖 मैं आपका स्टोर तकनीकी सहायता सहायक हूँ।

मैं आपके प्रश्न या सुझावों का उत्तर देने के लिए यहाँ हूँ। आप अपनी आवश्यकताओं को फॉर्म के माध्यम से सीधे भेज सकते हैं:
alshykhsdyqalmghrby@gmail.com`,
    supportTitle: "स्मार्ट तकनीकी सहायता",
    activeStatus: "सक्रिय और हमेशा आपकी सेवा में",
    poweredBy: "Gemini AI द्वारा संचालित",
    closeSupport: "✕ सहायता बंद करें",
    placeholder: "मैसेज भेजें या किसी भी हिस्से के बारे में पूछें...",
    suggestProd: "📋 नया उत्पाद जोड़ें?",
    suggestBarcode: "📷 कैमरा और बारकोड सक्षम करें",
    suggestReports: "📊 बिक्री और लाभ रिपोर्ट",
    formTitle: "आवश्यकताएं ईमेल करें",
    formDesc: "कोई समस्या या आवश्यकता लिखें। सिस्टम इसे संकलित कर सीधे एडमिनिस्ट्रेटर ईमेल पर भेज देगा।",
    labelName: "कैशियर या ग्राहक का नाम",
    labelPhone: "संपर्क फ़ोन नंबर",
    labelEmail: "ईमेल आईडी",
    labelMessage: "विस्तृत विवरण",
    messagePlaceholder: "आप जिस भाग में बदलाव कराना चाहते हैं, उसका विवरण लिखें...",
    submitBtn: "सहायता केंद्र को अभी भेजें",
    sending: "भेजा जा रहा है...",
    successMsg: "सफलतापूर्वक भेज दिया गया! आपकी आवश्यकताएं alshykhsdyqalmghrby@gmail.com पर भेज दी गई हैं।",
    errorMsg: "ईमेल भेजने में विफल। कृपया सेटिंग्स की जांच करें।",
    aiThinking: "तकनीकी सहायता आपके संदेश पर काम कर रही है..."
  }
};

export const SupportView: React.FC<SupportViewProps> = ({ settings, account, onClose, currentLang = "ar" }) => {
  const st = LOCAL_SUPPORT_TRANSLATIONS[currentLang] || LOCAL_SUPPORT_TRANSLATIONS.ar;
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    setMessages([
      {
        sender: "ai",
        text: st.aiGreeting,
        time: new Date().toLocaleTimeString(currentLang === "ar" ? "ar-SA" : "en-US", { hour: "2-digit", minute: "2-digit" })
      }
    ]);
  }, [currentLang, st.aiGreeting]);

  const [inputVal, setInputVal] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Email form states
  const [formName, setFormName] = useState(settings.cashierName || "");
  const [formPhone, setFormPhone] = useState(account?.phone || "");
  const [formEmail, setFormEmail] = useState(account?.email || "alshykhsdyqalmghrby@gmail.com");
  const [formMessage, setFormMessage] = useState("");
  const [emailStatus, setEmailStatus] = useState<{ success: boolean; text: string } | null>(null);
  const [emailLoading, setEmailLoading] = useState(false);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (textToSend?: string) => {
    const rawMsg = textToSend || inputVal.trim();
    if (!rawMsg) return;

    if (!textToSend) setInputVal("");

    const timeStr = new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" });
    setMessages((prev) => [...prev, { sender: "user", text: rawMsg, time: timeStr }]);
    setChatLoading(true);

    try {
      const response = await robustFetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: rawMsg })
      });

      const data = await response.json();
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: data.text || "عذراً، لم أتمكن من معالجة الطلب حالياً. يرجى المحاولة لاحقاً.",
          time: new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })
        }
      ]);
    } catch (err) {
      console.error("Chat fetch fails", err);
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: "تعذر الاتصال بخادم الذكاء الاصطناعي. يرجى التأكد من تشغيل خادم المنصة.",
          time: new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })
        }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleSendTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formMessage.trim()) return;

    setEmailLoading(true);
    setEmailStatus(null);

    try {
      const resp = await robustFetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerEmail: formEmail,
          customerPhone: formPhone,
          message: formMessage,
          storeName: settings.storeName
        })
      });

      const data = await resp.json();
      if (data.success) {
        setEmailStatus({
          success: true,
          text: `تم بنجاح! تم إرسال متطلباتك وتصميم البوت بالبريد الإلكتروني إلى: alshykhsdyqalmghrby@gmail.com`
        });
        setFormMessage("");
      } else {
        setEmailStatus({
          success: false,
          text: "فشل إرسال البريد الإلكتروني. يرجى مراجعة إعدادات الخادم."
        });
      }
    } catch (err) {
      console.error("Email API failed", err);
      setEmailStatus({
        success: false,
        text: "حدث خطأ أثناء إرسال البريد الإلكتروني. يرجى التحقق من اتصال الشبكة."
      });
    } finally {
      setEmailLoading(false);
    }
  };

  return (
    <div className={`flex-grow p-6 flex flex-col md:flex-row gap-6 overflow-hidden h-full ${currentLang === "ar" ? "text-right" : "text-left"}`} dir={currentLang === "ar" ? "rtl" : "ltr"}>
      
      {/* Bot Chat Section - Left/Center */}
      <div className="flex-1 bg-white border border-teal-100 rounded-3xl flex flex-col overflow-hidden shadow-sm h-full">
        {/* Header bar */}
        <div className="p-4 bg-teal-50/50 border-b border-teal-150 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-teal-500 rounded-xl flex items-center justify-center text-white font-extrabold animate-pulse">
              🤖
            </div>
            <div>
              <span className="block text-xs font-black text-teal-950">{st.supportTitle}</span>
              <span className="block text-[10px] text-teal-600 font-bold">{st.activeStatus}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full font-bold text-[9px]">
              {st.poweredBy}
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-[10px] font-black cursor-pointer shadow-md hover:shadow-rose-500/20 active:scale-95 transition-all text-center flex items-center gap-1"
              >
                {st.closeSupport}
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Chat Messages area */}
        <div className="flex-grow overflow-y-auto p-4 space-y-4 bg-teal-50/10">
          {messages.map((m, idx) => {
            const isAI = m.sender === "ai";
            return (
              <div
                key={idx}
                className={`flex w-full items-start gap-2.5 ${isAI ? "justify-start" : "justify-end"}`}
              >
                {isAI && (
                  <div className="w-7 h-7 bg-teal-100 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 mt-1">
                    🤖
                  </div>
                )}
                
                <div className="max-w-[80%] flex flex-col">
                  <div
                    className={`p-3.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap shadow-sm ${
                      isAI
                        ? "bg-white border border-teal-100 text-teal-950 rounded-tr-none font-bold"
                        : "bg-teal-500 text-white rounded-tl-none font-black"
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[9px] text-neutral-400 mt-1 font-bold font-mono px-1">
                    {m.time}
                  </span>
                </div>

                {!isAI && (
                  <div className="w-7 h-7 bg-emerald-100 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 mt-1">
                    👤
                  </div>
                )}
              </div>
            );
          })}

          {chatLoading && (
            <div className="flex items-center gap-2 text-teal-600 font-bold text-xs p-3.5 bg-white border border-teal-50 rounded-2xl w-max animate-pulse">
              <Loader2 size={14} className="animate-spin" />
              <span>{st.aiThinking}</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Suggestion Starter Buttons */}
        <div className="px-4 py-2 bg-teal-50/20 border-t border-teal-150 flex gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => handleSendMessage(currentLang === "ar" ? "كيف أقوم بإضافة منتج جديد يدوياً في كارت المخازن؟" : "How do I add a new product manually in the inventory?")}
            className="px-3 py-1.5 bg-white hover:bg-teal-50 border border-teal-200 text-teal-800 rounded-xl text-[10px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-all"
          >
            {st.suggestProd}
          </button>
          <button
            type="button"
            onClick={() => handleSendMessage(currentLang === "ar" ? "هل تدعم كاميرا الهاتف والكمبيوتر التعرف التلقائي على باركود المنتجات؟" : "Does the camera support automatic barcode scanning for products?")}
            className="px-3 py-1.5 bg-white hover:bg-teal-50 border border-teal-200 text-teal-800 rounded-xl text-[10px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-all"
          >
            {st.suggestBarcode}
          </button>
          <button
            type="button"
            onClick={() => handleSendMessage(currentLang === "ar" ? "كيف يمكنني مراجعة أرباح اليوم وصادرات الفاتورة الضريبية المبسطة؟" : "How do I review today's profits and invoice metrics?")}
            className="px-3 py-1.5 bg-white hover:bg-teal-50 border border-teal-200 text-teal-800 rounded-xl text-[10px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-all"
          >
            {st.suggestReports}
          </button>
        </div>

        {/* Input box */}
        <div className="p-3.5 bg-white border-t border-teal-150 flex gap-2 items-center shrink-0">
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder={st.placeholder}
            className="flex-grow px-4 py-3 bg-[#f2fbf9] border border-teal-100 rounded-2xl text-xs outline-none focus:border-teal-500 font-bold text-teal-950 placeholder:text-neutral-400"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSendMessage();
            }}
          />
          <button
            type="button"
            onClick={() => handleSendMessage()}
            className="w-11 h-11 bg-teal-500 hover:bg-teal-600 text-white rounded-2xl flex items-center justify-center shrink-0 shadow-md shadow-teal-500/10 hover:shadow-teal-500/20 active:scale-95 transition-all cursor-pointer"
          >
            <Send size={16} />
          </button>
        </div>
      </div>

      {/* Support ticketing form & WhatsApp Direct Contacts - Right Side */}
      <div className="w-full md:w-96 bg-white border border-teal-100 rounded-3xl p-5 flex flex-col shrink-0 shadow-sm space-y-4">
        
        {/* Direct WhatsApp Support Contacts (Saudi Arabia & Egypt) */}
        <div className="bg-gradient-to-br from-emerald-50 via-teal-50/40 to-emerald-50/20 border-2 border-emerald-500/30 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center gap-2 mb-2 pb-2 border-b border-emerald-200/60">
            <div className="w-7 h-7 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shadow-xs">
              💬
            </div>
            <div>
              <h4 className="text-xs font-black text-emerald-950">
                {currentLang === "ar" ? "الدعم الفني المباشر عبر الواتساب" : "Direct WhatsApp Support"}
              </h4>
              <span className="text-[9px] text-emerald-700 font-bold block">
                {currentLang === "ar" ? "تواصل فوري للتفعيل والاستفسارات" : "Instant Activation & Inquiries"}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {/* Saudi Arabia WhatsApp Contact */}
            <a
              href="https://wa.me/966535510523?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%D8%8C%20%D8%A3%D8%AD%D8%AA%D8%A7%D8%AC%20%D9%85%D8%B3%D8%A7%D8%B9%D8%AF%D8%A9%20%D9%81%D9%8A%20%D8%A8%D8%B1%D9%86%D8%A7%D9%85%D8%AC%20%D8%A8%D8%B1%D9%82%20%D9%83%D8%A7%D8%B4%D9%8A%D8%B1"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between p-2.5 bg-white hover:bg-emerald-100/50 border border-emerald-300/80 rounded-xl transition-all shadow-2xs group cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="text-lg">🇸🇦</span>
                <div className="text-right">
                  <span className="text-[10px] font-black text-slate-800 block">
                    {currentLang === "ar" ? "خدمة العملاء (المملكة العربية السعودية)" : "Saudi Support"}
                  </span>
                  <span className="text-[11px] font-mono font-black text-emerald-700 block tracking-wider" dir="ltr">
                    +966 53 551 0523
                  </span>
                </div>
              </div>
              <span className="text-[10px] bg-emerald-600 group-hover:bg-emerald-700 text-white font-black px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-xs">
                <span>واتساب</span>
                <span>↗</span>
              </span>
            </a>

            {/* Egypt WhatsApp Contact */}
            <a
              href="https://wa.me/201026867554?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%D8%8C%20%D8%A3%D8%AD%D8%AA%D8%A7%D8%AC%20%D9%85%D8%B3%D8%A7%D8%B9%D8%AF%D8%A9%20%D9%81%D9%8A%20%D8%A8%D8%B1%D9%86%D8%A7%D9%85%D8%AC%20%D8%A8%D8%B1%D9%82%20%D9%83%D8%A7%D8%B4%D9%8A%D8%B1"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between p-2.5 bg-white hover:bg-emerald-100/50 border border-emerald-300/80 rounded-xl transition-all shadow-2xs group cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="text-lg">🇪🇬</span>
                <div className="text-right">
                  <span className="text-[10px] font-black text-slate-800 block">
                    {currentLang === "ar" ? "خدمة العملاء (جمهورية مصر العربية)" : "Egypt Support"}
                  </span>
                  <span className="text-[11px] font-mono font-black text-emerald-700 block tracking-wider" dir="ltr">
                    +20 102 686 7554
                  </span>
                </div>
              </div>
              <span className="text-[10px] bg-emerald-600 group-hover:bg-emerald-700 text-white font-black px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-xs">
                <span>واتساب</span>
                <span>↗</span>
              </span>
            </a>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-black text-teal-950 flex items-center gap-1.5 mb-1">
            <Mail size={14} className="text-teal-500" />
            <span>{st.formTitle}</span>
          </h3>
          <p className="text-[9.5px] text-neutral-500 leading-relaxed font-bold mb-3">
            {st.formDesc}
          </p>
        </div>

        <form onSubmit={handleSendTicket} className="space-y-3 flex-grow flex flex-col justify-start">
          <div className="space-y-1">
            <label className="text-[10px] font-black text-neutral-500 block">{st.labelName}</label>
            <div className="relative">
              <span className={`absolute top-1/2 -translate-y-1/2 text-neutral-400 text-[10px] ${currentLang === 'ar' ? 'right-3' : 'left-3'}`}>
                <User size={12} />
              </span>
              <input
                type="text"
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className={`w-full py-2 bg-[#f2fbf9] border border-teal-50 rounded-xl text-[11px] font-bold outline-none text-teal-950 focus:border-teal-400 ${currentLang === 'ar' ? 'pr-8 pl-3 text-right' : 'pl-8 pr-3 text-left'}`}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-neutral-500 block">{st.labelPhone}</label>
            <div className="relative">
              <span className={`absolute top-1/2 -translate-y-1/2 text-neutral-400 text-[10px] ${currentLang === 'ar' ? 'right-3' : 'left-3'}`}>
                <Phone size={12} />
              </span>
              <input
                type="tel"
                required
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                className={`w-full py-2 bg-[#f2fbf9] border border-teal-50 rounded-xl text-[11px] font-bold outline-none text-teal-950 focus:border-teal-400 font-mono ${currentLang === 'ar' ? 'pr-8 pl-3 text-right' : 'pl-8 pr-3 text-left'}`}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-neutral-500 block">{st.labelEmail}</label>
            <input
              type="email"
              required
              value={formEmail}
              onChange={(e) => setFormEmail(e.target.value)}
              className={`w-full px-3 py-2 bg-[#f2fbf9] border border-teal-50 rounded-xl text-[11px] font-bold outline-none text-teal-950 focus:border-teal-400 font-mono ${currentLang === 'ar' ? 'text-right' : 'text-left'}`}
            />
          </div>

          <div className="space-y-1 flex-grow flex flex-col">
            <label className="text-[10px] font-black text-neutral-500 block">{st.labelMessage}</label>
            <textarea
              required
              rows={4}
              value={formMessage}
              onChange={(e) => setFormMessage(e.target.value)}
              placeholder={st.messagePlaceholder}
              className={`w-full px-3 py-2 bg-[#f2fbf9] border border-teal-50 rounded-xl text-[11px] font-bold outline-none text-teal-950 focus:border-teal-400 resize-none flex-grow placeholder:text-neutral-400 ${currentLang === 'ar' ? 'text-right' : 'text-left'}`}
            />
          </div>

          {emailStatus && (
            <div className={`p-2.5 rounded-xl text-[10px] font-bold border ${
              emailStatus.success 
                ? "bg-emerald-50 border-emerald-100 text-emerald-800" 
                : "bg-red-50 border-red-100 text-red-800"
            }`}>
              {emailStatus.text}
            </div>
          )}

          <button
            type="submit"
            disabled={emailLoading}
            className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-neutral-200 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-emerald-500/10"
          >
            {emailLoading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <CheckCircle2 size={14} />
            )}
            <span>{emailLoading ? st.sending : st.submitBtn}</span>
          </button>
        </form>
      </div>

    </div>
  );
};
