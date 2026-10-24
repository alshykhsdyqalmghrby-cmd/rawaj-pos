/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Settings } from "../types";
import { LanguageCode } from "../translations";

export interface TimezoneOption {
  value: string;
  nameAr: string;
  nameEn: string;
  flag: string;
  offset: string;
}

export const GLOBAL_TIMEZONES: TimezoneOption[] = [
  { value: "auto", nameAr: "تلقائي (حسب توقيت جهازك الحالي)", nameEn: "Auto (Device Clock)", flag: "🌐", offset: "Local" },
  { value: "Asia/Riyadh", nameAr: "مكة المكرمة والرياض (المملكة العربية السعودية)", nameEn: "Riyadh / Makkah (Saudi Arabia)", flag: "🇸🇦", offset: "GMT+3" },
  { value: "Africa/Cairo", nameAr: "القاهرة (مصر)", nameEn: "Cairo (Egypt)", flag: "🇪🇬", offset: "GMT+2/3" },
  { value: "Asia/Dubai", nameAr: "دبي وأبوظبي (الإمارات العربية المتحدة)", nameEn: "Dubai / Abu Dhabi (UAE)", flag: "🇦🇪", offset: "GMT+4" },
  { value: "Asia/Kuwait", nameAr: "مدينة الكويت (الكويت)", nameEn: "Kuwait City (Kuwait)", flag: "🇰🇼", offset: "GMT+3" },
  { value: "Asia/Qatar", nameAr: "الدوحة (قطر)", nameEn: "Doha (Qatar)", flag: "🇶🇦", offset: "GMT+3" },
  { value: "Asia/Bahrain", nameAr: "المنامة (البحرين)", nameEn: "Manama (Bahrain)", flag: "🇧🇭", offset: "GMT+3" },
  { value: "Asia/Muscat", nameAr: "مسقط (سلطنة عمان)", nameEn: "Muscat (Oman)", flag: "🇴🇲", offset: "GMT+4" },
  { value: "Asia/Amman", nameAr: "عمّان (الأردن)", nameEn: "Amman (Jordan)", flag: "🇯🇴", offset: "GMT+3" },
  { value: "Asia/Baghdad", nameAr: "بغداد (العراق)", nameEn: "Baghdad (Iraq)", flag: "🇮🇶", offset: "GMT+3" },
  { value: "Asia/Damascus", nameAr: "دمشق (سوريا)", nameEn: "Damascus (Syria)", flag: "🇸🇾", offset: "GMT+3" },
  { value: "Asia/Beirut", nameAr: "بيروت (لبنان)", nameEn: "Beirut (Lebanon)", flag: "🇱🇧", offset: "GMT+3" },
  { value: "Asia/Jerusalem", nameAr: "القدس الشريف (فلسطين)", nameEn: "Jerusalem (Palestine)", flag: "🇵🇸", offset: "GMT+3" },
  { value: "Africa/Tripoli", nameAr: "طرابلس (ليبيا)", nameEn: "Tripoli (Libya)", flag: "🇱🇾", offset: "GMT+2" },
  { value: "Africa/Khartoum", nameAr: "الخرطوم (السودان)", nameEn: "Khartoum (Sudan)", flag: "🇸🇩", offset: "GMT+2" },
  { value: "Africa/Tunis", nameAr: "تونس (تونس)", nameEn: "Tunis (Tunisia)", flag: "🇹🇳", offset: "GMT+1" },
  { value: "Africa/Algiers", nameAr: "الجزائر (الجزائر)", nameEn: "Algiers (Algeria)", flag: "🇩🇿", offset: "GMT+1" },
  { value: "Africa/Casablanca", nameAr: "الرباط والدار البيضاء (المغرب)", nameEn: "Casablanca / Rabat (Morocco)", flag: "🇲🇦", offset: "GMT+1" },
  { value: "Asia/Aden", nameAr: "صنعاء وعدن (اليمن)", nameEn: "Sana'a / Aden (Yemen)", flag: "🇾🇪", offset: "GMT+3" },
  { value: "Asia/Istanbul", nameAr: "إسطنبول (تركيا)", nameEn: "Istanbul (Turkey)", flag: "🇹🇷", offset: "GMT+3" },
  { value: "Europe/London", nameAr: "لندن (بريطانيا)", nameEn: "London (UK)", flag: "🇬🇧", offset: "GMT+0/1" },
  { value: "Europe/Paris", nameAr: "باريس (فرنسا)", nameEn: "Paris (France)", flag: "🇫🇷", offset: "GMT+1/2" },
  { value: "Europe/Berlin", nameAr: "برلين (ألمانيا)", nameEn: "Berlin (Germany)", flag: "🇩🇪", offset: "GMT+1/2" },
  { value: "America/New_York", nameAr: "نيويورك (الولايات المتحدة)", nameEn: "New York (USA)", flag: "🇺🇸", offset: "GMT-5/4" },
  { value: "UTC", nameAr: "التوقيت العالمي المنسق (UTC)", nameEn: "Coordinated Universal Time (UTC)", flag: "🌐", offset: "UTC" }
];

/**
 * Returns an adjusted Date object factoring in the user's custom offset (in hours)
 */
export function getStoreAdjustedDate(dateInput?: string | Date | null, settings?: Partial<Settings>): Date {
  const baseDate = dateInput ? (typeof dateInput === "string" ? new Date(dateInput) : dateInput) : new Date();
  if (isNaN(baseDate.getTime())) return new Date();

  const offsetHours = settings?.timeOffsetHours || 0;
  if (offsetHours === 0) return baseDate;

  return new Date(baseDate.getTime() + offsetHours * 60 * 60 * 1000);
}

/**
 * Converts a Gregorian Date to approximate Hijri date string (Umm Al-Qura compatible)
 */
export function getHijriDateString(date: Date, lang: LanguageCode = "ar"): string {
  try {
    const formatter = new Intl.DateTimeFormat(lang === "ar" ? "ar-SA-u-ca-islamic-umalqura" : "en-US-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "numeric",
      year: "numeric"
    });
    return formatter.format(date);
  } catch {
    // Fallback if Intl calendar not supported in browser
    return date.toLocaleDateString(lang === "ar" ? "ar-SA" : "en-US");
  }
}

/**
 * Formats a Date according to the store's configured Timezone, Format type (Gregorian / Hijri / Both), and 12h/24h setting.
 */
export function formatStoreDateTime(
  dateInput?: string | Date | null,
  settings?: Partial<Settings>,
  lang: LanguageCode = "ar"
): string {
  const adjusted = getStoreAdjustedDate(dateInput, settings);
  const tz = settings?.timezone && settings.timezone !== "auto" ? settings.timezone : undefined;
  const hour12 = settings?.timeFormatType === "24h" ? false : true;
  const dateType = settings?.dateFormatType || "both";

  const isRtl = lang === "ar";
  const localeStr = isRtl ? "ar-SA" : "en-US";

  try {
    const timeOptions: Intl.DateTimeFormatOptions = {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: hour12,
      timeZone: tz
    };
    const timeStr = new Intl.DateTimeFormat(localeStr, timeOptions).format(adjusted);

    const gregOptions: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: tz
    };
    const gregStr = new Intl.DateTimeFormat(localeStr, gregOptions).format(adjusted);

    if (dateType === "hijri") {
      const hijriStr = getHijriDateString(adjusted, lang);
      return `${hijriStr} هـ · ${timeStr}`;
    }

    if (dateType === "gregorian") {
      return `${gregStr} م · ${timeStr}`;
    }

    // Default: both (Hijri + Gregorian or concise)
    const hijriStr = getHijriDateString(adjusted, lang);
    if (isRtl) {
      return `${hijriStr} هـ (${gregStr} م) · ${timeStr}`;
    }
    return `${gregStr} · ${timeStr}`;
  } catch {
    return adjusted.toLocaleString(localeStr);
  }
}

/**
 * Formats Date only
 */
export function formatStoreDateOnly(
  dateInput?: string | Date | null,
  settings?: Partial<Settings>,
  lang: LanguageCode = "ar"
): string {
  const adjusted = getStoreAdjustedDate(dateInput, settings);
  const tz = settings?.timezone && settings.timezone !== "auto" ? settings.timezone : undefined;
  const dateType = settings?.dateFormatType || "both";
  const isRtl = lang === "ar";
  const localeStr = isRtl ? "ar-SA" : "en-US";

  try {
    const gregStr = new Intl.DateTimeFormat(localeStr, {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: tz
    }).format(adjusted);

    if (dateType === "hijri") {
      return `${getHijriDateString(adjusted, lang)} هـ`;
    }
    if (dateType === "gregorian") {
      return `${gregStr} م`;
    }
    const hijriStr = getHijriDateString(adjusted, lang);
    return isRtl ? `${hijriStr} هـ (${gregStr} م)` : gregStr;
  } catch {
    return adjusted.toLocaleDateString(localeStr);
  }
}

/**
 * Formats Time only
 */
export function formatStoreTimeOnly(
  dateInput?: string | Date | null,
  settings?: Partial<Settings>,
  lang: LanguageCode = "ar"
): string {
  const adjusted = getStoreAdjustedDate(dateInput, settings);
  const tz = settings?.timezone && settings.timezone !== "auto" ? settings.timezone : undefined;
  const hour12 = settings?.timeFormatType === "24h" ? false : true;
  const localeStr = lang === "ar" ? "ar-SA" : "en-US";

  try {
    return new Intl.DateTimeFormat(localeStr, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: hour12,
      timeZone: tz
    }).format(adjusted);
  } catch {
    return adjusted.toLocaleTimeString(localeStr);
  }
}
