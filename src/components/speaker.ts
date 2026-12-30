import { audioUrl, openingUrl, voices } from "@/lib/audio";
import type { Lang, Step } from "@/lib/types";
import { levelled } from "./level";
import { toWav } from "./recorder";

const SILENCE = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQQAAAAAAAAA";
/** How long the caller may take to "pick up" while the first line loads. */
const FIRST_WAIT_MS = 3500;
const NEXT_WAIT_MS = 5000;

const wait = (ms: number) => new Promise<null>((resolve) => window.setTimeout(() => resolve(null), ms));

const RATE = 24000;
/** Every line at the same loudness, whichever voice or recording it is. The sound as it came, if that fails. */
async function evenly(blob: Blob): Promise<Blob> {
  try {
    const decoder = new OfflineAudioContext(1, 1, RATE);
    const sound = await decoder.decodeAudioData(await blob.arrayBuffer());
    return new Blob([toWav(levelled(sound.getChannelData(0), RATE), RATE, RATE)], { type: "audio/wav" });
  } catch {
    return blob;
  }
}

/** Words ready to be said. With no url, the phone's own voice reads them. */
export interface Sound {
  text: string;
  url: string | null;
}

export interface Speaker {
  /** Call inside a tap: phones only allow sound that starts from one. */
  unlock(): void;
  /** Gets the first line ready while the phone rings. */
  prepare(first: Step): void;
  /** Gets a step ready to say: live in these words, or else as written in the script. */
  find(step: Step, words: string, pass?: string): Promise<Sound>;
  filler(id: "_hello" | "_pause", text: string): Promise<Sound>;
  isLive(): boolean;
  /** Resolves when the line is over. "silent" means nothing could be heard. */
  play(sound: Sound): Promise<"spoken" | "silent" | "stopped">;
  /** Makes the helper's voice say an answer our server wrote. Null when it cannot. */
  voice(words: string, pass: string): Promise<string | null>;
  stop(): void;
  dispose?(): void;
}

let helper: HTMLAudioElement | null = null;
/** One player for the helper, kept because phones only let a player speak by itself once a tap has used it. */
export const helperPlayer = () => (helper ??= new Audio());
/** Call inside a tap, before the round that the helper will talk about. */
export function unlockHelper() {
  const player = helperPlayer();
  player.src = SILENCE;
  player.play().catch(() => {});
}

/**
 * One caller. Live, they answer in whatever words they are given. If that is off or
 * breaks, they carry on with our recordings of the script, then the phone's voice.
 */
export function createSpeaker(scenarioId: string, lang: Lang, player = new Audio()): Speaker {
  const files = new Map<string, Promise<string | null>>();
  const urls = new Set<string>();
  let disposed = false;
  const voice = voices[Math.floor(Math.random() * voices.length)];
  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
  /** Decided on the first line. It only ever steps down, when a voice stops working. */
  let source: "live" | "recording" | "phone" | null = null;
  let firstLine: Promise<string | null> | null = null;
  let turn = 0;
  let cancel: (() => void) | null = null;

  synth?.getVoices(); // Some browsers only start loading voices when asked.

  function load(url: string, init?: RequestInit): Promise<string | null> {
    return fetch(url, init)
      .then(async (response) => {
        if (!response.ok) return null;
        const blob = await evenly(await response.blob());
        if (disposed) return null;
        const url = URL.createObjectURL(blob);
        urls.add(url);
        return url;
      })
      .catch(() => null);
  }

  function file(url: string): Promise<string | null> {
    let loading = files.get(url);
    if (!loading) {
      loading = load(url);
      files.set(url, loading);
    }
    return loading;
  }

  const say = (line: string, voice: string, pass: string) =>
    load("/api/voice", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ line, lang, voice, pass }) });

  /** The first line, made live like all the others so that they sound alike. Null when the live voice is off. */
  function liveFirst(step: Step): Promise<string | null> {
    firstLine ??= fetch(`/api/voice?scenario=${scenarioId}&lang=${lang}`)
      .then(async (response) => {
        const { ready, pass } = response.ok ? await response.json() : {};
        return ready && pass ? say(step.line[lang], voice, pass) : null;
      })
      .catch(() => null);
    return firstLine;
  }

  async function opening(step: Step): Promise<Sound> {
    const text = step.line[lang];
    let late = false;
    let url = await Promise.race([liveFirst(step), wait(FIRST_WAIT_MS).then(() => { late = true; return null; })]);
    // Slow is not broken: the same voice said this line for us before, and can go on live after it.
    if (!url && late) url = await Promise.race([file(openingUrl(voice, scenarioId, lang)), wait(FIRST_WAIT_MS)]);
    if (url) source = "live";
    return url ? { text, url } : recording(step);
  }

  async function recording(step: Step): Promise<Sound> {
    const text = step.line[lang];
    if (source === "phone") return { text, url: null };
    const url = await Promise.race([file(audioUrl(scenarioId, step.id, lang)), wait(NEXT_WAIT_MS)]);
    source = url ? "recording" : "phone";
    return { text, url };
  }

  function playFile(url: string): Promise<boolean> {
    return new Promise((resolve) => {
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        player.onended = player.onerror = null;
        resolve(ok);
      };
      const timer = window.setTimeout(() => { player.pause(); done(false); }, 45000);
      player.onended = () => done(true);
      player.onerror = () => done(false);
      cancel = () => done(false);
      player.src = url;
      player.play().catch(() => done(false));
    });
  }

  function speakOnPhone(text: string): Promise<boolean> {
    return new Promise((resolve) => {
      if (!synth) return resolve(false);
      const voices = synth.getVoices();
      const wanted = lang === "hi" ? "hi" : "en";
      const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(wanted));
      if (voices.length > 0 && matching.length === 0) return resolve(false);
      const voice = matching.find((v) => /[-_]in$/i.test(v.lang)) ?? matching[0];
      // Short pieces: some browsers cut long speech off after about 15 seconds.
      const pieces = text.match(/[^.!?।]+[.!?।]*/g) ?? [text];
      let started = false;
      let finished = false;
      let timer = 0;
      const done = (ok: boolean) => {
        finished = true;
        window.clearTimeout(timer);
        resolve(ok);
      };
      const next = () => {
        if (finished) return;
        const piece = pieces.shift()?.trim();
        if (!piece) return done(true);
        const speech = new SpeechSynthesisUtterance(piece);
        speech.lang = lang === "hi" ? "hi-IN" : "en-IN";
        if (voice) speech.voice = voice;
        speech.onstart = () => { started = true; };
        // Ending without ever starting means nothing was heard.
        speech.onend = () => (started ? next() : done(false));
        speech.onerror = () => done(false);
        window.clearTimeout(timer);
        // Some browsers never report the end, and that must not freeze the call.
        timer = window.setTimeout(() => { done(started); synth.cancel(); }, 4000 + piece.length * 130);
        synth.speak(speech);
      };
      cancel = () => done(false);
      next();
    });
  }

  function stop() {
    turn += 1;
    player.pause();
    cancel?.();
    cancel = null;
    synth?.cancel();
  }

  return {
    stop,
    dispose() {
      disposed = true;
      stop();
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
      files.clear();
    },
    unlock() {
      player.src = SILENCE;
      player.play().catch(() => {});
      synth?.speak(new SpeechSynthesisUtterance(" "));
    },
    isLive: () => source === "live",
    prepare(first) {
      void file(openingUrl(voice, scenarioId, lang));
      void liveFirst(first).then((url) => {
        if (!url) return void file(audioUrl(scenarioId, first.id, lang));
        for (const id of ["_hello", "_pause"]) void file(openingUrl(voice, id, lang));
      });
    },
    voice: (words, pass) => Promise.race([say(words, "helper", pass), wait(NEXT_WAIT_MS)]),
    async find(step, words, pass) {
      if (source === null) return opening(step);
      if (source === "live" && pass) {
        const url = await Promise.race([say(words, voice, pass), wait(NEXT_WAIT_MS)]);
        if (url) return { text: words, url };
      }
      // The phone can read any words, but our recordings only have the script.
      return source === "phone" ? { text: words, url: null } : recording(step);
    },
    async filler(id, text) {
      if (source === "phone") return { text, url: null };
      const url = source === "live" ? openingUrl(voice, id, lang) : audioUrl(scenarioId, id, lang);
      return { text, url: await Promise.race([file(url), wait(NEXT_WAIT_MS)]) };
    },
    async play({ text, url }) {
      stop();
      const mine = turn;
      // Our own recordings come through `file`, which brings them to the one loudness.
      const sound = url?.startsWith("/") ? await Promise.race([file(url), wait(NEXT_WAIT_MS)]) ?? url : url;
      if (mine !== turn) return "stopped";
      const ok = (sound !== null && await playFile(sound)) || (mine === turn && await speakOnPhone(text));
      if (mine !== turn) return "stopped";
      return ok ? "spoken" : "silent";
    },
  };
}
