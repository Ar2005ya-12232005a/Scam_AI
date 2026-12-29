import type { Lang } from "@/lib/types";

const RATE = 16000;
const NO_SPEECH_S = 8;
/** Shorter feels quicker, but would cut off people who stop to think. */
const PAUSE_S = 0.9;
const LONGEST_S = 20;
/** Kept from before the first sound, so the first word is whole. */
const LEAD_S = 0.4;

/** Decides when a person starts and stops talking, from how loud each piece of sound is. */
export function createEar(rate: number) {
  const pieces: Float32Array[] = [];
  let floor = 0.002;
  let total = 0;
  let run = 0;
  let loudTime = 0;
  let quiet = 0;
  let start = -1;
  return {
    hear(piece: Float32Array): "listening" | "done" | "silence" {
      let sum = 0;
      for (const sample of piece) sum += sample * sample;
      const volume = Math.sqrt(sum / piece.length);
      const time = piece.length / rate;
      const loud = volume > Math.max(0.004, floor * 3);
      // The room's own noise: falls at once, rises slowly, so a fan does not count as talking for long.
      floor = Math.max(0.0005, Math.min(volume, floor * 1.4 ** time));
      pieces.push(piece);
      total += time;
      if (loud) {
        run += 1;
        quiet = 0;
        loudTime += time;
        // One loud piece alone is a tap or a click.
        if (run === 2 && start < 0) start = Math.max(0, total - 2 * time - LEAD_S);
      } else {
        run = 0;
        quiet += time;
      }
      if (start < 0) {
        loudTime = loud ? loudTime : 0;
        return total >= NO_SPEECH_S ? "silence" : "listening";
      }
      if (quiet >= PAUSE_S) {
        if (loudTime >= 0.12) return "done";
        start = -1;
        loudTime = 0;
      }
      return total >= LONGEST_S ? "done" : "listening";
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

/** Records one reply until the person stops talking, then turns it into text. */
export function record(lang: Lang, { onText, onFail }: Handlers): { cancel: () => void; finish: () => void } {
  const sending = new AbortController();
  let over = false;
  let heardAny = false;
  let ear: ReturnType<typeof createEar> | null = null;
  let release = () => {};
  let rate = RATE;
  let timer = 0;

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
    fail("silence");
  };

  let sent = false;
  async function finish() {
    if (over || sent) return;
    sent = true;
    const said = ear?.said() ?? null;
    close();
    if (!said) return fail("silence");
    try {
      const giveUpAt = window.setTimeout(() => sending.abort(), 8000);
      const response = await fetch(`/api/listen?lang=${lang}`, {
        method: "POST", headers: { "content-type": "audio/wav" }, body: toWav(said, rate), signal: sending.signal,
      }).finally(() => window.clearTimeout(giveUpAt));
      if (over) return;
      if (!response.ok) return giveUp();
      const { text } = await response.json();
      if (over) return;
      if (!text) return fail("silence");
      over = true;
      onText(text);
    } catch {
      giveUp();
    }
  }

  async function start() {
    const audio = wake();
    let stream: MediaStream;
    try {
      stream = await microphone();
    } catch {
      return fail("blocked");
    }
    const stop = () => { if (stream !== held) stopTracks(stream); };
    release = stop;
    if (over || sent) return close();
    try {
      await ready;
      await Promise.race([audio.resume(), new Promise((resolve) => window.setTimeout(resolve, 1000))]);
      if (over || sent) return close();
      rate = audio.sampleRate;
      ear = createEar(rate);
      const source = audio.createMediaStreamSource(stream);
      const node = new AudioWorkletNode(audio, "mic");
      node.port.onmessage = ({ data }) => {
        if (over || sent || !ear) return;
        heardAny = true;
        const now = ear.hear(data);
        if (now === "done") void finish();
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
      // No sound at all from the microphone means recording does not work here.
      timer = window.setTimeout(() => { if (!heardAny && !document.hidden) giveUp(); }, 3000);
    } catch {
      giveUp();
    }
  }

  void start();
  return {
    cancel: () => {
      over = true;
      sending.abort();
      close();
    },
    finish: () => void finish(),
  };
}
