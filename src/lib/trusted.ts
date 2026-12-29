/** One person to call when unsure. Kept on this phone only, never sent anywhere. */
export interface Trusted { name: string; phone: string }
const KEY = "scam-vaccine:trusted";

/** A phone number fit to dial, or null. Accepts spaces, dashes and Hindi digits. */
export function cleanPhone(text: string): string | null {
  const plain = text.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)).replace(/[\s().-]/g, "");
  return /^\+?\d{10,14}$/.test(plain) ? plain : null;
}

export function loadTrusted(): Trusted | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    const phone = cleanPhone(String(saved?.phone ?? ""));
    return phone && typeof saved.name === "string" ? { name: saved.name, phone } : null;
  } catch {
    return null;
  }
}

/** False when this phone would not keep it. */
export function saveTrusted(trusted: Trusted | null): boolean {
  try {
    if (trusted) localStorage.setItem(KEY, JSON.stringify(trusted));
    else localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}
