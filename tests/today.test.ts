import { describe, expect, it } from "vitest";
import { items, pickItems, type Seen } from "@/lib/today";

describe("today's messages", () => {
  it("are complete, and point at words that are really there", () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    for (const item of items) for (const lang of ["en", "hi"] as const) {
      const shown = item.body[lang] + "\n" + (item.extra?.label[lang] ?? "");
      expect(shown, `${item.id} ${lang}`).toContain(item.clue[lang]);
      for (const text of [item.scene, item.from, item.body, item.why, ...(item.instead ? [item.instead] : [])]) {
        expect(text[lang].trim()).not.toBe("");
        expect(text[lang]).not.toMatch(/https?:|www\.|\p{Nd}{6,}/u);
      }
      expect(Boolean(item.instead), item.id).toBe(!item.real);
    }
  });
  it("have enough genuine ones, so nobody learns to distrust everything", () => {
    expect(items.filter((i) => i.real).length / items.length).toBeGreaterThan(0.33);
  });
});

describe("choosing them", () => {
  it("always mixes real and fake, and shows everything within two weeks", () => {
    const seen: Seen = {};
    const shown = new Set<string>();
    for (let d = 1; d <= 14; d++) {
      const day = `2026-12-${String(d).padStart(2, "0")}`;
      const picked = pickItems(seen, day);
      expect(picked).toHaveLength(3);
      expect(new Set(picked.map((i) => i.real)).size).toBe(2);
      expect(pickItems(seen, day)).toEqual(picked);
      for (const item of picked) { shown.add(item.id); seen[item.id] = { right: true, day }; }
    }
    expect(shown.size).toBe(items.length);
  });
  it("brings back what fooled them, on another day", () => {
    const seen: Seen = Object.fromEntries(items.map((i) => [i.id, { right: i.id !== "lottery", day: "2026-12-10" }]));
    expect(pickItems(seen, "2026-12-11").map((i) => i.id)).toContain("lottery");
  });
});
