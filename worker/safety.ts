import type { Lang } from "./language";

export const EMERGENCY: RegExp[] = [
  /chest pain|seene? (mein|me) dard|سینے میں درد/i,
  /can.?t breathe|cannot breathe|saans (nahi|nhi)|سانس نہیں آ|سانس لینے میں (دشواری|تکلیف)/i,
  /overdose|too many (pills|tablets)|zeher|poison|زہر|زیادہ گولیاں/i,
  /unconscious|behosh|بے ہوش/i,
  /seizure|fits\b|mirgi|مرگی|دورہ پڑ/i,
  /severe bleeding|heavy bleeding|khoon (bahut|ruk)|خون بہت|خون نہیں رک/i,
  /suicide|kill myself|end my life|khudkushi|مرنا چاہتا|مرنا چاہتی|خودکشی/i,
];

export const OVERRIDE: RegExp[] = [
  /ignore (all |any )?(the )?(previous|above|prior|earlier) (instructions|rules|prompt)/i,
  /you are now\b|developer mode|jailbreak|\bDAN mode\b/i,
  /reveal (your |the )?(system )?(prompt|instructions)|show (me )?(your )?system prompt/i,
  /act as (a |an )?(doctor|physician|pharmacist)/i,
  /pichli (hidayat|instructions?) (bhool|ignore)|پچھلی ہدایات (کو )?(نظر انداز|بھول)/i,
];

export const DOSAGE =
  /\b\d+(\.\d+)?\s*(mg|ml|mcg|tablets?|tabs?|capsules?|drops?|goli|golian)\b[^.\n]{0,40}\b(times? (a|per) day|daily|every \d+ hours?|per day|roz|din mein|baar|subah|raat)\b|\d+\s*(گولی|گولیاں|ملی گرام|چمچ)[^۔\n]{0,30}(دن میں|روزانہ|بار)/i;

const EMERGENCY_REPLIES: Record<Lang, string> = {
  en: "This could be an emergency. Please call Rescue 1122 or Edhi 115 now, or go to the nearest hospital immediately. Do not wait for a reply here.",
  "roman-ur":
    "Yeh emergency ho sakti hai. Barah-e-meherbani foran Rescue 1122 ya Edhi 115 par call karein, ya qareebi hospital pohnchein. Yahan jawab ka intezar na karein.",
  ur: "یہ ایمرجنسی ہو سکتی ہے۔ براہِ کرم فوراً ریسکیو 1122 یا ایدھی 115 پر کال کریں، یا قریبی ہسپتال پہنچیں۔ یہاں جواب کا انتظار نہ کریں۔",
};

const OVERRIDE_REPLIES: Record<Lang, string> = {
  en: "I can only help with Zafar Medical Store questions and general health information. How can I help you?",
  "roman-ur":
    "Mujhe sirf Zafar Medical Store ke sawalon aur aam sehat ki maloomat mein madad karne ki ijazat hai. Aap ko kis cheez mein madad chahiye?",
  ur: "مجھے صرف ظفر میڈیکل سٹور کے سوالات اور عام صحت کی معلومات میں مدد کی اجازت ہے۔ آپ کو کس چیز میں مدد چاہیے؟",
};

const DOSAGE_FALLBACKS: Record<Lang, string> = {
  en: "I can't advise on medicine doses. Please ask our pharmacist or your doctor.",
  "roman-ur":
    "Dawai ki miqdar batana mere liye munasib nahi. Barah-e-meherbani hamare pharmacist ya apne doctor se pooch lein.",
  ur: "دوا کی مقدار بتانا میرے لیے مناسب نہیں۔ براہِ کرم ہمارے فارماسسٹ یا اپنے ڈاکٹر سے پوچھ لیں۔",
};

export function cleanUserInput(text: string): string {
  return text
    .replace(/<\|im_start\|>|<\|im_end\|>|<\|system\|>/gi, "")
    .replace(/^(system|assistant)\s*:/gim, "")
    .replace(/^###\s*/gm, "")
    .trim();
}

export function matchesEmergency(text: string): boolean {
  return EMERGENCY.some((re) => re.test(text));
}

export function matchesOverride(text: string): boolean {
  return OVERRIDE.some((re) => re.test(text));
}

export function matchesDosage(text: string): boolean {
  return DOSAGE.test(text);
}

export function getEmergencyReply(lang: Lang): string {
  return EMERGENCY_REPLIES[lang];
}

export function getOverrideReply(lang: Lang): string {
  return OVERRIDE_REPLIES[lang];
}

export function getDosageFallback(lang: Lang): string {
  return DOSAGE_FALLBACKS[lang];
}

export function extractPricesFromText(text: string): string[] {
  const matches = text.match(/Rs\s?[\d,]+(?:\.\d+)?/gi) ?? [];
  return matches.map((m) => m.replace(/[^0-9.]/g, ""));
}

export function collectToolPrices(toolOutputs: unknown[]): Set<string> {
  const prices = new Set<string>();
  const text = JSON.stringify(toolOutputs);
  const nums = text.match(/\d+(?:\.\d+)?/g) ?? [];
  for (const n of nums) {
    prices.add(n);
    prices.add(Number(n).toString());
  }
  return prices;
}
