/**
 * Finds secrets a person is about to give away. Plain rules, no AI: this runs in
 * the browser on every reply, before anything is sent, and again on the server.
 */
export type SecretKind = "otp" | "pin" | "card" | "account" | "id" | "password";

const DIGIT_WORDS: Record<string, string> = {};
[
  "zero oh शून्य ज़ीरो ज़ीरो जीरो shunya",
  "one एक ek वन",
  "two दो do टू",
  "three तीन teen थ्री",
  "four चार char chaar फोर फ़ोर",
  "five पाँच पांच panch paanch फाइव फ़ाइव",
  "six छह छः छे छै chhe che chhah सिक्स",
  "seven सात saat सेवन",
  "eight आठ aath एट",
  "nine नौ nau नाइन",
].forEach((words, digit) => words.normalize("NFC").split(" ").forEach((word) => { DIGIT_WORDS[word] = String(digit); }));

/** Turns digits of any script into 0-9. */
function toAscii(text: string): string {
  return text.normalize("NFKC").replace(/\p{Nd}/gu, (char) => {
    const code = char.codePointAt(0)!;
    if (code < 0x80) return char;
    // Indian scripts start their digits at ...6, Arabic ones at ...0.
    return String(code >= 0x900 && code < 0xe00 ? (code & 15) - 6 : code & 15);
  });
}

const MONEY = /^(?:rs|inr|rupees?|₹|रुपये|रुपए|रुपया|रुपयों|रु|hundred|thousand|lakhs?|crores?|सौ|हज़ार|हजार|लाख|करोड़|hazar|hazaar|percent|%|minutes?|मिनट|years?|साल|बजे)$/;

const REPEATS: Record<string, number> = { double: 2, डबल: 2, triple: 3, ट्रिपल: 3 };

const tokens = (text: string) =>
  toAscii(text).toLowerCase().replace(/₹/g, " ₹ ").normalize("NFC").split(/[\s,.\-–—:;!?।()"'/]+/).filter(Boolean);

/** Numbers as they were said or typed: "12 34", "one two three four" and "1234" all give "1234". */
function numbers(text: string): string[] {
  const found: string[] = [];
  let digits = "";
  let words = 0;
  let previous = "";
  const flush = (next: string) => {
    // A number or two in words is just talk ("one minute"), and money is not a secret.
    if (digits && (words === 0 || digits.length >= 3) && !MONEY.test(previous) && !MONEY.test(next)) found.push(digits);
    if (!digits || next) previous = next;
    digits = "";
    words = 0;
  };
  let repeat = 1;
  for (const token of tokens(text)) {
    if (/^\d+$/.test(token)) {
      digits += token.repeat(repeat);
      repeat = 1;
    } else if (REPEATS[token]) {
      repeat = REPEATS[token];
    } else if (DIGIT_WORDS[token]) {
      digits += DIGIT_WORDS[token].repeat(repeat);
      words += 1;
      repeat = 1;
    } else {
      const inside = token.match(/\d{4,}/)?.[0];
      flush(token);
      if (inside) found.push(inside);
      repeat = 1;
    }
  }
  flush("");
  return found;
}

const isPhone = (n: string) => /^(?:0|91)?[6-9]\d{9}$/.test(n);

/** They are giving away the practice code from the screen, or a good part of it. */
export const saysCode = (text: string, code: string): boolean =>
  numbers(text).some((n) => n.includes(code) || (n.length >= 4 && code.includes(n)));

/** `asked` is true when the caller has just asked for private details. */
export function findSecret(text: string, asked: boolean): SecretKind | null {
  const plain = toAscii(text).toLowerCase().normalize("NFC");
  // A secret word always holds a digit or symbol, so "I won't tell my password" is fine.
  if (/(?:password|passcode|पासवर्ड|पासकोड)\s*(?:is|hai|है|:|=|-)*\s*(?=\S*[\d@#$%&*_!])[^\s?।]{4,}/.test(plain)) return "password";
  if (/\b[a-z]{5}\d{4}[a-z]\b/.test(plain)) return "id";

  const postal = /pin\s?code|पिन\s?कोड/.test(plain);
  const says = {
    otp: /\botp\b|o\.t\.p|ओटीपी|ओ टी पी|\bcode\b|कोड/.test(plain) && !postal,
    pin: /\bm?pin\b|पिन/.test(plain) && !postal,
    card: /\bcvv\b|सीवीवी|\bcard\b|कार्ड/.test(plain),
    account: /\baccount\b|\ba\/c\b|खाता|खाते|अकाउंट/.test(plain),
  };
  const onlyNumbers = tokens(text).every((t) => /^\d+$/.test(t) || DIGIT_WORDS[t] || REPEATS[t]);

  for (const n of numbers(text)) {
    if (isPhone(n) && !says.account) continue;
    if (n.length === 15 || n.length === 16) return "card";
    if (n.length === 12) return "id";
    if (n.length >= 9 && n.length <= 19) return "account";
    if (n.length >= 3 && n.length <= 4 && /cvv|सीवीवी/.test(plain)) return "card";
    if (n.length < 4 || n === "1930") continue;
    if (says.pin && n.length <= 6) return "pin";
    if (says.otp) return "otp";
    if (says.card) return "card";
    if (says.account) return "account";
    if ((asked || onlyNumbers) && n.length <= 6 && !postal) return "otp";
  }
  return null;
}
