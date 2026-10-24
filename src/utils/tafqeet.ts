/**
 * tafqeet.ts - Professional Arabic Currency & Number to Words (Tafqeet)
 * Converts numbers to clear, grammatically sound Arabic monetary phrases.
 * Example: 150.50 => "فقط مائة وخمسون ريالاً سعودياً وخمسون هللة لا غير"
 */

const ONES: string[] = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة"];
const TEENS: string[] = ["عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
const TENS: string[] = ["", "عشرة", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
const HUNDREDS: string[] = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];

function convertUnderThousand(num: number): string {
  if (num === 0) return "";
  const h = Math.floor(num / 100);
  const remainder = num % 100;
  const parts: string[] = [];

  if (h > 0) {
    parts.push(HUNDREDS[h]);
  }

  if (remainder > 0) {
    if (remainder <= 10) {
      parts.push(ONES[remainder]);
    } else if (remainder < 20) {
      parts.push(TEENS[remainder - 10]);
    } else {
      const o = remainder % 10;
      const t = Math.floor(remainder / 10);
      if (o > 0) {
        parts.push(`${ONES[o]} و${TENS[t]}`);
      } else {
        parts.push(TENS[t]);
      }
    }
  }

  return parts.join(" و");
}

export function numberToArabicWords(amount: number, currencyName: string = "ريال", subCurrencyName: string = "هللة"): string {
  if (isNaN(amount) || amount === 0) {
    return `فقط صفر ${currencyName} لا غير`;
  }

  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);

  const integerPart = Math.floor(absAmount);
  const decimalPart = Math.round((absAmount - integerPart) * 100);

  const parts: string[] = [];

  if (integerPart === 0) {
    parts.push("صفر");
  } else {
    // Process thousands, millions
    const millions = Math.floor(integerPart / 1000000);
    const thousands = Math.floor((integerPart % 1000000) / 1000);
    const hundreds = integerPart % 1000;

    const sections: string[] = [];

    if (millions > 0) {
      if (millions === 1) sections.push("مليون");
      else if (millions === 2) sections.push("مليونان");
      else sections.push(`${convertUnderThousand(millions)} مليون`);
    }

    if (thousands > 0) {
      if (thousands === 1) sections.push("ألف");
      else if (thousands === 2) sections.push("ألفان");
      else if (thousands >= 3 && thousands <= 10) sections.push(`${convertUnderThousand(thousands)} آلاف`);
      else sections.push(`${convertUnderThousand(thousands)} ألف`);
    }

    if (hundreds > 0) {
      sections.push(convertUnderThousand(hundreds));
    }

    parts.push(sections.join(" و"));
  }

  let result = `فقط ${parts.join(" ")} ${currencyName}`;

  if (decimalPart > 0) {
    const decimalWords = convertUnderThousand(decimalPart);
    result += ` و${decimalWords} ${subCurrencyName}`;
  }

  result += " لا غير";

  return isNegative ? `سالب ${result}` : result;
}
