import type { RoundResult } from "@/lib/types";

/** Finished rounds, kept on this phone only. Call from the browser. */
const KEY = "scam-vaccine:history";

export function loadHistory(): RoundResult[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? (saved as RoundResult[]) : [];
  } catch {
    return [];
  }
}

export function addResult(result: RoundResult): RoundResult[] {
  const history = [...loadHistory(), result];
  try {
    localStorage.setItem(KEY, JSON.stringify(history));
  } catch {
    // Private mode or full storage: this round still works, it is just not kept.
  }
  return history;
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
