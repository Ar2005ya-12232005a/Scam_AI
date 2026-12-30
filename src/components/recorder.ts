import type { Lang } from "@/lib/types";

const RATE = 16000;
const NO_SPEECH_S = 10;
/** Shorter feels quicker, but would cut off people who stop to think. */
const PAUSE_S = 0.9;
const LONGEST_S = 20;
/** Less sound than this is a knock, not a word. */
const SHORTEST_S = 0.12;
/** After this many sounds without words, stop waiting for a reply. */
const MOST_NOISES = 3;
/** Kept from before the first sound, so the first word is whole. */
const LEAD_S = 0.4;

/**
 * Decides when a person starts and stops talking, from how loud each piece of sound is.
 * Every piece is compared with the quietest moments heard so far: that is the room itself,
 * a fan or a road, however loud. So a noisy room is never taken for someone talking.
 */
export function createEar(rate: number) {
  const pieces: Float32Array[] = [];
  const volumes: number[] = [];
  let total = 0;
  let start = -1;
  return {
    hear(piece: Float32Array): "listening" | "done" | "silence" {
      let sum = 0;
      for (const sample of piece) sum += sample * sample;
      const time = piece.length / rate;
      pieces.push(piece);
      volumes.push(Math.sqrt(sum / piece.length));
      total += time;

      // Looked at afresh each time, because a later quiet moment shows what was talking before it.
      const room = [...volumes].sort((a, b) => a - b)[Math.floor(volumes.length / 10)];
      const loud = Math.max(0.004, room * 2.5);
      let run = 0;
      let loudTime = 0;
      let quiet = 0;
      start = -1;
      volumes.forEach((volume, i) => {
        if (volume > loud) {
          run += 1;
          quiet = 0;
          loudTime += time;
          // One loud piece alone is a tap or a click.
          if (run === 2 && start < 0) start = Math.max(0, (i - 1) * time - LEAD_S);
          return;
        }
        run = 0;
        quiet += time;
        if (start < 0) loudTime = 0;
        else if (quiet >= PAUSE_S && loudTime < SHORTEST_S) {
          start = -1;
          loudTime = 0;
        }
      });
      if (start < 0) return total >= NO_SPEECH_S ? "silence" : "listening";
      return quiet >= PAUSE_S || total >= LONGEST_S ? "done" : "listening";
    },
    /** What was said, without the quiet before it. Null when nobody spoke. */
    said(): Float32Array | null {
      if (start < 0) return null;
      const all = new Float32Array(pieces.reduce((length, piece) => length + piece.length, 0));
      let at = 0;
      for (const piece of pieces) { all.set(piece, at); at += piece.length; }
      return all.subarray(Math.floor(start * rate));
    },
  };
}

/** A small mono WAV file, which every speech service can read. */
export function toWav(samples: Float32Array, rate: number, wanted = RATE): ArrayBuffer {
  const step = Math.max(1, rate / wanted);
  const outRate = Math.round(rate / step);
  const count = Math.floor(samples.length / step);
  const view = new DataView(new ArrayBuffer(44 + count * 2));
  const word = (at: number, text: string) => [...text].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF"); view.setUint32(4, 36 + count * 2, true); word(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, outRate, true); view.setUint32(28, outRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  word(36, "data"); view.setUint32(40, count * 2, true);
  for (let i = 0; i < count; i++) {
    const from = Math.floor(i * step);
    const to = Math.max(from + 1, Math.floor((i + 1) * step));
    let sum = 0;
    for (let j = from; j < to; j++) sum += samples[j];
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sum / (to - from))) * 32767, true);
  }
  return view.buffer as ArrayBuffer;
}

// Runs beside the page and passes on the microphone's sound, about 25 pieces a second.
const WORKLET = `registerProcessor("mic", class extends AudioWorkletProcessor {
  constructor() { super(); this.piece = new Float32Array(Math.round(sampleRate / 25)); this.at = 0; }
  process([input]) {
    for (const sample of input[0] ?? []) {
      this.piece[this.at++] = sample;
      if (this.at === this.piece.length) { this.port.postMessage(this.piece.slice()); this.at = 0; }
    }
    return true;
  }
});`;

/**
 * Phones play sound differently while the microphone is on: another loudness, often another
 * speaker. So once a call has it, it stays on until the round is over, and every line sounds alike.
 * Nothing is kept or sent except while a reply is being recorded.
 */
let holding = false;
let held: MediaStream | null = null;
const works = (stream: MediaStream | null) => stream?.getAudioTracks().some((track) => track.readyState === "live" && !track.muted) ?? false;
const stopTracks = (stream: MediaStream | null) => stream?.getTracks().forEach((track) => track.stop());

/** Turns the microphone off at the end of a round. */
export function releaseMicrophone() {
  holding = false;
  stopTracks(held);
  held = null;
}

async function microphone(): Promise<MediaStream> {
  if (held && works(held)) return held;
  stopTracks(held);
  held = null;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  allowed = true;
  if (holding) held = stream;
  return stream;
}

let context: AudioContext | null = null;
let ready: Promise<void> | null = null;
/** Set when recording or our speech service fails, so the browser's own recognition takes over. */
let broken = false;
let allowed = false;
/** True once the microphone has worked here, so listening will not surprise anyone with a question. */
export const isMicrophoneReady = () => allowed && canRecord();

export const canRecord = () =>
  !broken && typeof window !== "undefined" && typeof window.AudioContext === "function" &&
  typeof window.AudioWorkletNode === "function" && typeof navigator.mediaDevices?.getUserMedia === "function";

/** Phones only let sound start inside a tap, so this must run before anything is awaited. */
function wake(): AudioContext {
  if (!context) {
    context = new AudioContext();
    const url = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
    ready = context.audioWorklet.addModule(url);
    ready.catch(() => {}).finally(() => URL.revokeObjectURL(url));
  }
  void context.resume().catch(() => {});
  return context;
}

/** Call in the tap that answers a call. Opens the microphone before the caller talks and keeps it on until `releaseMicrophone`. False = not allowed. */
export async function askForMicrophone(): Promise<boolean> {
  if (!canRecord()) return true;
  try {
    wake();
    holding = true;
    const stream = await microphone();
    if (!holding) stopTracks(stream); // They left while the phone was asking.
    return true;
  } catch {
    holding = false;
    return false;
  }
}

interface Handlers {
  onText: (text: string) => void;
  onFail: (reason: "silence" | "blocked") => void;
}

/** Turns a recording into text. Null when our service cannot, after a second try. */
async function toText(sound: ArrayBuffer, lang: Lang, signal: AbortSignal): Promise<string | null> {
  for (let attempt = 0; attempt < 2 && !signal.aborted; attempt++) {
    if (attempt) await new Promise((resolve) => window.setTimeout(resolve, 400));
    const attemptOnly = new AbortController();
    const stop = () => attemptOnly.abort();
    const timer = window.setTimeout(stop, 8000);
    signal.addEventListener("abort", stop);
    try {
      const response = await fetch(`/api/listen?lang=${lang}`, {
        method: "POST", headers: { "content-type": "audio/wav" }, body: sound, signal: attemptOnly.signal,
      });
      if (response.ok) return ((await response.json()).text as string) ?? "";
    } catch { /* A weak connection: try once more. */ } finally {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", stop);
    }
  }
  return null;
}

/** Records one reply until the person stops talking, then turns it into text. */
export function record(lang: Lang, { onText, onFail }: Handlers): { cancel: () => void; finish: () => void } {
  const sending = new AbortController();
  let over = false;
  let heardAny = false;
  let ear: ReturnType<typeof createEar> | null = null;
  let release = () => {};
  let rate = RATE;
  let timer = 0;
  /** A recording is on its way to become text. */
  let busy = false;
  /** They tapped to say they have finished. */
  let tapped = false;
  let noises = 0;

  const close = () => {
    window.clearTimeout(timer);
    release();
    release = () => {};
  };
  const fail = (reason: "silence" | "blocked") => {
    if (over) return;
    over = true;
    close();
    onFail(reason);
  };
  const giveUp = () => {
    broken = true;
    releaseMicrophone(); // Only one listener may have it on some phones, and theirs is next.
    fail("silence");
  };

  async function send() {
    if (over || busy) return;
    const said = ear?.said() ?? null;
    if (!said) return fail("silence");
    busy = true;
    ear = createEar(rate); // Keeps listening meanwhile, in case that was only a noise.
    if (tapped) close();
    const text = await toText(toWav(said, rate), lang, sending.signal);
    if (over) return;
    if (text === null) return giveUp();
    if (text) {
      over = true;
      close();
      return onText(text);
    }
    // A sound without words, such as a cough or a door. They may still be about to speak.
    busy = false;
    noises += 1;
    if (tapped || noises >= MOST_NOISES) fail("silence");
  }

  async function start(secondTry = false) {
    const audio = wake();
    let stream: MediaStream;
    try {
      stream = await microphone();
    } catch {
      return fail("blocked");
    }
    const stop = () => { if (stream !== held) stopTracks(stream); };
    release = stop;
    if (over || tapped) return close();
    /** No sound at all from the microphone. Some phones need it opened afresh. */
    const noSound = () => {
      if (over || heardAny) return;
      if (document.hidden) return fail("silence"); // They left for another app. The call listens again when they return.
      if (secondTry) return giveUp();
      close();
      stopTracks(stream);
      if (stream === held) held = null;
      void audio.close().catch(() => {});
      if (context === audio) context = null;
      void start(true);
    };
    try {
      await ready;
      await Promise.race([audio.resume(), new Promise((resolve) => window.setTimeout(resolve, 1000))]);
      if (over || tapped) return close();
      rate = audio.sampleRate;
      ear = createEar(rate);
      const source = audio.createMediaStreamSource(stream);
      const node = new AudioWorkletNode(audio, "mic");
      node.port.onmessage = ({ data }) => {
        if (over || !ear) return;
        heardAny = true;
        const now = ear.hear(data);
        if (busy) return;
        if (now === "done") void send();
        else if (now === "silence") fail("silence");
      };
      source.connect(node);
      node.connect(audio.destination); // Silent, but some browsers only run what is connected.
      release = () => {
        node.port.onmessage = null;
        source.disconnect();
        node.disconnect();
        stop();
      };
      timer = window.setTimeout(noSound, 3000);
    } catch {
      noSound();
    }
  }

  void start();
  return {
    cancel: () => {
      over = true;
      sending.abort();
      close();
    },
    finish: () => {
      tapped = true;
      if (!busy) void send();
    },
  };
}
