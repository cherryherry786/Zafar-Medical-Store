export type Lang = "en" | "ur" | "roman-ur";

const URDU_WORDS =
  /\b(kya|hai|hain|nahi|nahin|chahiye|kitna|kitni|kitne|kaise|kahan|kab|mujhe|mera|meri|aap|apka|apki|mein|dawai|goli|shukriya|theek|batao|bataiye|karna|dena)\b/i;

export function detectLanguage(text: string): Lang {
  if (/[\u0600-\u06FF]/.test(text)) return "ur";
  if (URDU_WORDS.test(text)) return "roman-ur";
  return "en";
}
