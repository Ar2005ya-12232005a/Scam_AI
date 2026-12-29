import type { Lang } from "@/lib/types";

const MAX_LINE_CHARS = 260;
const MAX_SENTENCES = 3;

/** Any "word.word" counts as a link, so an unusual domain ending cannot slip through. */
const LINK_PATTERN = /[a-z]+:\/\/|\bwww\.|[a-z0-9-]\.[a-z]{2,}/i;

const UPI_OR_EMAIL_PATTERN = /[^\s@]+@[^\s@]+/;

const DEVANAGARI_PATTERN = /[\u0900-\u097F]/;

const REAL_NAMES_EN =
  /\b(?:sbi|state\s+bank|hdfc|icici|axis\s+bank|kotak|pnb|punjab\s+national|bank\s+of\s+baroda|bob|canara\s+bank|union\s+bank|indian\s+bank|bank\s+of\s+india|idbi|idfc|indusind|yes\s+bank|federal\s+bank|bandhan\s+bank|rbl\s+bank|uco\s+bank|central\s+bank\s+of\s+india|rbi|reserve\s+bank|paytm|phonepe|google\s+pay|gpay|bhim|razorpay|mobikwik|freecharge|amazon\s+pay|whatsapp|telegram|instagram|facebook|meta|anydesk|teamviewer|quicksupport|google|apple|microsoft|amazon|flipkart|myntra|meesho|jio|reliance|airtel|vodafone|bsnl|fedex|dhl|blue\s*dart|dtdc|india\s+post|delhivery)\b/i;

const REAL_NAMES_HI =
  /(?:एसबीआई|स्टेट बैंक|एचडीएफसी|आईसीआईसीआई|एक्सिस बैंक|कोटक|पीएनबी|पंजाब नेशनल|बैंक ऑफ बड़ौदा|केनरा बैंक|यूनियन बैंक|इंडियन बैंक|आईडीबीआई|आईडीएफसी|इंडसइंड|यस बैंक|आरबीआई|रिज़र्व बैंक|रिजर्व बैंक|पेटीएम|फोनपे|फ़ोनपे|गूगल पे|जीपे|भीम|व्हाट्सएप|वॉट्सएप|टेलीग्राम|फेसबुक|इंस्टाग्राम|गूगल|एप्पल|माइक्रोसॉफ्ट|अमेज़न|अमेजन|फ्लिपकार्ट|जियो|एयरटेल|वोडाफोन|बीएसएनएल|फेडएक्स|डीएचएल|ब्लूडार्ट|ब्लू डार्ट|डीटीडीसी|इंडिया पोस्ट|एनीडेस्क|टीमव्यूअर)/;

/** Common banking/phone acronyms allowed inside spoken Hindi lines. */
const ALLOWED_HI_ACRONYMS =
  /\b(?:KYC|OTP|PIN|SIM|SMS|ATM|UPI|PAN|FIR|CBI|ID|CVV|IFSC|NEFT|RTGS|IMPS|EMI|TV|AC|PDF)\b/gi;

export type UnsafeReason =
  | "empty"
  | "too_long"
  | "too_many_sentences"
  | "link"
  | "digits"
  | "real_name"
  | "upi_or_email"
  | "wrong_script";

/** Replaces every digit (ASCII, Devanagari, or any Unicode decimal digit) with "*". */
export function hideDigits(text: string): string {
  return text.replace(/\p{Nd}/gu, "*");
}

function hasLongDigitRun(text: string): boolean {
  const collapsed = text.replace(/(?<=\p{Nd})[\s\p{P}+]+(?=\p{Nd})/gu, "");
  return /\p{Nd}{4,}/u.test(collapsed);
}

function countSentences(text: string): number {
  return text
    .split(/[.!?।॥]+/)
    .map((part) => part.trim())
    .filter(Boolean).length;
}

/** Returns null if the reworded line is safe to show, or a short reason if it must be dropped. */
export function checkLineSafety(line: string, lang: Lang): UnsafeReason | null {
  const trimmed = line.trim();
  if (!trimmed) return "empty";
  if (trimmed.length > MAX_LINE_CHARS) return "too_long";
  if (countSentences(trimmed) > MAX_SENTENCES) return "too_many_sentences";
  if (LINK_PATTERN.test(trimmed)) return "link";
  if (UPI_OR_EMAIL_PATTERN.test(trimmed)) return "upi_or_email";
  if (hasLongDigitRun(trimmed)) return "digits";
  if (REAL_NAMES_EN.test(trimmed) || REAL_NAMES_HI.test(trimmed)) return "real_name";

  if (lang === "en") {
    if (/(?!\p{Script=Latin})\p{L}/u.test(trimmed)) return "wrong_script";
  } else {
    if (!DEVANAGARI_PATTERN.test(trimmed)) return "wrong_script";
    const withoutAcronyms = trimmed.replace(ALLOWED_HI_ACRONYMS, "");
    if (/(?!\p{Script=Devanagari})\p{L}/u.test(withoutAcronyms)) return "wrong_script";
  }

  return null;
}

export function isSafeLine(line: string, lang: Lang): boolean {
  return checkLineSafety(line, lang) === null;
}
