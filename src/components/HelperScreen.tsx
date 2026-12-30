import { useEffect, useRef, useState } from "react";
import { findSecret, type SecretKind } from "@/lib/secrets";
import type { Lang, RoundResult, Scenario } from "@/lib/types";
import type { Message } from "./contact";
import { explain, helperUrl, says, type Said } from "./explain";
import { Icon } from "./icons";
import { canListen, listen, notListening } from "./listen";
import { outcome } from "./outcome";
import { askForMicrophone, isMicrophoneReady, releaseMicrophone } from "./recorder";
import { createSpeaker, helperPlayer, type Speaker } from "./speaker";
import { strings } from "./strings";

interface Props {
  scenario: Scenario;
  result: RoundResult;
  messages: Message[];
  secret?: SecretKind | "practice";
  lang: Lang;
  done: number;
  rounds: number;
  onNext: () => void;
  /** Only for whoever is trying it out. */
  onReplay?: () => void;
}

const DONE_ASKING = /^(?:no|nope|nothing|no thanks?|no thank you|that'?s all|नहीं|नही|कुछ नहीं|जी नहीं|बस|नहीं धन्यवाद)[\s.!,।]*$/i;

/** One part of the talk about this very conversation, and the voice for it. */
interface Part { text: string; pass?: string; sound?: Promise<string | null> }
const REVIEW_WAIT_MS = 11000;

/** After each round: a kind voice talks through the conversation they just had, then answers questions. All of it is on the screen too. */
export function HelperScreen({ scenario, result, messages, secret, lang, done, rounds, onNext, onReplay }: Props) {
  const [phase, setPhase] = useState<"speaking" | "listening" | "thinking" | "idle">("speaking");
  const [saying, setSaying] = useState(-1);
  /** One line on the screen at a time: the one she is saying, or the last one she said. */
  const [shown, setShown] = useState(0);
  const [talk, setTalk] = useState<{ question: string; answer: string }[]>([]);
  /** Nothing can be heard on this phone, so all of it has to be readable. */
  const [silent, setSilent] = useState(false);
  const [asked, setAsked] = useState("");
  const [note, setNote] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const live = useRef({ turn: 0, speaker: null as Speaker | null, stopListening: notListening, talk: [] as typeof talk });
  /** Written from the conversation itself. "waiting" until it comes, null when our own words have to do. */
  const [review, setReview] = useState<Part[] | null | "waiting">("waiting");
  const own = explain(scenario, result, secret);
  const kind = secret ? (secret === "practice" ? "gave" : "leaked") : outcome(result);
  const heardMessages = messages.slice(-80).map(({ from, text, stepId }) => ({ from, text: text.slice(0, 500), stepId }));

  async function getReview(): Promise<Part[] | null> {
    try {
      const response = await fetch("/api/review", {
        method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(REVIEW_WAIT_MS),
        body: JSON.stringify({ scenarioId: scenario.id, lang, outcome: kind, messages: heardMessages }),
      });
      return response.ok ? (await response.json()).parts ?? null : null;
    } catch {
      return null;
    }
  }

  /** Says the talk part by part, fetching each voice while the one before it plays. True once all of it was heard. */
  async function sayReview(list: Part[]) {
    const now = live.current;
    const turn = ++now.turn;
    now.stopListening();
    const voiceOf = (part?: Part) => part?.pass ? (part.sound ??= now.speaker?.voice(part.text, part.pass) ?? Promise.resolve(null)) : null;
    let all = true;
    for (const [i, part] of list.entries()) {
      const url = await voiceOf(part) ?? null;
      if (turn !== now.turn) return false;
      setPhase("speaking");
      setSaying(i);
      setShown(i);
      void voiceOf(list[i + 1]);
      if (!url) part.sound = undefined; // So "hear again" can try once more.
      const heard = await now.speaker?.play({ text: part.text, url }).catch(() => "silent");
      if (turn !== now.turn) return false;
      if (heard === "silent") { all = false; setSilent(true); break; }
    }
    setSaying(-1);
    setPhase("idle");
    return all;
  }

  /** Says each part in turn. True once all of it was heard. */
  async function say(list: Said[], mark: boolean) {
    const now = live.current;
    const turn = ++now.turn;
    let all = true;
    now.stopListening();
    setPhase("speaking");
    for (const [i, part] of list.entries()) {
      if (mark) { setSaying(i); setShown(i); }
      const heard = await now.speaker?.play({ text: part.text[lang], url: helperUrl(part.id, lang) }).catch(() => "silent");
      if (turn !== now.turn) return false;
      if (heard === "silent") { all = false; setSilent(true); break; } // The words are on the screen.
    }
    setSaying(-1);
    setPhase("idle");
    return all;
  }

  async function tell() {
    setTalk([]);
    setAsked("");
    setNote("");
    const now = live.current;
    const ready = isMicrophoneReady();
    // On from the start, so that her voice stays the same when it is their turn to ask.
    if (ready) void askForMicrophone();
    let list = review;
    if (list === "waiting") {
      const turn = ++now.turn;
      setPhase("thinking");
      // She speaks at once, so the wait does not feel like something broke.
      const moment = says("lookingBack");
      const [written] = await Promise.all([
        getReview(),
        now.speaker?.play({ text: moment.text[lang], url: helperUrl(moment.id, lang) }).catch(() => "silent"),
      ]);
      if (turn !== now.turn) return;
      list = written;
      setReview(list);
    }
    if (list) {
      // Without her live voice, our recorded words sound far better than the phone reading these.
      const turn = now.turn;
      const [first] = list;
      const url = first?.pass ? await (first.sound ??= now.speaker?.voice(first.text, first.pass) ?? Promise.resolve(null)) : null;
      if (turn !== now.turn) return;
      if (!url) {
        if (first) first.sound = undefined;
        setReview(null);
        list = null;
      }
    }
    const ask = says(ready ? "ask" : "askTap");
    const heard = list ? await sayReview(list) : await say(own, true);
    if (heard && await say([ask], false) && ready) hear();
  }

  function hear() {
    const now = live.current;
    const turn = ++now.turn;
    now.speaker?.stop();
    now.stopListening();
    setNote("");
    setSaying(-1);
    setPhase("listening");
    now.stopListening = listen(lang, {
      onText: (text) => { if (turn === now.turn) void answer(text); },
      onFail: (reason) => {
        if (turn !== now.turn) return;
        setPhase("idle");
        if (reason === "blocked") setNote(strings.helperNoMic[lang]);
      },
    });
  }

  async function answer(question: string) {
    const now = live.current;
    if (DONE_ASKING.test(question.trim())) return void say([says("bye")], false);
    if (findSecret(question, false)) {
      setNote(says("noSecrets").text[lang]);
      return void say([says("noSecrets")], false);
    }
    const turn = ++now.turn;
    setAsked(question);
    window.scrollTo({ top: 0 });
    setPhase("thinking");
    let reply: { answer?: string | null; pass?: string } = {};
    try {
      const response = await fetch("/api/ask", {
        method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          scenarioId: scenario.id, lang, outcome: kind, question, messages: heardMessages,
          stepIds: messages.flatMap((message) => message.stepId ?? []), earlier: now.talk.slice(-2),
        }),
      });
      if (response.ok) reply = await response.json();
    } catch {
      // The helper says sorry below.
    }
    if (turn !== now.turn) return;
    const words = reply.answer;
    const add = (text: string) => {
      setTalk((list) => [...list, { question, answer: text }]);
      setAsked("");
    };
    if (!words) {
      add(says("sorry").text[lang]);
      return void say([says("sorry")], false);
    }
    now.talk = [...now.talk, { question, answer: words }];
    const url = reply.pass ? await now.speaker?.voice(words, reply.pass) ?? null : null;
    if (turn !== now.turn) return;
    add(words);
    setPhase("speaking");
    const heard = await now.speaker?.play({ text: words, url }).catch(() => "silent");
    if (turn !== now.turn) return;
    setPhase("idle");
    if (heard === "spoken") hear();
  }

  function ask() {
    if (phase === "listening") live.current.stopListening.finish();
    else if (canListen()) hear();
    else setNote(strings.helperNoMic[lang]);
  }

  useEffect(() => {
    const now = live.current;
    const speaker = createSpeaker(scenario.id, lang, helperPlayer());
    now.speaker = speaker;
    heading.current?.focus();
    if (secret) navigator.vibrate?.([120, 80, 120]);
    const begin = window.setTimeout(() => void tell(), 300);
    const hush = () => { if (document.hidden) { now.turn += 1; speaker.stop(); now.stopListening(); releaseMicrophone(); setSaying(-1); setPhase("idle"); setReview((was) => (was === "waiting" ? null : was)); } };
    document.addEventListener("visibilitychange", hush);
    return () => {
      window.clearTimeout(begin);
      now.turn += 1;
      now.stopListening();
      releaseMicrophone();
      speaker.dispose?.();
      document.removeEventListener("visibilitychange", hush);
    };
    // One round, told once: the screen is made anew for each.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The question and answer take the place of the explanation, so there is one thing to look at.
  const last = asked ? { question: asked, answer: "" } : talk.at(-1);
  const scam = result.truth === "scam";
  const lines = review === "waiting" ? [] : review?.map((part) => part.text) ?? own.map((part) => part.text[lang]);
  return (
    <section className="page helper simple">
      <div className={`hero ${secret ? "stop" : scam ? "scam" : "good"}`}>
        <Icon name={secret ? "hand" : scam ? "warn" : "check"} />
        <h1 tabIndex={-1} ref={heading}>{strings[secret ? (secret === "practice" ? "gaveCodeTitle" : "secretTitle") : result.truth][lang]}</h1>
      </div>
      <div className="card words">
        <button className="again" onClick={() => void tell()} aria-label={strings.hearAgain[lang]}><Icon name="speaker" /></button>
        <div aria-live="polite">
          {last ? (
            <>
              <p className="you">{last.question}</p>
              <p className={last.answer ? undefined : "wait"}>{last.answer || strings.working[lang]}</p>
            </>
          ) : review === "waiting" ? <p className="wait">{strings.lookingBack[lang]}</p>
            : silent ? lines.map((text, i) => <p key={i} className={i === saying ? "now" : undefined}>{text}</p>)
              : <p key={shown}>{lines[Math.min(shown, lines.length - 1)]}</p>}
        </div>
      </div>
      {note && <p className="status" role="status">{note}</p>}
      <div className="actions">
        <button className="primary" onClick={onNext}>{strings[done < rounds ? "again" : "finishUp"][lang]}</button>
        <button className={`quiet${phase === "listening" ? " hearing" : ""}`} disabled={phase === "thinking"} onClick={ask}>
          <Icon name="mic" />{strings[phase === "listening" ? "speakNow" : "askHelper"][lang]}
        </button>
      </div>
      {secret && secret !== "practice" && <p className="help"><Icon name="phone" />{strings.secretReal[lang]}</p>}
      {onReplay && <button className="quiet" onClick={onReplay}>{strings.seeTalk[lang]}</button>}
    </section>
  );
}
