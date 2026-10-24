/**
 * Huawei In-App Purchases (IAP) Service
 * Manages Huawei Mobile Services (HMS) In-App Purchases for Lifetime License:
 * Product ID: "borq_kashir" (IN_APP_NONCONSUMABLE)
 * Price: $120 USD
 */

export const HUAWEI_IAP_RSA_PUBLIC_KEY = "MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEA26010mQ2TmxIh+MKaiqwKe8iOXaGwNeg+iwVNtgL45RGN/li60kkyDjedKv0E2wzRnzp7f4O8nw0zz24kViL1DvIDCcaCXSto/K9BppxLbuQ0LCtZoXu8DLghMxsd8d9BPP3slVZI7ckXao8WFpkcdWZKmJSLNEaITN71eIQJfkp8JhxJFSm2BofSV+v0deNZTwyvUgBZ7Q6LqEC6iWVH5ZEjDIPhVcVq9cHgz+ajtFE6JseSPOwowRyJZ/BM8UDpVjeg7I4cfmHw9cjiFzVknhf/G/AoOWgWBVWutcGHVsWI5mZzh842kaJ03LBzwWEurKqqUEQB5EMOdHJHnunQK/JcLnXYooz+nzIUkaj7mnc3IAl7tW6PNbIdu5/PaZGpoGkKbfkCScEjQzrvg8YBr1nUg4H6TP/WXEpBBhJy/TWO0CCJ3M6p5N3/v3/On4kEaq7GIcYltGXod8TZ7CCsB0H3g9CQg1lWkAmovLAN5rW4VvhjBpWDuN+yr2uVNDdAgMBAAE=";

export const HUAWEI_PRODUCT_ID = "borq_kashir";

// Product Price Types in HMS IAP
export enum HmsPriceType {
  IN_APP_CONSUMABLE = 0,
  IN_APP_NONCONSUMABLE = 1,
  IN_APP_SUBSCRIPTION = 2,
}

// Order Status / Return Codes in HMS IAP
export enum HmsOrderStatusCode {
  ORDER_STATE_SUCCESS = 0,
  ORDER_STATE_CANCEL = 60000,
  ORDER_STATE_PARAM_ERROR = 60001,
  ORDER_STATE_IAP_NOT_ACTIVATED = 60002,
  ORDER_STATE_PRODUCT_NOT_EXIST = 60003,
  ORDER_STATE_USER_CANCEL = 60050,
  ORDER_PRODUCT_OWNED = 60051,
  ORDER_STATE_NET_ERROR = 60053,
  ORDER_STATE_FAILED = -1,
}

export interface PurchaseIntentReq {
  priceType: HmsPriceType;
  productId: string;
  developerPayload?: string;
  reservedInfor?: string;
}

export interface InAppPurchaseData {
  applicationId?: number;
  autoRenewing?: boolean;
  orderID?: string;
  packageName?: string;
  productGroup?: string;
  productId: string;
  productName?: string;
  purchaseTime?: number;
  purchaseTimeMillis?: number;
  purchaseState?: number;
  developerPayload?: string;
  purchaseToken?: string;
  purchaseType?: number;
  currency?: string;
  price?: number;
  country?: string;
  responseCode?: number;
  accountFlag?: number;
  transactionId?: string;
  kind?: number;
}

export interface HmsPurchaseResult {
  returnCode: number;
  errMsg?: string;
  inAppPurchaseData?: InAppPurchaseData;
  inAppDataSignature?: string;
}

/**
 * Service to interface with Huawei IAP SDK on Android / Capacitor or web fallback
 */
export class HmsIapService {
  /**
   * Helper to get HMS IAP bridge object across various Android wrappers
   */
  static getHmsBridge(): any {
    const w = window as any;
    return (
      w.HMSIAP || 
      w.hmsIap || 
      w.HMSInAppPurchases || 
      w.HuaweiIAP ||
      w.HuaweiIAPInterface ||
      w.Capacitor?.Plugins?.HMSIAP ||
      w.Capacitor?.Plugins?.HmsIap ||
      w.Capacitor?.Plugins?.HuaweiIAP
    );
  }

  /**
   * 1. Check if Huawei Environment and HMS Core are ready
   */
  static async isEnvReady(): Promise<{ returnCode: number; errMsg?: string }> {
    try {
      const hms = this.getHmsBridge();
      if (hms && typeof hms.isEnvReady === "function") {
        const res = await hms.isEnvReady();
        const code = (res && typeof res.returnCode !== "undefined") 
          ? res.returnCode 
          : ((res && res.status && typeof res.status.statusCode !== "undefined") ? res.status.statusCode : 0);
        return { 
          returnCode: code, 
          errMsg: res?.errMsg || (code === 0 ? "HMS Core Ready" : `HMS Core not ready (Code ${code})`)
        };
      }

      // Check if Android JS bridge exists
      const w = window as any;
      if (w.AndroidIAP && typeof w.AndroidIAP.isEnvReady === "function") {
        const code = w.AndroidIAP.isEnvReady();
        return { returnCode: code === true || code === 0 ? 0 : -1 };
      }

      // If in browser or without HMS Core installed
      return { 
        returnCode: HmsOrderStatusCode.ORDER_STATE_IAP_NOT_ACTIVATED, 
        errMsg: "خدمات هواوي (HMS Core / AppGallery IAP) غير متوفرة على هذا المتصفح/الجهاز. يتطلب الدفع تشغيل التطبيق على هاتف أندرويد/هواوي يحتوي على خدمات HMS Core." 
      };
    } catch (e: any) {
      console.warn("[HMS IAP] isEnvReady check caught:", e);
      return { returnCode: HmsOrderStatusCode.ORDER_STATE_FAILED, errMsg: e.message || "فشل التحقق من جاهزية بيئة هواوي" };
    }
  }

  /**
   * 2 & 3. Create Purchase Intent and initiate Huawei Payment Flow
   * Product ID: "borq_kashir" (IN_APP_NONCONSUMABLE)
   */
  static async createPurchaseIntent(req: PurchaseIntentReq): Promise<HmsPurchaseResult> {
    const hms = this.getHmsBridge();
    if (hms && typeof hms.createPurchaseIntent === "function") {
      try {
        const nativeRes = await hms.createPurchaseIntent(req);
        if (nativeRes && typeof nativeRes.returnCode !== "undefined") {
          return {
            returnCode: nativeRes.returnCode,
            errMsg: nativeRes.errMsg || (nativeRes.returnCode === 0 ? "Success" : "Payment cancelled or failed"),
            inAppPurchaseData: typeof nativeRes.inAppPurchaseData === "string" 
              ? JSON.parse(nativeRes.inAppPurchaseData) 
              : nativeRes.inAppPurchaseData,
            inAppDataSignature: nativeRes.inAppDataSignature,
          };
        }
      } catch (err: any) {
        return {
          returnCode: HmsOrderStatusCode.ORDER_STATE_FAILED,
          errMsg: err.message || "فشل استدعاء نافذة الدفع الرسمية لهواوي",
        };
      }
    }

    // Check Android Interface if available
    const w = window as any;
    if (w.AndroidIAP && typeof w.AndroidIAP.buyProduct === "function") {
      try {
        const resStr = w.AndroidIAP.buyProduct(req.productId, req.priceType);
        const parsed = typeof resStr === "string" ? JSON.parse(resStr) : resStr;
        return {
          returnCode: parsed.returnCode || 0,
          inAppPurchaseData: parsed.inAppPurchaseData,
          inAppDataSignature: parsed.inAppDataSignature,
          errMsg: parsed.errMsg
        };
      } catch (err: any) {
        return {
          returnCode: HmsOrderStatusCode.ORDER_STATE_FAILED,
          errMsg: err.message || "فشل معالجة الشراء من واجهة النظام",
        };
      }
    }

    // If running in browser or environment without HMS Core IAP plugin:
    // Strictly return an error / notice and DO NOT generate fake simulated successful payments.
    return {
      returnCode: HmsOrderStatusCode.ORDER_STATE_IAP_NOT_ACTIVATED,
      errMsg: "بوابة دفع هواوي الرسمية (HMS IAP) غير متوفرة على هذا المتصفح. يرجى فتح التطبيق من خلال هاتف الأندرويد/هواوي المثبت عليه تطبيق الكاشير لإتمام الشراء وتأكيد الدفع عبر متجر هواوي.",
    };
  }

  /**
   * 4. Query previously owned purchases from Huawei ID (Restoration)
   */
  static async obtainOwnedPurchases(priceType: HmsPriceType = HmsPriceType.IN_APP_NONCONSUMABLE): Promise<HmsPurchaseResult> {
    const hms = this.getHmsBridge();
    if (hms && typeof hms.obtainOwnedPurchases === "function") {
      try {
        const res = await hms.obtainOwnedPurchases({ priceType });
        if (res && res.returnCode === 0 && res.inAppPurchaseDataList && res.inAppPurchaseDataList.length > 0) {
          const firstPurchase = typeof res.inAppPurchaseDataList[0] === "string"
            ? JSON.parse(res.inAppPurchaseDataList[0])
            : res.inAppPurchaseDataList[0];
          return {
            returnCode: 0,
            inAppPurchaseData: firstPurchase,
            inAppDataSignature: res.inAppDataSignatureList?.[0]
          };
        }
        return {
          returnCode: res?.returnCode || -1,
          errMsg: res?.errMsg || "لا توجد مشتريات سابقة مسجلة بحساب هواوي الحالي."
        };
      } catch (err: any) {
        return {
          returnCode: -1,
          errMsg: err.message || "فشل استرجاع المشتريات من هواوي"
        };
      }
    }

    return {
      returnCode: HmsOrderStatusCode.ORDER_STATE_IAP_NOT_ACTIVATED,
      errMsg: "خدمات هواوي لاسترجاع المشتريات غير متوفرة على هذا الجهاز."
    };
  }

  /**
   * Helper function for the complete Lifetime License Purchase
   */
  static async buyNonConsumableProduct(
    productId: string = HUAWEI_PRODUCT_ID,
    accountPhone?: string
  ): Promise<HmsPurchaseResult> {
    // Step 1: Check Environment
    const env = await this.isEnvReady();
    if (env.returnCode !== 0) {
      return {
        returnCode: env.returnCode,
        errMsg: env.errMsg || "Huawei IAP environment is not ready on this device.",
      };
    }

    // Step 2: Build PurchaseIntentReq for Non-Consumable (Lifetime)
    const purchaseReq: PurchaseIntentReq = {
      priceType: HmsPriceType.IN_APP_NONCONSUMABLE,
      productId: productId,
      developerPayload: JSON.stringify({
        accountPhone: accountPhone || "",
        app: "Borq Kashir",
        licenseType: "lifetime_120usd",
        timestamp: Date.now(),
      }),
    };

    // Step 3: Call official purchase intent
    return await this.createPurchaseIntent(purchaseReq);
  }
}
