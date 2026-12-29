"""Records each live caller's first line and fillers with Cartesia, in every voice.

Run it after changing a caller's first line. Needs Node 22.18 or newer, and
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
LIST = OUT / "lines.json"

READ_LINES = """
import { readdirSync } from "node:fs";
const { fillers, pause } = await import("./src/lib/audio.ts");
const lines = Object.entries({ ...fillers, _pause: pause });
for (const file of readdirSync("src/scenarios").filter((f) => f !== "index.ts"))
  for (const s of Object.values(await import("./src/scenarios/" + file)))
    if (s?.channel === "call") lines.push([s.id, s.steps[s.start].line]);
console.log(JSON.stringify(lines));
"""

key = re.search(r"^CARTESIA_API_KEY=[\"']?([^\"'\s]+)", (ROOT / ".env.local").read_text("utf-8-sig"), re.M).group(1)
voices = dict(re.findall(r'^  (\w+): "([0-9a-f-]{36})"', (ROOT / "src/lib/ai/voice.ts").read_text("utf8"), re.M))
lines = json.loads(subprocess.run(["node", "--input-type=module", "-e", READ_LINES], cwd=ROOT, check=True, capture_output=True, encoding="utf8").stdout)
done = json.loads(LIST.read_text("utf8")) if LIST.exists() else {}
current = {}

for voice, voice_id in voices.items():
    for line_id, line in lines:
        for lang, text in line.items():
            name = f"{voice}/{line_id}.{lang}.mp3"
            current[name] = text
            target = OUT / name
            if done.get(name) == text and target.exists():
                continue
            body = {"model_id": "sonic-3.6", "voice": voice_id, "locale": f"{lang}-IN", "transcript": text,
                    "output_format": {"container": "mp3", "sample_rate": 24000, "bit_rate": 64000}}
            request = urllib.request.Request("https://api.cartesia.ai/tts/bytes", json.dumps(body).encode(),
                {"Authorization": f"Bearer {key}", "Cartesia-Version": "2026-08-14", "Content-Type": "application/json", "User-Agent": "voice-recorder"})
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(urllib.request.urlopen(request, timeout=40).read())
            print("recorded", name)

LIST.write_text(json.dumps(current, ensure_ascii=False, indent=2) + "\n", "utf8", newline="\n")
