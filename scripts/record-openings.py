"""Records with Cartesia each live caller's first line and fillers, in every voice,
and everything the helper says after a round.

Run it after changing a caller's first line or the helper's words. Needs Node 22.18 or newer, and
CARTESIA_API_KEY in .env.local. Only new or changed lines are recorded.

  python -X utf8 scripts/record-openings.py
"""
import json
import pathlib
import re
import subprocess
import urllib.request

ROOT = pathlib.Path(__file__).parent.parent
OUT = ROOT / "public" / "audio" / "openings"
HELPER = ROOT / "public" / "audio" / "helper"

READ_LINES = """
import { readdirSync } from "node:fs";
const { fillers, pause } = await import("./src/lib/audio.ts");
const lines = Object.entries({ ...fillers, _pause: pause });
for (const file of readdirSync("src/scenarios").filter((f) => f !== "index.ts"))
  for (const s of Object.values(await import("./src/scenarios/" + file)))
    if (s?.channel === "call") lines.push([s.id, s.steps[s.start].line]);
console.log(JSON.stringify(lines));
"""

# The app's own list, so the two can never differ. The hook finds files the way the app does.
READ_HELPER = """
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import { existsSync } from "node:fs";
registerHooks({ resolve(name, context, next) {
  const path = name.startsWith("@/") ? new URL("src/" + name.slice(2), pathToFileURL(process.cwd() + "/")).href
    : name.startsWith(".") && context.parentURL ? new URL(name, context.parentURL).href : null;
  if (!path) return next(name, context);
  const file = [path, path + ".ts", path + "/index.ts"].find((f) => /[.]ts$/.test(f) && existsSync(new URL(f)));
  return next(file ?? path, context);
} });
const { allSaid } = await import("./src/components/explain.ts");
console.log(JSON.stringify(allSaid().map(({ id, text }) => [id, text])));
"""


def read(script):
    return json.loads(subprocess.run(["node", "--input-type=module", "-e", script], cwd=ROOT, check=True, capture_output=True, encoding="utf8").stdout)


key = re.search(r"^CARTESIA_API_KEY=[\"']?([^\"'\s]+)", (ROOT / ".env.local").read_text("utf-8-sig"), re.M).group(1)
voices = dict(re.findall(r'^  (\w+): "([0-9a-f-]{36})"', (ROOT / "src/lib/ai/voice.ts").read_text("utf8"), re.M))
lines = read(READ_LINES)
helper_id = re.search(r'HELPER_ID = "([0-9a-f-]{36})"', (ROOT / "src/lib/ai/voice.ts").read_text("utf8")).group(1)


def record(folder, wanted):
    """Makes the missing or changed files. `wanted` maps a file name to its voice, language and words."""
    listed = folder / "lines.json"
    done = json.loads(listed.read_text("utf8")) if listed.exists() else {}
    for name, (voice_id, lang, text) in wanted.items():
        target = folder / name
        if done.get(name) == text and target.exists():
            continue
        body = {"model_id": "sonic-3.6", "voice": voice_id, "locale": f"{lang}-IN", "transcript": text,
                "output_format": {"container": "mp3", "sample_rate": 24000, "bit_rate": 64000}}
        request = urllib.request.Request("https://api.cartesia.ai/tts/bytes", json.dumps(body).encode(),
            {"Authorization": f"Bearer {key}", "Cartesia-Version": "2026-08-14", "Content-Type": "application/json", "User-Agent": "voice-recorder"})
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(urllib.request.urlopen(request, timeout=40).read())
        done[name] = text
        listed.write_text(json.dumps(done, ensure_ascii=False, indent=2) + "\n", "utf8", newline="\n")
        print("recorded", name, flush=True)
    listed.write_text(json.dumps({name: text for name, (_, _, text) in wanted.items()}, ensure_ascii=False, indent=2) + "\n", "utf8", newline="\n")


record(OUT, {f"{voice}/{line_id}.{lang}.mp3": (voice_id, lang, text)
             for voice, voice_id in voices.items() for line_id, line in lines for lang, text in line.items()})
record(HELPER, {f"{line_id}.{lang}.mp3": (helper_id, lang, text)
                for line_id, line in read(READ_HELPER) for lang, text in line.items()})
