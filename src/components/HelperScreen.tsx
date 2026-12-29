import { useEffect, useRef, useState } from "react";
import { findSecret, type SecretKind } from "@/lib/secrets";
import type { Lang, RoundResult, Scenario } from "@/lib/types";
import type { Message } from "./contact";
import { explain, helperUrl, says, type Said } from "./explain";
import { Icon } from "./icons";
import { canListen, listen, notListening } from "./listen";
import { outcome } from "./outcome";
import { isMicrophoneReady } from "./recorder";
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
  onReplay: () => void;
}

const DONE_ASKING = /^(?:no|nope|nothing|no thanks?|no thank you|that'?s all|नहीं|नही|कुछ नहीं|जी नहीं|बस|नहीं धन्यवाद)[\s.!,।]*$/i;

/** After each round: a kind voice says what happened, then answers questions. All of it is on the screen too. */
export function HelperScreen({ scenario, result, messages, secret, lang, done, rounds, onNext, onReplay }: Props) {
  const [phase, setPhase] = useState<"speaking" | "listening" | "thinking" | "idle">("speaking");
  const [saying, setSaying] = useState(-1);
  const [talk, setTalk] = useState<{ question: string; answer: string }[]>([]);
  const [asked, setAsked] = useState("");
  const [note, setNote] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const live = useRef({ turn: 0, speaker: null as Speaker | null, stopListening: notListening, talk: [] as typeof talk });
  const parts = explain(scenario, result, secret);

  /** Says each part in turn. True once all of it was heard. */
  async function say(list: Said[], mark: boolean) {
    const now = live.current;
    const turn = ++now.turn;
    let all = true;
    now.stopListening();
    setPhase("speaking");
    for (const [i, part] of list.entries()) {
      if (mark) setSaying(i);
      const heard = await now.speaker?.play({ text: part.text[lang], url: helperUrl(part.id, lang) }).catch(() => "silent");
      if (turn !== now.turn) return false;
      if (heard === "silent") { all = false; break; } // No sound on this phone: the words are on the screen.
    }
    setSaying(-1);
    setPhase("idle");
    return all;
  }

  async function tell() {
    setTalk([]);
    setAsked("");
    setNote("");
    const ready = isMicrophoneReady();
    if (await say([...parts, says(ready ? "ask" : "askTap")], true) && ready) hear();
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
          scenarioId: scenario.id, lang, outcome: secret ? (secret === "practice" ? "gave" : "leaked") : outcome(result), question,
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
    const hush = () => { if (document.hidden) { now.turn += 1; speaker.stop(); now.stopListening(); setSaying(-1); setPhase("idle"); } };
    document.addEventListener("visibilitychange", hush);
    return () => {
      window.clearTimeout(begin);
      now.turn += 1;
      now.stopListening();
      speaker.dispose?.();
      document.removeEventListener("visibilitychange", hush);
    };
    // One round, told once: the screen is made anew for each.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The question and answer take the place of the explanation, so there is one thing to look at.
  const last = asked ? { question: asked, answer: "" } : talk.at(-1);
  const scam = result.truth === "scam";
  return (
    <section className="page helper">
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
          ) : parts.map((part, i) => <p key={part.id} className={i === saying ? "now" : undefined}>{part.text[lang]}</p>)}
        </div>
      </div>
      {note && <p className="status" role="status">{note}</p>}
      <div className="actions">
        <button className={`secondary${phase === "listening" ? " hearing" : ""}`} disabled={phase === "thinking"} onClick={ask}>
          <Icon name="mic" />{strings[phase === "listening" ? "speakNow" : "askHelper"][lang]}
        </button>
        <button className="primary" onClick={onNext}>{strings[done < rounds ? "again" : "finishUp"][lang]}</button>
      </div>
      <p className="count">{strings.doneOf[lang].replace("{n}", String(done)).replace("{all}", String(rounds))}</p>
      <button className="quiet" onClick={onReplay}>{strings.seeTalk[lang]}</button>
      <p className="help"><Icon name="phone" />{strings[secret ? "secretReal" : "help"][lang]}</p>
    </section>
  );
}
