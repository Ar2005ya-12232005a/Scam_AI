import { items, type Item } from "./items";

export { items, type Item } from "./items";

export const PER_DAY = 3;

/** What happened with each message, kept on this phone only. */
export interface Seen {
  [id: string]: { right: boolean; day: string };
}

/** The day on this phone, like 2026-12-30. */
export const dayOf = (date: Date) =>
  [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");

/** The same shuffle for the same words, so opening the page again changes nothing. */
function order(seed: string) {
  return (item: Item) => {
    let hash = 2166136261;
    for (const char of seed + item.id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
    return (hash ^ (hash >>> 13)) >>> 0;
  };
}

/**
 * Picks the next few messages: one that fooled them before, then the ones not seen
 * for longest. Always both real and fake, because practising only on scams teaches
 * people to distrust everything.
 */
export function pickItems(seen: Seen, day: string, seed = day, count = PER_DAY): Item[] {
  const rank = order(seed);
  const shuffled = [...items].sort((a, b) => rank(a) - rank(b));
  const age = (item: Item) => seen[item.id]?.day ?? "";
  const oldest = [...shuffled].sort((a, b) => age(a).localeCompare(age(b)));
  const missed = oldest.find((item) => seen[item.id] && !seen[item.id].right && seen[item.id].day < day);
  const picked = missed ? [missed] : [];
  const need = (real: boolean) => {
    if (picked.some((item) => item.real === real)) return;
    const next = oldest.find((item) => item.real === real && !picked.includes(item));
    if (next) picked.push(next);
  };
  need(true);
  need(false);
  for (const item of oldest) if (picked.length < count && !picked.includes(item)) picked.push(item);
  return picked.slice(0, count).sort((a, b) => rank(a) - rank(b));
}

const KEY = "scam-vaccine:today";

export function loadSeen(): Seen {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (!saved || typeof saved !== "object") return {};
    return Object.fromEntries(Object.entries(saved).filter(([, v]) => v && typeof v.right === "boolean" && typeof v.day === "string"));
  } catch {
    return {};
  }
}

export function saveSeen(seen: Seen): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(seen));
  } catch {
    // Private mode or full storage: today still works, it is just not remembered.
  }
}
