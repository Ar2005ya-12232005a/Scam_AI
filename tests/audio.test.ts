import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { audioUrl, fillers } from "@/lib/audio";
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
});
