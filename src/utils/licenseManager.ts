import { robustFetch } from "./api";

/**
 * Server-backed license manager.
 * Codes are generated, stored and validated ONLY on the server.
 * The client keeps a read-only cache of the list for the admin panel.
 */

export type LicenseDuration = "1month" | "3months" | "6months" | "1year" | "2years" | "3years" | "lifetime";

export interface BarqLicense {
  code: string;
  duration: LicenseDuration;
  durationLabelAr: string;
  durationLabelEn: string;
  durationDays: number; // 0 = lifetime
  createdAt: string;
  createdBy: string;
  assignedPhone?: string;
  note?: string;
  status: "active" | "redeemed" | "revoked";
  redeemedAt?: string;
  redeemedByPhone?: string;
  redeemedByStoreName?: string;
}

export interface RedeemResult {
  success: boolean;
  message: string;
  isLifetime: boolean;
  tier?: string;
  expiresAt?: string;
}

class LicenseManager {
  private cache: BarqLicense[] = [];

  /** Synchronous snapshot of the last list fetched from the server. */
  getAllLicenses(): BarqLicense[] {
    return this.cache;
  }

  async refresh(): Promise<BarqLicense[]> {
    const res = await robustFetch("/api/admin/licenses");
    if (!res.ok) throw new Error(res.status === 401 ? "غير مصرّح: سجّل الدخول بحساب المدير" : `HTTP ${res.status}`);
    const data = await res.json();
    this.cache = Array.isArray(data.licenses) ? data.licenses : [];
    return this.cache;
  }

  async generate(duration: LicenseDuration, assignedPhone = "", note = "", count = 1): Promise<BarqLicense[]> {
    const res = await robustFetch("/api/admin/licenses/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ duration, assignedPhone, note, count })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw new Error(data.error || "تعذر توليد الأكواد");
    await this.refresh().catch(() => {});
    return data.licenses as BarqLicense[];
  }

  async revoke(code: string): Promise<void> {
    const res = await robustFetch("/api/admin/licenses/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code })
    });
    if (!res.ok) throw new Error("تعذر إلغاء الكود");
    await this.refresh().catch(() => {});
  }

  async remove(code: string): Promise<void> {
    const res = await robustFetch("/api/admin/licenses/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code })
    });
    if (!res.ok) throw new Error("تعذر حذف الكود");
    await this.refresh().catch(() => {});
  }

  /** Redeem a code for a store. The server is the only authority. */
  async redeem(code: string, phone: string, storeName: string): Promise<RedeemResult> {
    try {
      const res = await robustFetch("/api/admin/licenses/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, phone, storeName })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        return { success: false, isLifetime: false, message: data.error || "كود الترخيص غير صحيح" };
      }
      return {
        success: true,
        isLifetime: !!data.isLifetime,
        tier: data.tier,
        expiresAt: data.expiresAt,
        message: data.message || "تم تفعيل الاشتراك بنجاح"
      };
    } catch (e: any) {
      return { success: false, isLifetime: false, message: e?.message || "تعذر الاتصال بالخادم" };
    }
  }
}

export const licenseManager = new LicenseManager();
