"""Records the callers' lines with Kokoro, a free voice model. No key, runs on your computer.

Run it after changing a caller's words in src/scenarios. Only new or changed lines are recorded.

  pip install kokoro-onnx soundfile        (and install ffmpeg)
  Download kokoro-v1.0.onnx and voices-v1.0.bin next to this file, but do not commit them:
  https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
  python -X utf8 scripts/record-voices.py  (needs Node 22.18 or newer)
"""
import json
import pathlib
import subprocess

import soundfile
from kokoro_onnx import Kokoro

HERE = pathlib.Path(__file__).parent
AUDIO = HERE.parent / "public" / "audio"
LIST = AUDIO / "lines.json"

# One voice for every caller, so it never reveals who is real before the replay.
VOICE = {"hi": "hm_omega", "en": "am_michael"}
# English words inside Hindi lines must be spelled in Hindi, or they are misread.
SAY = {"SIM": "सिम", "OTP": "ओटीपी"}

READ_LINES = """
import { readdirSync } from "node:fs";
const { fillers } = await import("./src/lib/audio.ts");
const lines = [];
for (const file of readdirSync("src/scenarios").filter((f) => f !== "index.ts")) {
  for (const s of Object.values(await import("./src/scenarios/" + file))) {
    if (s?.channel !== "call") continue;
    for (const [id, line] of [...Object.values(s.steps).map((x) => [x.id, x.line]), ...Object.entries(fillers)])
      for (const lang of ["en", "hi"]) lines.push([s.id, id, lang, line[lang]]);
  }
}
console.log(JSON.stringify(lines));
"""

lines = json.loads(subprocess.run(["node", "--input-type=module", "-e", READ_LINES], cwd=HERE.parent, check=True, capture_output=True, encoding="utf8").stdout)
done = json.loads(LIST.read_text("utf8")) if LIST.exists() else {}
kokoro = Kokoro(str(HERE / "kokoro-v1.0.onnx"), str(HERE / "voices-v1.0.bin"))

for scenario, step, lang, text in lines:
    url = f"/audio/{scenario}/{step}.{lang}.mp3"
    target = AUDIO / scenario / f"{step}.{lang}.mp3"
    if done.get(url) == text and target.exists():
        continue
    words = text
    if lang == "hi":
        for written, spoken in SAY.items():
            words = words.replace(written, spoken)
    sounds = kokoro.tokenizer.phonemize(words, "hi" if lang == "hi" else "en-us")
    if "(" in sounds:
        raise SystemExit(f"Add the English word in this line to SAY: {text}")
    samples, rate = kokoro.create(sounds, voice=VOICE[lang], is_phonemes=True)
    target.parent.mkdir(parents=True, exist_ok=True)
    wav = target.with_suffix(".wav")
    soundfile.write(wav, samples, rate)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-af", "loudnorm=I=-17:TP=-1.5", "-ar", "24000", "-ac", "1", "-b:a", "48k", target], check=True)
    wav.unlink()
    done[url] = text
    print("recorded", url)

current = {f"/audio/{s}/{i}.{l}.mp3": t for s, i, l, t in lines}
LIST.write_text(json.dumps({u: done[u] for u in current}, ensure_ascii=False, indent=2) + "\n", "utf8", newline="\n")
