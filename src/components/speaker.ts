import { audioUrl } from "@/lib/audio";
import type { Lang } from "@/lib/types";

const SILENCE = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQQAAAAAAAAA";
/** How long the caller may take to "pick up" while the first line loads. */
const FIRST_WAIT_MS = 3500;
const NEXT_WAIT_MS = 5000;

const wait = (ms: number) => new Promise<null>((resolve) => window.setTimeout(() => resolve(null), ms));

export interface Speaker {
  /** Call inside a tap: phones only allow sound that starts from one. */
  unlock(): void;
  prepare(lineIds: string[]): void;
  /** Resolves when the line is over. "silent" means nothing could be heard. */
  say(lineId: string, text: string): Promise<"spoken" | "silent" | "stopped">;
  stop(): void;
}

/** One caller's voice: our recording when it loads, otherwise the phone's own. */
export function createSpeaker(scenarioId: string, lang: Lang): Speaker {
  const player = new Audio();
  const lines = new Map<string, Promise<string | null>>();
  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
  /** Decided on the first line and then kept, so the caller never changes voice. */
  let source: "recording" | "phone" | null = null;
  let turn = 0;
  let cancel: (() => void) | null = null;

  synth?.getVoices(); // Some browsers only start loading voices when asked.

  function load(lineId: string): Promise<string | null> {
    let line = lines.get(lineId);
    if (!line) {
      line = fetch(audioUrl(scenarioId, lineId, lang))
        .then(async (response) => (response.ok ? URL.createObjectURL(await response.blob()) : null))
        .catch(() => null);
      lines.set(lineId, line);
    }
    return line;
  }

  function playFile(url: string): Promise<boolean> {
    return new Promise((resolve) => {
      player.onended = () => resolve(true);
      player.onerror = () => resolve(false);
      cancel = () => resolve(false);
      player.src = url;
      player.play().catch(() => resolve(false));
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
      let timer = 0;
      const done = (ok: boolean) => {
        window.clearTimeout(timer);
        resolve(ok);
      };
      const next = () => {
        const piece = pieces.shift()?.trim();
        if (!piece) return done(true);
        const speech = new SpeechSynthesisUtterance(piece);
        speech.lang = lang === "hi" ? "hi-IN" : "en-IN";
        if (voice) speech.voice = voice;
        speech.onstart = () => { started = true; };
        speech.onend = next;
        speech.onerror = () => done(false);
        window.clearTimeout(timer);
        // Some browsers never report the end, and that must not freeze the call.
        timer = window.setTimeout(() => { synth.cancel(); done(started); }, 4000 + piece.length * 130);
        synth.speak(speech);
      };
      cancel = () => done(false);
      next();
    });
  }

  function stop() {
    turn += 1;
    player.pause();
    synth?.cancel();
    cancel?.();
    cancel = null;
  }

  return {
    stop,
    unlock() {
      player.src = SILENCE;
      player.play().catch(() => {});
      synth?.speak(new SpeechSynthesisUtterance(" "));
    },
    prepare(lineIds) {
      if (source !== "phone") lineIds.forEach((id) => void load(id));
    },
    async say(lineId, text) {
      stop();
      const mine = turn;
      if (source !== "phone") {
        const url = await Promise.race([load(lineId), wait(source ? NEXT_WAIT_MS : FIRST_WAIT_MS)]);
        if (mine !== turn) return "stopped";
        source ??= url ? "recording" : "phone";
        if (url && await playFile(url)) return mine === turn ? "spoken" : "stopped";
        if (mine !== turn) return "stopped";
      }
      const ok = await speakOnPhone(text);
      if (mine !== turn) return "stopped";
      return ok ? "spoken" : "silent";
    },
  };
}
