import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allSaid, helperUrl } from "@/components/explain";
import { audioUrl, fillers, openingUrl, pause, voices } from "@/lib/audio";
import type { Text } from "@/lib/types";
import { scenarios } from "@/scenarios";

/** What each recording says. If you change a caller's line, record it again and update this list. */
const recorded: Record<string, string> = JSON.parse(readFileSync("public/audio/lines.json", "utf8"));

describe("caller recordings", () => {
  const calls = scenarios.filter((s) => s.channel === "call");
  const lines = calls.flatMap((s) => [...Object.values(s.steps).map((step): [string, Text] => [step.id, step.line]), ...Object.entries(fillers)]
    .flatMap(([id, line]) => (["en", "hi"] as const).map((lang) => ({ url: audioUrl(s.id, id, lang), text: line[lang] }))));

  it("exist for every line in both languages, and say the current words", () => {
    expect(lines.filter(({ url }) => !existsSync("public" + url)).map(({ url }) => url)).toEqual([]);
    expect(lines.filter(({ url, text }) => recorded[url] !== text).map(({ url }) => url)).toEqual([]);
  });

  it("let every live voice open every call, so a voice never reveals who is real", () => {
    const openings: Record<string, string> = JSON.parse(readFileSync("public/audio/openings/lines.json", "utf8"));
    const first = [...calls.map((s): [string, Text] => [s.id, s.steps[s.start].line]), ...Object.entries({ ...fillers, _pause: pause })];
    for (const voice of voices) for (const [id, line] of first) for (const lang of ["en", "hi"] as const) {
      expect(existsSync("public" + openingUrl(voice, id, lang)), `${voice} ${id} ${lang}`).toBe(true);
      expect(openings[`${voice}/${id}.${lang}.mp3`]).toBe(line[lang]);
    }
  });

  it("cover everything the helper says after a round", () => {
    const helper: Record<string, string> = JSON.parse(readFileSync("public/audio/helper/lines.json", "utf8"));
    for (const { id, text } of allSaid()) for (const lang of ["en", "hi"] as const) {
      expect(existsSync("public" + helperUrl(id, lang)), `${id} ${lang}`).toBe(true);
      expect(helper[`${id}.${lang}.mp3`], `${id} ${lang}`).toBe(text[lang]);
    }
  });
});
