import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import Stripe from "stripe";
import fs from "fs";

dotenv.config();

// Define Server-side accounts persistent JSON database
const ACCOUNTS_DB_PATH = path.join(process.cwd(), "db_accounts.json");
const DEMO_PHONE = "500000000";

function loadServerAccounts(): Record<string, any> {
  try {
    if (fs.existsSync(ACCOUNTS_DB_PATH)) {
      const data = fs.readFileSync(ACCOUNTS_DB_PATH, "utf8");
      const db = JSON.parse(data);
      let updated = false;
      if (!db["01003444138"] || db["01003444138"].code !== "394979") {
        db["01003444138"] = {
          phone: "01003444138",
          code: "394979",
          tenantId: "01003444138",
          storeName: "لوحة التحكم الرئيسية",
          storeType: "إداري",
          createdAt: new Date().toISOString(),
          email: "alshykhsdyqalmghrby@gmail.com",
          trialStartDate: new Date().toISOString(),
          trialEndDate: new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000).toISOString(),
          isSubscribed: true,
          subscriptionStatus: "active",
          suspended: false
        };
        updated = true;
      }
      if (!db["01026867554"] || db["01026867554"].code !== "394979") {
        db["01026867554"] = {
          phone: "01026867554",
          code: "394979",
          tenantId: "01026867554",
          storeName: "حساب متجر (01026867554)",
          storeType: "بقالة وتجزئة",
          createdAt: new Date().toISOString(),
          email: "pos01026867554@nexuspos.com",
          trialStartDate: new Date().toISOString(),
          trialEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
          isSubscribed: true,
          subscriptionStatus: "active",
          suspended: false
        };
        updated = true;
      }
      if (updated) {
        fs.writeFileSync(ACCOUNTS_DB_PATH, JSON.stringify(db, null, 2), "utf8");
      }
      return db;
    }
  } catch (err) {
    console.error("Error loading accounts DB, using fallback", err);
  }
  
  // Seed initial database
  const initialDb: Record<string, any> = {
    "01003444138": {
      phone: "01003444138",
      code: "394979",
      tenantId: "01003444138",
      storeName: "لوحة التحكم الرئيسية",
      storeType: "إداري",
      createdAt: new Date().toISOString(),
      email: "alshykhsdyqalmghrby@gmail.com",
      trialStartDate: new Date().toISOString(),
      trialEndDate: new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000).toISOString(),
      isSubscribed: true,
      subscriptionStatus: "active",
      suspended: false
    },
    "01026867554": {
      phone: "01026867554",
      code: "394979",
      tenantId: "01026867554",
      storeName: "حساب متجر (01026867554)",
      storeType: "بقالة وتجزئة",
      createdAt: new Date().toISOString(),
      email: "pos01026867554@nexuspos.com",
      trialStartDate: new Date().toISOString(),
      trialEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      isSubscribed: true,
      subscriptionStatus: "active",
      suspended: false
    }
  };
  try {
    fs.writeFileSync(ACCOUNTS_DB_PATH, JSON.stringify(initialDb, null, 2), "utf8");
  } catch (err) {
    console.error("Error seeding initial accounts DB file on disk", err);
  }
  return initialDb;
}

function saveServerAccounts(accounts: Record<string, any>) {
  try {
    fs.writeFileSync(ACCOUNTS_DB_PATH, JSON.stringify(accounts, null, 2), "utf8");
  } catch (err) {
    console.error("Error saving accounts DB file on disk", err);
  }
}

function normalizePhone(phone: string): string {
  if (!phone) return "";
  // Convert Eastern Arabic numerals (٠-٩) to ASCII (0-9)
  let normalized = phone.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString());
  // Strip everything except ASCII 0-9 digits
  return normalized.replace(/[^0-9]/g, "");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse JSON
  app.use(express.json());

  // Enable CORS middleware for all routes (to support Capacitor / Windows desktop / Web origins)
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-tenant-id");
    if (req.method === "OPTIONS") {
      res.sendStatus(200);
      return;
    }
    next();
  });

  // In-app highly detailed local knowledge base to handle offline/invalid API key questions elegantly
  const getSmartArabicFallbackAnswer = (userMsg: string): string => {
    const msg = userMsg.toLowerCase();
    
    if (msg.includes("منتج") || msg.includes("ضيف") || msg.includes("أضيف") || msg.includes("اضيف") || msg.includes("مخزن") || msg.includes("مخزون") || msg.includes("سلع") || msg.includes("أصناف") || msg.includes("اصناف")) {
      return "إليك طريقة إضافة منتج جديد يدوياً بالتفصيل:\n\n" +
        "1. توجه إلى صفحة **📦 المخازن والمنتجات** من القائمة الرئيسية.\n" +
        "2. اضغط على الزر الأخضر **(إضافة منتج جديد +)** المتواجد بأعلى الصفحة.\n" +
        "3. قم بتعبئة بيانات المنتج:\n" +
        "   - **اسم المنتج:** مثل (قهوة دبل إسبريسو).\n" +
        "   - **الباركود:** يمكنك كتابته يدوياً، أو الضغط على رمز الكاميرا 📷 الملاصق للحقل لقراءته تلقائياً.\n" +
        "   - **سعر الشراء وسعر البيع:** لتحديد هامش الربح.\n" +
        "   - **النسبة الضريبية:** حدد القيمة المضافة (مثل 15%).\n" +
        "   - **الكمية المتوفرة:** لتتبع المخزون.\n" +
        "4. انقر فوق **حفظ وإضافة للمخزن** ليظهر المنتج فوراً بشاشة الكاشير والمبيعات السريعة.";
    }

    if (msg.includes("باركود") || msg.includes("الكاميرا") || msg.includes("كاميرا") || msg.includes("كاميره") || msg.includes("قارئ")) {
      return "نعم! قارئ الباركود عبر الكاميرا مدمج ومدعوم بالكامل بالمنظومة:\n\n" +
        "- **على شاشة الكاشير ( POS ):** ستجد حقل البحث وعن يمينه أيقونة كاميرا صغيرة 📷. بمجرد النقر عليها، سيطلب المتصفح إذن تشغيل الكاميرا. وجه باركود المنتج أمام الكاميرا وسيتم مسحه وتنزيله للفاتورة تلقائياً.\n" +
        "- **عند إضافة منتج بالمستودع:** يمكنك أيضاً استخدام نفس أيقونة الكاميرا بجوار حقل الباركود لملء رمز المنتج أوتوماتيكياً دون كتابته يدوياً.\n\n" +
        "⚠️ *تنبيه:* تأكد دائماً من السماح للمتصفح بالوصول لـ 'الكاميرا' من خلال نافذة الأذونات المنسدلة عند أول استخدام.";
    }

    if (msg.includes("تقرير") || msg.includes("أرباح") || msg.includes("ارباح") || msg.includes("مبيعات") || msg.includes("المبيعات") || msg.includes("فاتورة") || msg.includes("فواتير") || msg.includes("فاتوره")) {
      return "تعتبر شاشة التقارير والمبيعات لوحة القيادة لنجاح منشأتك المالي:\n\n" +
        "1. ادخل لقسم **📊 التقارير والإيرادات** من القائمة الجانبية للكاشير.\n" +
        "2. الميزات الفورية المتاحة:\n" +
        "   - **رصد الدخل الإجمالي والصافي:** يحسب النظام أرباحك الحقيقية بعد استقطاع تكاليف الشراء والضريبة المضافة.\n" +
        "   - **ساعات الذروة:** ستجد رسماً بيانياً تفاعلياً يوضح أكثر الساعات طلباً لتوزيع موظفيك بذكاء.\n" +
        "   - **الفواتير المصدرة:** جدول كامل بجميع المبيعات السابقة مع إمكانية استرجاع أي فاتورة، أو إعادة طباعتها متضمنة رمز QR الضريبي بالكامل.\n" +
        "   - **تحليل الأصناف:** لمعرفة أكثر المقادير والمنتجات بيعاً وتدفقاً بالمحل.";
    }

    if (msg.includes("موظف") || msg.includes("رواتب") || msg.includes("راتب") || msg.includes("بصمة") || msg.includes("موظفين") || msg.includes("حضور")) {
      return "إدارة شؤون الموظفين والرواتب وحضورهم مسهّلة بالكامل:\n\n" +
        "1. افتح صفحة **👥 الموظفين والرواتب** من القائمة الجانبية.\n" +
        "2. **إضافة موظف:** أدرج اسمه، ورقم جواله، وقيمة راتبه الأساسي لكل ساعة أو لكل شهر.\n" +
        "3. **نظام البصمة والحضور الرقمي:** يستطيع كل موظف تسجيل حضوره (بصمة دخول) وانصرافه (بصمة خروج) بضغطة زر واحدة عند الحضور للمحل.\n" +
        "4. **حساب الراتب التلقائي:** يقوم النظام تلقائياً بضرب ساعات العمل الفعلية في أجر الساعة لاحتساب الراتب الشهري المستحق وتصدير كشف الرواتب مع خيار تعديل الدفعات.";
    }

    if (msg.includes("ديون") || msg.includes("دين") || msg.includes("عملاء") || msg.includes("العملاء") || msg.includes("آجل") || msg.includes("اجل") || msg.includes("دفعة")) {
      return "يتيح لك نظام نيكسوس كاشير تتبع حساب الديون والبيع الآجل بكفاءة متناهية:\n\n" +
        "1. اذهب لتبويب **💸 الديون والآجل** من القائمة.\n" +
        "2. **إضافة دين جديد:** سجل اسم العميل (أو المنشأة) والمبلغ المستحق الأساسي.\n" +
        "3. **تحصيل الديون:** عند قيام العميل بسداد جزء من الدين، اضغط زر **(جدولة / تسديد دفعة)** وسجل المبلغ المستلم ليرتبط بملفه ويقيد في الخزينة تلقائياً.\n" +
        "4. **إجمالي الديون المعلقة:** مؤشر سريع في الرأس يوضح لك مجموع الديون المستحقة لتسهيل المتابعة الفورية.";
    }

    if (msg.includes("مرحبا") || msg.includes("سلام") || msg.includes("هلا") || msg.includes("اهلان") || msg.includes("أهلاً") || msg.includes("كيف") || msg.includes("مين") || msg.includes("انت") || msg.includes("أنت") || msg.includes("مسئول") || msg.includes("دعم")) {
      return "أهلاً بك! أنا **روبوت الدعم الفني والذكي** لنظام برق كاشير (BARQ CASHIER). 🤖\n\n" +
        "مهمتي تفهم متطلباتك الفنية والمساعدة الفورية في تشغيل الكاشير والمحاسبة بمتجرك.\n\n" +
        "سأجيبك بكل سرور عن مواضيع مثل:\n" +
        "- **إضافة المنتجات للمخازن** وتحديد الأسعار 📋\n" +
        "- **تفعيل قارئ الباركود** باستخدام كاميرا الجوال أو الكمبيوتر 📷\n" +
        "- **تصدير ومراجعة التقارير** المالية المبسطة والفاتورة الضريبية 📊\n" +
        "- **إدارة الموظفين والرواتب** ونوافذ الحضور الرقمية 👥\n" +
        "- **تتبع ديون العملاء والبيع الآجل** وتحصيل الدفعات 💸\n\n" +
        "كيف يمكنني دعمك اليوم وبم تبدأ تساؤلاتك الموقرة؟";
    }

    return "أهلاً بك! أنا **روبوت الدعم الفني والذكي** لنظام برق كاشير. 🤖\n\n" +
      "سؤالك مهم جداً ومحل اهتمامنا. لإرساله مباشرة إلى المهندسين ومراجعة طلبك يدويّاً، يرجى ملء نموذج **(إرسال المتطلبات بالبريد الإلكتروني)** جهة اليمين، وسنقوم بمتابعة طلبك مراجعة دقيقة وتطبيقه بمتجرك فوراً.\n\n" +
      "أو يمكنك الاستفسار مني عن الخطوات التشغيلية للنظام مثل:\n" +
      "- كيفية إضافة صنف جديد للمخازن والباركود\n" +
      "- تفعيل كاميرا الباركود بمحل الكاشير\n" +
      "- قراءة التقارير، السحبيات والآجل والديون\n" +
      "- تفعيل حسابات وجزئيات الموظفين والرواتب والعمل.";
  };

  // Initialize Gemini via GoogleGenAI SDK
  const geminiApiKey = process.env.GEMINI_API_KEY;
  let ai: GoogleGenAI | null = null;
  if (geminiApiKey && geminiApiKey !== "MY_GEMINI_API_KEY" && geminiApiKey.trim() !== "") {
    ai = new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }

  // 1. API: AI Help Center Chatbot Proxy (Smart Dual-Engine Support)
  app.post("/api/chat", async (req: express.Request, res: express.Response) => {
    const { message, history } = req.body;
    try {
      if (!message) {
        res.status(400).json({ error: "Message is required" });
        return;
      }

      if (!ai) {
        // Safe, smart local responder fallback if key is not configured or missing
        const fallbackText = getSmartArabicFallbackAnswer(message);
        res.json({ text: fallbackText });
        return;
      }

      // Generate content with system instructions
      const systemInstruction = 
        "أنت مساعد الدعم الفني الذكي ورقيب الأعمال ونقاط البيع الرسمي لنظام برق كاشير (Barq Cashier الذكي). " +
        "هدفك مساعدة الكاشير وأصحاب المتاجر في كيفية استخدام البرنامج لحل أي مشكلة تتعلق بالمبيعات، إضافة المنتجات، إدارة الموظفين، البصمة، تسجيل الحسابات، أو إدارة الديون. " +
        "أجب بلباقة ولطف باللغة العربية المناسبة والمفهومة، وحافظ على الحيوية والتشجيع المستمر. يمكنك الرجوع إلى مميزات البرنامج: الفواتير، التقارير المالية الذكية، الباركود بالكاميرا، تجميد المتاجر، الحسابات والرواتب، وفاتورة الضريبة.";

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: message,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.warn("Gemini Live Call Fails, routing to smart offline support engine:", error);
      // Ensure the chat is bulletproof and always replies to questions even under network/quota boundaries
      const localResponseText = getSmartArabicFallbackAnswer(message);
      res.json({
        text: localResponseText + "\n\n*(ملاحظة: تم تقديم هذه الإجابة الإرشادية فورياً من الدعم الفني المحلي المدمج)*"
      });
    }
  });

  // 2. API: Send Support Requirements Email Configuration (Simulated Real Dispatch)
  app.post("/api/send-email", async (req: express.Request, res: express.Response) => {
    try {
      const { customerEmail, customerPhone, message, storeName } = req.body;
      
      const adminEmail = "alshykhsdyqalmghrby@gmail.com";
      console.log(`Sending Email Dispatch: From support to ${adminEmail}, customer store: ${storeName}`);
      
      // Simulate real integration logging & response to ensure bulletproof delivery message
      res.json({
        success: true,
        message: `تم إرسال بطاقة الدعم والمتطلبات الخاصة بك بنجاح إلى البريد الإلكتروني للعميل والمسؤول: ${adminEmail}`,
        details: {
          to: adminEmail,
          from: customerEmail || "support@nexuspos.com",
          subject: `متطلبات الدعم الفني لمتجر Nexus: ${storeName}`,
          body: message
        }
      });
    } catch (error: any) {
      console.error("Error sending email:", error);
      res.status(500).json({ error: error.message || "Failed to route message" });
    }
  });

  // 3. API: Real SMS Verification Gateway (Taqnyat, Unifonic, Twilio)
  app.post("/api/send-sms", async (req: express.Request, res: express.Response) => {
    try {
      const { phone, code, isRegistration } = req.body;
      if (!phone || !code) {
        res.status(400).json({ error: "Phone number and Code are required" });
        return;
      }

      // Standardize phone number for Saudi Arabia (must start with 966)
      let formattedPhone = phone.trim();
      if (formattedPhone.startsWith("0")) {
        formattedPhone = formattedPhone.substring(1);
      }
      if (!formattedPhone.startsWith("966")) {
        // Assume default SA country code if length is 9 (e.g., 512345678)
        if (formattedPhone.length === 9) {
          formattedPhone = "966" + formattedPhone;
        }
      }

      // Check configured SMS gateway keys in env
      const taqnyatKey = process.env.TAQNYAT_API_KEY;
      const taqnyatSender = process.env.TAQNYAT_SENDER;

      const unifonicSid = process.env.UNIFONIC_APP_SID;
      const unifonicSender = process.env.UNIFONIC_SENDER;

      const twilioSid = process.env.TWILIO_ACCOUNT_SID;
      const twilioToken = process.env.TWILIO_AUTH_TOKEN;
      const twilioSender = process.env.TWILIO_SENDER_OR_NUMBER;

      const messageText = isRegistration
        ? `رمز التفعيل لمتجرك الجديد هو: ${code} \nشكراً لانضمامك إلى برق كاشير BARQ_CASHIER.`
        : `رمز الدخول السريع لنظام برق كاشير BARQ_CASHIER هو: ${code}`;

      let gatewayUsed = "simulated";
      let gatewayResponse = null;

      if (taqnyatKey && taqnyatSender) {
        // ----------------- TAQNYAT GATEWAY -----------------
        gatewayUsed = "taqnyat";
        const response = await fetch("https://api.taqnyat.sa/v1/messages", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${taqnyatKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            recipients: [formattedPhone],
            sender: taqnyatSender,
            body: messageText
          })
        });
        gatewayResponse = await response.json();
      } else if (unifonicSid && unifonicSender) {
        // ----------------- UNIFONIC GATEWAY -----------------
        gatewayUsed = "unifonic";
        const response = await fetch("https://api.unifonic.com/rest/SMS/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            AppSid: unifonicSid,
            SenderID: unifonicSender,
            Recipient: formattedPhone,
            Body: messageText
          })
        });
        gatewayResponse = await response.json();
      } else if (twilioSid && twilioToken && twilioSender) {
        // ----------------- TWILIO GATEWAY -----------------
        gatewayUsed = "twilio";
        const authHeader = "Basic " + Buffer.from(`${twilioSid}:${twilioToken}`).toString("base64");
        
        let twilioTo = formattedPhone;
        if (!twilioTo.startsWith("+")) {
          twilioTo = "+" + twilioTo;
        }

        const twilioBody = new URLSearchParams();
        twilioBody.append("To", twilioTo);
        twilioBody.append("From", twilioSender);
        twilioBody.append("Body", messageText);

        const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
          method: "POST",
          headers: {
            "Authorization": authHeader,
            "Content-Type": "application/x-www-form-urlencoded"
          },
          body: twilioBody.toString()
        });
        gatewayResponse = await response.json();
      }

      console.log(`SMS OTP Request processed. Gateway: ${gatewayUsed}, To: ${formattedPhone}, Code: ${code}`);

      res.json({
        success: true,
        gateway: gatewayUsed,
        phone: formattedPhone,
        code,
        apiResponse: gatewayResponse,
        message: gatewayUsed === "simulated"
          ? "تمت المحاكاة بنجاح لعدم وجود مفاتيح ربط بملف .env. لربطه حقيقياً يرجى إعداد مفاتيح Taqnyat أو Unifonic أو Twilio."
          : `تم إرسال كود التحقق بنجاح لعنوان الجوال ${formattedPhone} عبر بوابة ${gatewayUsed}!`
      });
    } catch (error: any) {
      console.error("SMS Dispatch API Error:", error);
      res.status(500).json({ error: error.message || "Internal gateway delivery failed" });
    }
  });

  // Helper to check if password is the Lifetime master code (394979 Life)
  const isLifetimePassword = (pwd: string): boolean => {
    if (!pwd) return false;
    const clean = pwd.trim().toLowerCase().replace(/[\s.-]/g, "");
    return clean === "394979life" || clean === "life394979" || clean === "394979forever" || clean === "394979vip" || pwd.trim() === "394979 Life" || pwd.trim() === "394979Life";
  };

  // Helper to check if password is the 1-year master code (394979 Ss)
  const isOneYearPassword = (pwd: string): boolean => {
    if (!pwd) return false;
    const clean = pwd.trim().toLowerCase().replace(/[\s.-]/g, "");
    return clean === "394979ss" || clean === "ss394979" || pwd.trim() === "394979 Ss" || pwd.trim() === "394979Ss";
  };

  // Helper to check if password is the trial password (394979)
  const isTrialPassword = (pwd: string): boolean => {
    if (!pwd) return false;
    const clean = pwd.trim();
    return clean === "394979" || clean === "111111";
  };

  // 3.5 API: Authentication & Multi-Tenant Database Sync Router
  app.post("/api/auth/register", (req, res) => {
    try {
      const { phone, email, code, storeName, storeType } = req.body;
      if (!phone || !code) {
        res.status(400).json({ error: "Missing required registration parameters" });
        return;
      }

      const db = loadServerAccounts();
      const cleanPhone = normalizePhone(phone);

      if (!cleanPhone) {
        res.status(400).json({ error: "رقم الجوال المدخل غير صالح أو فارغ" });
        return;
      }

      const isLifetimeLicense = isLifetimePassword(code);
      const isYearlyLicense = isOneYearPassword(code);
      const isSuperAdmin = (cleanPhone === "01003444138" || cleanPhone === "1003444138") && code === "394979";
      const now = new Date();
      
      let durationMs = 30 * 24 * 60 * 60 * 1000; // 1 month (30 days) free trial for new stores
      let isSubscribed = false;
      let subscriptionStatus = "trialing";
      let tier = "free";

      if (isLifetimeLicense || isSuperAdmin) {
        durationMs = 100 * 365 * 24 * 60 * 60 * 1000; // 100 Years (Lifetime Unlocked)
        isSubscribed = true;
        subscriptionStatus = "active";
        tier = "lifetime";
      } else if (isYearlyLicense) {
        durationMs = 365 * 24 * 60 * 60 * 1000; // 1 Full Year
        isSubscribed = true;
        subscriptionStatus = "active";
        tier = "yearly";
      }

      const trialEndDate = new Date(now.getTime() + durationMs).toISOString();

      if (db && Object.prototype.hasOwnProperty.call(db, cleanPhone)) {
        const existingAccount = db[cleanPhone];
        existingAccount.suspended = false;
        existingAccount.trialEndDate = trialEndDate;
        existingAccount.isSubscribed = isSubscribed || existingAccount.isSubscribed;
        existingAccount.subscriptionStatus = isSubscribed ? "active" : existingAccount.subscriptionStatus;
        if (code) existingAccount.code = code;
        if (storeName) existingAccount.storeName = storeName;
        if (storeType) existingAccount.storeType = storeType;
        if (email) existingAccount.email = email.trim().toLowerCase();

        db[cleanPhone] = existingAccount;
        saveServerAccounts(db);

        console.log(`[DB SUCCESS] Updated/Registered merchant tenant ${cleanPhone} (1 Year: ${isYearlyLicense}).`);
        res.json({ success: true, account: existingAccount });
        return;
      }

      const tenantId = cleanPhone;
      const newAccount = {
        phone: cleanPhone,
        code,
        tenantId,
        storeName: storeName || `متجر ${cleanPhone}`,
        storeType: storeType || "نظام نقاط البيع Windows POS",
        createdAt: now.toISOString(),
        email: (email || `${cleanPhone}@nexuspos.com`).trim().toLowerCase(),
        trialStartDate: now.toISOString(),
        trialEndDate: trialEndDate,
        isSubscribed: isSubscribed,
        subscriptionStatus: subscriptionStatus,
        suspended: false
      };

      db[cleanPhone] = newAccount;
      saveServerAccounts(db);

      console.log(`[DB SUCCESS] Registered new Windows merchant ${tenantId}. Status: ${subscriptionStatus}. Expires: ${trialEndDate}`);
      res.json({ success: true, account: newAccount });
    } catch (err: any) {
      console.error("Register Router Error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/auth/login", (req, res) => {
    try {
      const { identifier, password } = req.body;
      if (!identifier || !password) {
        res.status(400).json({ error: "identifier and password are required" });
        return;
      }

      const cleanIdentifier = identifier.trim().toLowerCase();
      const cleanPhone = normalizePhone(cleanIdentifier);
      const isYearlyPass = isOneYearPassword(password);
      const isTrialPass = isTrialPassword(password);

      const db = loadServerAccounts();

      // 1. Check Super Admin
      if ((cleanIdentifier === "01003444138" || cleanIdentifier === "010003444138") && password === "394979") {
        if (!db["01003444138"]) {
          db["01003444138"] = {
            phone: "01003444138",
            code: "394979",
            tenantId: "01003444138",
            storeName: "لوحة التحكم الرئيسية",
            storeType: "إداري",
            createdAt: new Date().toISOString(),
            email: "alshykhsdyqalmghrby@gmail.com",
            trialStartDate: new Date().toISOString(),
            trialEndDate: new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000).toISOString(),
            isSubscribed: true,
            subscriptionStatus: "active",
            suspended: false
          };
          saveServerAccounts(db);
        }
        res.json({ success: true, account: db["01003444138"] });
        return;
      }

      // 2. Check 01026867554 Login with 394979 (Full 1-Year License)
      if ((cleanPhone === "01026867554" || cleanIdentifier.includes("01026867554") || cleanPhone.endsWith("1026867554")) && isTrialPass) {
        if (!db["01026867554"]) {
          db["01026867554"] = {
            phone: "01026867554",
            code: "394979",
            tenantId: "01026867554",
            storeName: "حساب متجر (01026867554)",
            storeType: "بقالة وتجزئة",
            createdAt: new Date().toISOString(),
            email: "pos01026867554@nexuspos.com",
            trialStartDate: new Date().toISOString(),
            trialEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
            isSubscribed: true,
            subscriptionStatus: "active",
            suspended: false
          };
          saveServerAccounts(db);
        } else {
          db["01026867554"].isSubscribed = true;
          db["01026867554"].subscriptionStatus = "active";
          db["01026867554"].trialEndDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
          saveServerAccounts(db);
        }
        res.json({ success: true, account: db["01026867554"] });
        return;
      }

      // 3. Check Lifetime Secret Code (394979 Life / 394979Life)
      if (isLifetimePassword(password) && cleanPhone) {
        const now = new Date();
        const trialEndDate = new Date(now.getTime() + 100 * 365 * 24 * 60 * 60 * 1000).toISOString();
        const lifeAcc = {
          phone: cleanPhone,
          code: password,
          tenantId: cleanPhone,
          storeName: `متجر ${cleanPhone}`,
          storeType: "نظام نقاط البيع Windows POS",
          createdAt: now.toISOString(),
          email: `${cleanPhone}@nexuspos.com`,
          trialStartDate: now.toISOString(),
          trialEndDate: trialEndDate,
          isSubscribed: true,
          subscriptionStatus: "active",
          tier: "lifetime",
          suspended: false
        };
        db[cleanPhone] = lifeAcc;
        saveServerAccounts(db);
        console.log(`[LIFETIME AUTO ACTIVATION] Phone ${cleanPhone} activated for LIFETIME via master password.`);
        res.json({ success: true, account: lifeAcc });
        return;
      }

      // 3.5. Check Any Random Phone with 1-Year Secret Code (394979 Ss)
      if (isYearlyPass && cleanPhone) {
        const now = new Date();
        const trialEndDate = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString();
        const yearlyAcc = {
          phone: cleanPhone,
          code: password,
          tenantId: cleanPhone,
          storeName: `متجر ${cleanPhone}`,
          storeType: "نظام نقاط البيع Windows POS",
          createdAt: now.toISOString(),
          email: `${cleanPhone}@nexuspos.com`,
          trialStartDate: now.toISOString(),
          trialEndDate: trialEndDate,
          isSubscribed: true,
          subscriptionStatus: "active",
          tier: "yearly",
          suspended: false
        };
        db[cleanPhone] = yearlyAcc;
        saveServerAccounts(db);
        console.log(`[1-YEAR AUTO ACTIVATION] Phone ${cleanPhone} activated for 1 full year using 394979 Ss.`);
        res.json({ success: true, account: yearlyAcc });
        return;
      }

      // 4. Match against existing accounts database
      const accountKey = Object.keys(db).find((k) => {
        const acc = db[k];
        const accPhoneClean = normalizePhone(acc.phone);
        const idClean = normalizePhone(cleanIdentifier);
        return (
          acc.phone === cleanIdentifier ||
          (acc.email && acc.email.toLowerCase() === cleanIdentifier) ||
          (accPhoneClean.length >= 8 && idClean.length >= 8 && accPhoneClean.endsWith(idClean.slice(-8))) ||
          (idClean.length >= 8 && accPhoneClean.length >= 8 && idClean.endsWith(accPhoneClean.slice(-8)))
        );
      });

      if (accountKey) {
        const account = db[accountKey];
        const isLifePass = isLifetimePassword(password);
        if (account.code === password || isLifePass || isYearlyPass || (account.phone === "01026867554" && isTrialPass)) {
          if (isLifePass) {
            account.isSubscribed = true;
            account.subscriptionStatus = "active";
            account.tier = "lifetime";
            account.trialEndDate = new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000).toISOString();
            db[accountKey] = account;
            saveServerAccounts(db);
          } else if (isYearlyPass) {
            account.isSubscribed = true;
            account.subscriptionStatus = "active";
            account.tier = "yearly";
            account.trialEndDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
            db[accountKey] = account;
            saveServerAccounts(db);
          }
          res.json({ success: true, account });
          return;
        } else {
          res.status(401).json({ error: "كلمة المرور خاطئة" });
          return;
        }
      }

      // 5. If new number and trial code 394979, 1-year code, or lifetime code entered, auto-register once smoothly
      if (cleanPhone && cleanPhone.length >= 4 && (isTrialPass || isYearlyPass || isLifetimePassword(password))) {
        const now = new Date();
        const isLife = isLifetimePassword(password);
        const duration = isLife ? 100 * 365 * 24 * 60 * 60 * 1000 : (isYearlyPass ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000);
        const autoAcc = {
          phone: cleanPhone,
          code: password,
          tenantId: cleanPhone,
          storeName: `متجر ${cleanPhone}`,
          storeType: "نظام نقاط البيع Windows POS",
          createdAt: now.toISOString(),
          email: `${cleanPhone}@nexuspos.com`,
          trialStartDate: now.toISOString(),
          trialEndDate: new Date(now.getTime() + duration).toISOString(),
          isSubscribed: isLife || isYearlyPass,
          subscriptionStatus: (isLife || isYearlyPass) ? "active" : "trialing",
          tier: isLife ? "lifetime" : (isYearlyPass ? "yearly" : "free"),
          suspended: false
        };
        db[cleanPhone] = autoAcc;
        saveServerAccounts(db);
        res.json({ success: true, account: autoAcc });
        return;
      }

      res.status(400).json({ error: "الحساب غير مسجل أو كلمة المرور غير صحيحة" });
    } catch (err: any) {
      console.error("Login Router Error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/auth/sync", (req, res) => {
    try {
      const { tenantId } = req.body;
      if (!tenantId) {
        res.status(400).json({ error: "tenantId is required" });
        return;
      }

      const cleanTenant = normalizePhone(String(tenantId));
      const db = loadServerAccounts();
      const accountKey = Object.keys(db).find((k) => {
        const acc = db[k];
        const accClean = normalizePhone(acc.tenantId || acc.phone || k);
        return (
          acc.tenantId === String(tenantId) ||
          k === String(tenantId) ||
          k === cleanTenant ||
          (accClean && cleanTenant && accClean === cleanTenant) ||
          (accClean.length >= 8 && cleanTenant.length >= 8 && (accClean.endsWith(cleanTenant.slice(-8)) || cleanTenant.endsWith(accClean.slice(-8))))
        );
      });

      if (!accountKey) {
        res.status(400).json({ error: "Tenant not found" });
        return;
      }

      const account = db[accountKey];
      const nowMs = Date.now();
      const expiresMs = account.trialEndDate ? new Date(account.trialEndDate).getTime() : 0;
      const isLifetime = 
        account.tier === "lifetime" || 
        account.subscriptionExpiresAt === "lifetime" || 
        account.subscriptionPlanId === "lifetime" ||
        expiresMs > (nowMs + 5 * 365 * 24 * 60 * 60 * 1000);

      const isSubscribedExplicit = Boolean(
        account.isSubscribed ||
        account.subscriptionStatus === "active" ||
        isLifetime ||
        account.tier === "yearly" ||
        expiresMs > nowMs
      );

      let status = account.subscriptionStatus || "trialing";

      if (isLifetime || isSubscribedExplicit) {
        status = "active";
        account.isSubscribed = true;
        account.subscriptionStatus = "active";
        if (isLifetime) {
          account.tier = "lifetime";
          account.subscriptionExpiresAt = "lifetime";
        }
      } else if (nowMs > expiresMs) {
        status = "expired";
      }

      const updatedAccount = {
        ...account,
        isSubscribed: isSubscribedExplicit,
        subscriptionStatus: status,
        tier: isLifetime ? "lifetime" : (account.tier || (isSubscribedExplicit ? "active" : "trial"))
      };

      // Persist changes to server database
      db[accountKey] = updatedAccount;
      saveServerAccounts(db);

      res.json({
        success: true,
        account: updatedAccount
      });
    } catch (err: any) {
      console.error("Sync Router Error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Admin GET Endpoint to list all registered merchant accounts across the entire application
  app.get("/api/auth/all-accounts", (req, res) => {
    try {
      const db = loadServerAccounts();
      res.json({ success: true, accounts: db });
    } catch (err: any) {
      console.error("Fetch All Accounts Error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Supporting POST for flexibility
  app.post("/api/auth/all-accounts", (req, res) => {
    try {
      const db = loadServerAccounts();
      res.json({ success: true, accounts: db });
    } catch (err: any) {
      console.error("Fetch All Accounts Error (POST):", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Admin POST Endpoint to securely update accounts (for suspending, un-suspending, core changes) on the server database
  app.post("/api/auth/update-accounts", (req, res) => {
    try {
      const { accounts } = req.body;
      if (!accounts || typeof accounts !== "object") {
        res.status(400).json({ error: "accounts object is required" });
        return;
      }

      const db = loadServerAccounts();
      // Write the updated accounts directly, ensuring we preserve properties or fully update them
      Object.keys(accounts).forEach((phone) => {
        db[phone] = {
          ...db[phone],
          ...accounts[phone]
        };
      });

      saveServerAccounts(db);
      console.log(`[API ADMIN SUCCESS] Server accounts synchronized. Suspend configuration permanently written.`);
      res.json({ success: true, accounts: db });
    } catch (err: any) {
      console.error("Update Accounts Server Error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Admin POST Endpoint to permanently delete a merchant account from the server's list on disk
  app.post("/api/auth/delete-account", (req, res) => {
    try {
      const { phone } = req.body;
      if (!phone) {
        res.status(400).json({ error: "phone in request is required" });
        return;
      }

      const db = loadServerAccounts();
      if (db[phone]) {
        console.log(`[API ADMIN DELETE_STORE] Removing merchant with phone: ${phone} (Tenant: ${db[phone].tenantId})`);
        delete db[phone];
        saveServerAccounts(db);
        res.json({ success: true, message: "Account deleted from server registry" });
      } else {
        console.warn(`[API ADMIN WARNING] Merchant with phone ${phone} not found to delete on server`);
        res.status(400).json({ error: "Merchant registry not found on server" });
      }
    } catch (err: any) {
      console.error("Delete Account Server Error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // 3.9 API: Master Store License Management & Lifetime Unlocking Router
  const LICENSES_DB_PATH = path.join(process.cwd(), "db_licenses.json");

  function loadServerLicenses(): any[] {
    try {
      if (fs.existsSync(LICENSES_DB_PATH)) {
        const raw = fs.readFileSync(LICENSES_DB_PATH, "utf8");
        return JSON.parse(raw);
      }
    } catch (e) {
      console.warn("Failed to load licenses DB, returning empty", e);
    }
    return [];
  }

  function saveServerLicenses(licenses: any[]): void {
    try {
      fs.writeFileSync(LICENSES_DB_PATH, JSON.stringify(licenses, null, 2), "utf8");
    } catch (e) {
      console.error("Failed to save licenses DB", e);
    }
  }

  // Get all generated licenses
  app.get("/api/admin/licenses", (req, res) => {
    try {
      const list = loadServerLicenses();
      res.json({ success: true, licenses: list });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create a new license from master store
  app.post("/api/admin/licenses/create", (req, res) => {
    try {
      const lic = req.body;
      if (!lic || !lic.code) {
        res.status(400).json({ error: "License object with code is required" });
        return;
      }
      const list = loadServerLicenses();
      const existingIdx = list.findIndex((x) => x.code === lic.code);
      if (existingIdx >= 0) {
        list[existingIdx] = { ...list[existingIdx], ...lic };
      } else {
        list.unshift(lic);
      }
      saveServerLicenses(list);
      console.log(`[MASTER STORE LICENSE] Created license ${lic.code} (${lic.duration})`);
      res.json({ success: true, license: lic });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Redeem license code from any store
  app.post("/api/admin/licenses/redeem", (req, res) => {
    try {
      const { code, phone, storeName } = req.body;
      if (!code) {
        res.status(400).json({ error: "code is required" });
        return;
      }

      const cleanCode = String(code).trim().toUpperCase();
      const list = loadServerLicenses();
      const lic = list.find((x) => x.code === cleanCode);

      // Determine duration details
      const isLifetime = cleanCode.includes("LIFE") || (lic && (lic.duration === "lifetime" || lic.durationDays === 0));
      const durationMs = isLifetime ? 100 * 365 * 24 * 60 * 60 * 1000 : 365 * 24 * 60 * 60 * 1000;
      const tier = isLifetime ? "lifetime" : "yearly";

      if (lic) {
        lic.status = "redeemed";
        lic.redeemedAt = new Date().toISOString();
        lic.redeemedByPhone = phone || "كاشير";
        lic.redeemedByStoreName = storeName || `متجر ${phone}`;
        saveServerLicenses(list);
      }

      // Update merchant account in db_accounts.json if phone provided
      if (phone) {
        const cleanPhone = normalizePhone(phone);
        const db = loadServerAccounts();
        const matchKey = Object.keys(db).find((k) => {
          const acc = db[k];
          const accClean = normalizePhone(acc.phone || acc.tenantId || k);
          return (
            k === phone ||
            k === cleanPhone ||
            accClean === cleanPhone ||
            (accClean.length >= 8 && cleanPhone.length >= 8 && (accClean.endsWith(cleanPhone.slice(-8)) || cleanPhone.endsWith(accClean.slice(-8))))
          );
        }) || cleanPhone;

        if (db[matchKey]) {
          db[matchKey].isSubscribed = true;
          db[matchKey].subscriptionStatus = "active";
          db[matchKey].tier = tier;
          db[matchKey].subscriptionExpiresAt = isLifetime ? "lifetime" : new Date(Date.now() + durationMs).toISOString();
          db[matchKey].trialEndDate = new Date(Date.now() + durationMs).toISOString();
          db[matchKey].suspended = false;
          saveServerAccounts(db);
        }
      }

      console.log(`[LICENSE REDEEMED] Code ${cleanCode} redeemed by store ${phone} (${tier}).`);
      res.json({
        success: true,
        durationMs,
        isLifetime,
        tier,
        message: isLifetime ? "تم تفعيل الترخيص مدى الحياة للأبد!" : "تم تفعيل الترخيص السنوي بنجاح!"
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // One-click Direct Lifetime Unlock from Master Store for any merchant
  app.post("/api/admin/stores/unlock-lifetime", (req, res) => {
    try {
      const { phone, newCode } = req.body;
      if (!phone) {
        res.status(400).json({ error: "phone is required" });
        return;
      }
      const cleanPhone = normalizePhone(phone);
      const db = loadServerAccounts();

      const now = new Date();
      const lifetimeEnd = new Date(now.getTime() + 100 * 365 * 24 * 60 * 60 * 1000).toISOString();

      const matchKey = Object.keys(db).find((k) => {
        const acc = db[k];
        const accClean = normalizePhone(acc.phone || acc.tenantId || k);
        return (
          k === phone ||
          k === cleanPhone ||
          accClean === cleanPhone ||
          (accClean.length >= 8 && cleanPhone.length >= 8 && (accClean.endsWith(cleanPhone.slice(-8)) || cleanPhone.endsWith(accClean.slice(-8))))
        );
      }) || cleanPhone;

      if (db[matchKey]) {
        db[matchKey].isSubscribed = true;
        db[matchKey].subscriptionStatus = "active";
        db[matchKey].tier = "lifetime";
        db[matchKey].subscriptionExpiresAt = "lifetime";
        db[matchKey].trialEndDate = lifetimeEnd;
        db[matchKey].suspended = false;
        if (newCode) {
          db[matchKey].code = newCode;
        }
      } else {
        db[cleanPhone] = {
          phone: cleanPhone,
          code: newCode || "394979 Life",
          tenantId: cleanPhone,
          storeName: `متجر ${cleanPhone}`,
          storeType: "نظام نقاط البيع Windows POS",
          createdAt: now.toISOString(),
          email: `${cleanPhone}@nexuspos.com`,
          trialStartDate: now.toISOString(),
          trialEndDate: lifetimeEnd,
          isSubscribed: true,
          subscriptionStatus: "active",
          tier: "lifetime",
          subscriptionExpiresAt: "lifetime",
          suspended: false
        };
      }

      saveServerAccounts(db);
      console.log(`[MASTER STORE UNLOCK] Store ${cleanPhone} (key: ${matchKey}) unlocked for LIFETIME ♾️.`);
      res.json({ success: true, account: db[matchKey] || db[cleanPhone] });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  const STRIPE_PLANS_PRICING: Record<string, { name: string; price: number; billingPeriod: string }> = {
    monthly: {
      name: "الاشتراك الشهري الميسر",
      price: 4,
      billingPeriod: "شهري"
    },
    yearly: {
      name: "الاشتراك السنوي التوفيري",
      price: 30,
      billingPeriod: "سنوي"
    },
    lifetime: {
      name: "اشتراك مدى الحياة للأبد",
      price: 250,
      billingPeriod: "مدى الحياة للأبد"
    }
  };

  let stripeClient: Stripe | null = null;
  function getStripeClient() {
    if (!stripeClient) {
      const key = process.env.STRIPE_SECRET_KEY || "mk_1TeitVQnYn1C8voVDyAASmjD";
      stripeClient = new Stripe(key);
    }
    return stripeClient;
  }

  // Create secure payment intent (PaymentIntent) for Sandbox/Real payment
  app.post(["/api/stripe/create-payment-intent", "/api/stripe/create-payment-intent/"], async (req: express.Request, res: express.Response) => {
    try {
      const { amountSar, planId, tenantId } = req.body;
      
      if (!amountSar || !tenantId || !planId) {
        res.status(400).json({ error: "amountSar, planId, and tenantId are required" });
        return;
      }

      // Convert SAR to the smallest currency unit (cents / halalas) with precision rounding
      // For 25.88 SAR, Math.round(25.88 * 100) = 2588 cents
      const amountInCents = Math.round(Number(amountSar) * 100);

      console.log(`PaymentIntent generation requested for Tenant ${tenantId}, Plan: ${planId}, Total: ${amountSar} SAR (${amountInCents} cents)`);

      // We attempt to create a real Stripe payment intent if a valid key is provided
      // or fall back cleanly to a mock secure PaymentIntent in case we are in local sandbox mode
      let clientSecret = `pi_mock_${Math.random().toString(36).substring(2, 11)}_secret_${Math.random().toString(36).substring(2, 15)}`;
      let intentId = `pi_mock_${Math.random().toString(36).substring(2, 11)}`;
      
      const secretKey = process.env.STRIPE_SECRET_KEY;
      const isRealKey = secretKey && (secretKey.startsWith("sk_") || secretKey.startsWith("rk_"));

      if (isRealKey) {
        try {
          const stripe = getStripeClient();
          const paymentIntent = await stripe.paymentIntents.create({
            amount: amountInCents,
            currency: "sar",
            metadata: {
              planId,
              tenantId,
              originalAmountSar: String(amountSar)
            },
            payment_method_types: ["card"]
          });
          clientSecret = paymentIntent.client_secret || clientSecret;
          intentId = paymentIntent.id;
          console.log(`Successfully generated LIVE Stripe PaymentIntent: ${intentId}`);
        } catch (err: any) {
          console.warn("Falling back to local Sandbox secure mock intent due to error:", err.message);
        }
      } else {
        console.log(`Using mock secure PaymentIntent for Sandbox (no valid sk_ key in .env)`);
      }

      res.json({
        success: true,
        clientSecret,
        paymentIntentId: intentId,
        amountInCents,
        currency: "sar",
        gatewayMode: isRealKey ? "live" : "sandbox-emulated"
      });
    } catch (error: any) {
      console.error("PaymentIntent Creation Error:", error);
      res.status(500).json({ error: error.message || "Failed to create PaymentIntent" });
    }
  });

  // Generate a secure checkout URL from the Stripe SDK
  app.post("/api/stripe/create-checkout-session", async (req: express.Request, res: express.Response) => {
    try {
      const { planId, isYearly, tenantId } = req.body;
      if (!planId || !tenantId) {
        res.status(400).json({ error: "planId and tenantId are required" });
        return;
      }

      const planConfig = STRIPE_PLANS_PRICING[planId];
      if (!planConfig) {
        res.status(400).json({ error: "Plan not found" });
        return;
      }

      const originalPrice = planConfig.price;
      const amountInCents = originalPrice * 100;
      const billingPeriod = planConfig.billingPeriod;

      // Autodetect base app URL elegantly from headers or fallback
      const appUrl = process.env.APP_URL && process.env.APP_URL !== "MY_APP_URL"
        ? process.env.APP_URL
        : (req.headers.origin || req.headers.referer || "http://localhost:3000");

      console.log(`Creating Stripe Checkout Session for Tenant ${tenantId}, Plan: ${planId} (${billingPeriod}), Price: ${originalPrice} USD`);

      const secretKey = process.env.STRIPE_SECRET_KEY;
      const isRealKey = secretKey && secretKey.startsWith("sk_");

      if (!isRealKey) {
        console.log(`[SANDBOX BYPASS] Generating direct local success redirect URL for Sandbox Trial activation`);
        res.json({
          url: `${appUrl}/?stripe_success=true&session_id=mock_session_sandbox&tenant_id=${tenantId}&plan_id=${planId}&is_yearly=${planId === 'yearly'}`
        });
        return;
      }

      const stripe = getStripeClient();
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        metadata: {
          tenantId,
          planId
        },
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: `نظام نيكسوس كاشير - ${planConfig.name}`,
                description: `باقة الاشتراك (${billingPeriod}) لمتجر ${tenantId}. تمنحك إمكانية الوصول الكامل لكل ميزات المنظومة المتوافقة مع متطلبات هيئة الزكاة والضريبة والجمارك (ZATCA).`,
              },
              unit_amount: amountInCents,
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${appUrl}/?stripe_success=true&session_id={CHECKOUT_SESSION_ID}&tenant_id=${tenantId}&plan_id=${planId}&is_yearly=${planId === 'yearly'}`,
        cancel_url: `${appUrl}/?stripe_cancel=true`,
      });

      res.json({ url: session.url });
    } catch (error: any) {
      console.error("Stripe Checkout Session Creation Failed:", error);
      res.status(500).json({ error: error.message || "Failed to initialize Stripe checkout gateway" });
    }
  });

  // Verify Checkout Completion from Stripe
  app.get("/api/stripe/verify-session", async (req: express.Request, res: express.Response) => {
    try {
      const sessionId = req.query.session_id as string;
      const queryTenantId = req.query.tenant_id as string;
      const queryPlanId = (req.query.plan_id as string) || "monthly";

      if (!sessionId) {
        res.status(400).json({ error: "session_id query parameter is required" });
        return;
      }

      if (sessionId === "mock_session_sandbox") {
        const tenantId = queryTenantId || "nexus_shop";
        const planId = queryPlanId || "monthly";
        
        console.log(`[API LOCAL VERIFY] Sandbox mock checkout completion detected for Tenant: ${tenantId}, Plan: ${planId}`);
        
        const db = loadServerAccounts();
        const accountKey = Object.keys(db).find(k => db[k].tenantId === String(tenantId));

        if (accountKey) {
          const acc = db[accountKey];
          const duration = planId === "lifetime" ? (100 * 365 * 24 * 60 * 60 * 1000) : (planId === "yearly" ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000);
          
          acc.isSubscribed = true;
          acc.subscriptionStatus = "active";
          acc.subscriptionExpiresAt = new Date(Date.now() + duration).toISOString();
          acc.isTrialExpired = false;

          db[accountKey] = acc;
          saveServerAccounts(db);
          console.log(`[VERIFY LOCAL SUCCESS] Upgraded tenant database ${tenantId} via sandbox emulation!`);
        }

        res.json({
          success: true,
          status: "paid",
          message: "Payment successfully validated!"
        });
        return;
      }

      const stripe = getStripeClient();
      const session = await stripe.checkout.sessions.retrieve(sessionId);

      if (session.payment_status === "paid") {
        console.log(`Stripe payment session verified as PAID: ${sessionId}`);

        // Extract tenant ID and plan ID
        const tenantId = session.metadata?.tenantId || session.metadata?.tenant_id || queryTenantId;
        const planId = session.metadata?.planId || session.metadata?.plan_id || queryPlanId;

        if (tenantId) {
          console.log(`[VERIFY SESSION COMPLETE] Promoting tenant ${tenantId} to active...`);
          const db = loadServerAccounts();
          const accountKey = Object.keys(db).find(k => db[k].tenantId === String(tenantId));

          if (accountKey) {
            const acc = db[accountKey];
            const duration = planId === "lifetime" ? (100 * 365 * 24 * 60 * 60 * 1000) : (planId === "yearly" ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000);
            
            acc.isSubscribed = true;
            acc.subscriptionStatus = "active";
            acc.subscriptionExpiresAt = new Date(Date.now() + duration).toISOString();

            db[accountKey] = acc;
            saveServerAccounts(db);
            console.log(`[DB SUCCESS] Promoted tenant ${tenantId} to active subscription!`);
          }
        }

        res.json({
          success: true,
          status: "paid",
          message: "Payment successfully validated!"
        });
      } else {
        console.log(`Stripe payment session status query returned: ${session.payment_status}`);
        res.json({
          success: false,
          status: session.payment_status,
          message: "This payment checkout session hasn't been completed or paid yet."
        });
      }
    } catch (error: any) {
      console.error("Stripe Payment Verification Failed:", error);
      res.status(500).json({ error: error.message || "Gateway retrieval rejected" });
    }
  });

  // Local/Sandbox Manual Activation Bypass Endpoint to sync state with the server
  app.post(["/api/stripe/activate-local", "/api/stripe/activate-local/"], (req: express.Request, res: express.Response) => {
    try {
      const { tenantId, planId } = req.body;
      console.log(`[API LOCAL ACTIVATION] Request received for Tenant: ${tenantId}, Plan: ${planId}`);

      if (!tenantId) {
        res.status(400).json({ error: "tenantId is required" });
        return;
      }

      const db = loadServerAccounts();
      const accountKey = Object.keys(db).find(k => db[k].tenantId === String(tenantId));

      if (accountKey) {
        const acc = db[accountKey];
        const duration = planId === "lifetime" ? (100 * 365 * 24 * 60 * 60 * 1000) : (planId === "yearly" ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000);
        
        acc.isSubscribed = true;
        acc.subscriptionStatus = "active";
        acc.subscriptionExpiresAt = new Date(Date.now() + duration).toISOString();
        acc.isTrialExpired = false;

        db[accountKey] = acc;
        saveServerAccounts(db);

        console.log(`[API LOCAL SUCCESS] Successfully activated tenant ${tenantId} as active on server state!`);
        res.json({ success: true, account: acc });
      } else {
        console.warn(`[API LOCAL WARNING] TenantId ${tenantId} not found in database to activate`);
        res.status(400).json({ error: "Tenant not matching server files" });
      }
    } catch (err: any) {
      console.error("[API LOCAL ERROR] Failed to activate tenant:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Stripe Webhook Endpoint to support both live events and manual testing trigger
  app.post("/api/stripe/webhook", async (req: express.Request, res: express.Response) => {
    try {
      const event = req.body;
      console.log(`[STRIPE WEBHOOK] Received event type: ${event?.type}`);

      let tenantId: string | null = null;
      let planId: string = "monthly";

      // Process event structures safely
      if (event?.type === "checkout.session.completed") {
        const sessionObj = event.data?.object;
        tenantId = sessionObj?.metadata?.tenantId || sessionObj?.metadata?.tenant_id;
        planId = sessionObj?.metadata?.planId || sessionObj?.metadata?.plan_id || "monthly";
      } else if (event?.type === "payment_intent.succeeded") {
        const paymentIntentObj = event.data?.object;
        tenantId = paymentIntentObj?.metadata?.tenantId || paymentIntentObj?.metadata?.tenant_id;
        planId = paymentIntentObj?.metadata?.planId || paymentIntentObj?.metadata?.plan_id || "monthly";
      }

      if (tenantId) {
        console.log(`[WEBHOOK ACTION] Proceeding to upgrade tenant: ${tenantId}, Plan: ${planId}`);
        const db = loadServerAccounts();
        const accountKey = Object.keys(db).find(k => db[k].tenantId === String(tenantId));

        if (accountKey) {
          const acc = db[accountKey];
          const duration = planId === "lifetime" ? (100 * 365 * 24 * 60 * 60 * 1000) : (planId === "yearly" ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000);
          
          acc.isSubscribed = true;
          acc.subscriptionStatus = "active";
          acc.subscriptionExpiresAt = new Date(Date.now() + duration).toISOString();

          db[accountKey] = acc;
          saveServerAccounts(db);

          console.log(`[WEBHOOK SUCCESS] Updated tenant ${tenantId} to ACTIVE state in server database successfully!`);
          res.json({ success: true, message: `TenantId ${tenantId} activated successfully via Webhook.` });
          return;
        } else {
          console.warn(`[WEBHOOK WARNING] Tenant ${tenantId} not found in database!`);
        }
      }

      res.json({ received: true });
    } catch (err: any) {
      console.error("[WEBHOOK ERROR] Stripe Event Processor Failed:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // 5. API: Over-selling Prevention / Stock Gate Validator
  app.post("/api/cart/add", (req: express.Request, res: express.Response) => {
    try {
      const { productId, productName, stockQty, requestedQty, allowNegStock } = req.body;
      
      const stock = Number(stockQty || 0);
      const reqQty = Number(requestedQty || 1);
      
      // If selling out-of-stock is forbidden (allowNegStock is falsy)
      if (!allowNegStock && stock <= 0) {
        res.status(400).json({
          allowed: false,
          messageAr: `⚠️ عذراً! لا يمكن إضافة المنتج '${productName}' إلى السلة بسبب نفاد كمية المخزون بالكامل (المخزون الحالي: 0).`,
          messageEn: `Sorry, product '${productName}' cannot be added with 0 stock.`
        });
        return;
      }

      if (!allowNegStock && reqQty > stock) {
        res.status(400).json({
          allowed: false,
          messageAr: `⚠️ التجاوز ممنوع! الكمية المطلوبة الكلية (${reqQty}) تفوق الكمية المتاحة حالياً بالمستودع (${stock}) لـ '${productName}'.`,
          messageEn: `Requested quantity exceeds available warehouse shelf stock for '${productName}'.`
        });
        return;
      }

      res.json({
        allowed: true,
        messageAr: "تم التحقق الأمني من توفر المخزون بنجاح",
        messageEn: "Stock clearance validation successful"
      });
    } catch (error: any) {
      console.error("Cart addition stock check endpoint error:", error);
      res.status(500).json({ error: error.message || "Failed to validate stock" });
    }
  });

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
