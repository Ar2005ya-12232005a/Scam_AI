import type { Lang } from "@/lib/types";
import { canRecord, record } from "./recorder";

/** The part of the browser's speech recognition we use. TypeScript does not include it. */
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start(): void;
  abort(): void;
}

function recognition(): (new () => Recognition) | undefined {
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export const canListen = () => canRecord() || (typeof window !== "undefined" && recognition() !== undefined);

interface Handlers {
  /** Everything heard so far, while the person is still talking. */
  onHearing?: (text: string) => void;
  onText: (text: string) => void;
  /** silence = nothing was said. blocked = no microphone or no speech service. */
  onFail: (reason: "silence" | "blocked") => void;
}

/** Call it to cancel, or `finish` to use what was heard so far. */
export type Listening = (() => void) & { finish: () => void };
export const notListening: Listening = Object.assign(() => {}, { finish: () => {} });

/**
 * Listens to one reply and ends by itself when the person stops talking. We record it
 * ourselves, because the browser's own recognition often hears nothing on phones after
 * a page has played sound. That one is the backup.
 */
export function listen(lang: Lang, handlers: Handlers): Listening {
  if (!canRecord()) return recognise(lang, handlers);
  const { cancel, finish } = record(lang, handlers);
  return Object.assign(cancel, { finish });
}

function recognise(lang: Lang, { onHearing, onText, onFail }: Handlers): Listening {
  const Recogniser = recognition();
  let finished = false;
  let heard = "";
  let error = "";
  let timer = 0;
  const finish = () => {
    if (finished) return;
    finished = true;
    window.clearTimeout(timer);
    if (heard) onText(heard);
    else onFail(error === "" || error === "no-speech" || error === "aborted" ? "silence" : "blocked");
  };
  let session: Recognition;
  try {
    if (!Recogniser) throw new Error("missing");
    session = new Recogniser();
  } catch {
    error = "missing";
    window.setTimeout(finish);
    return Object.assign(() => { finished = true; }, { finish });
  }
  session.lang = lang === "hi" ? "hi-IN" : "en-IN";
  session.interimResults = true;
  session.continuous = false;
  session.onresult = (event) => {
    if (finished) return;
    heard = Array.from(event.results, (result) => result[0].transcript).join(" ").trim();
    onHearing?.(heard);
  };
  // Words heard before an error still count as their reply.
  session.onerror = (event) => { error = event.error; finish(); };
  session.onend = finish;
  const cancel = () => {
    finished = true;
    window.clearTimeout(timer);
    try { session.abort(); } catch { /* Already closed by the browser. */ }
  };
  try {
    timer = window.setTimeout(() => {
      error = "timeout";
      finish();
      cancel();
    }, 45000);
    session.start();
  } catch {
    error = "failed";
    window.setTimeout(finish);
  }
  return Object.assign(cancel, { finish: () => { finish(); cancel(); } });
}
