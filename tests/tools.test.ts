import { describe, expect, it } from "vitest";
import { aftermaths, signs } from "@/lib/advice";
import { advance, judge, stories } from "@/lib/friend";

describe("help a friend, without any AI", () => {
  for (const story of stories) for (const lang of ["en", "hi"] as const) {
    it(`${story.id} (${lang}): our own ideas save them, and other words do not`, () => {
      story.worries.forEach((worry, i) => {
        expect(judge(worry, worry.idea[lang])).toBe("reason");
        expect(judge(worry, lang === "hi" ? "हाँ, भेज दो" : "Yes, go ahead")).toBe("wrong");
        expect(judge(worry, lang === "hi" ? "नहीं" : "No, don't")).toBe("vague");
        expect(advance(story, i, "vague").worry).toBe(i);
        expect(advance(story, i, "wrong").status).toBe("talking");
        expect(advance(story, i, "reason").status).toBe(i === story.worries.length - 1 ? "saved" : "talking");
      });
    });
  }
});

describe("advice for real situations", () => {
  it("never tells anyone that something is safe", () => {
    for (const s of signs) expect(s.why.en).not.toMatch(/\b(?:it|this) is (?:safe|genuine|real)\b(?!\.$)/i);
    expect(signs.find((s) => s.id === "none")!.why.en).toContain("does not prove it is safe");
  });
  it("leads from each sign to steps that exist, and every loss of money to 1930", () => {
    const ids = aftermaths.map((a) => a.id);
    for (const s of signs) if (s.done) expect(ids).toContain(s.done);
    for (const a of aftermaths) if (a.id !== "dial") for (const lang of ["en", "hi"] as const) expect(a.steps.map((s) => s[lang]).join()).toContain("1930");
  });
});
