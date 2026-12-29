import { useEffect, useRef, useState, type FormEvent } from "react";
import { fillers } from "@/lib/audio";
import { findSecret } from "@/lib/secrets";
import type { PathEntry, Step } from "@/lib/types";
import { contactName, hidden, type Message, type RoundProps } from "./contact";
import { Icon } from "./icons";
import { canListen, listen } from "./listen";
import { answerTo, follow, type Answer } from "./reply";
import { startRinging } from "./ringtone";
import { Sheet } from "./Sheet";
import { createSpeaker, type Speaker } from "./speaker";
import { strings } from "./strings";

type Phase = "ringing" | "speaking" | "listening" | "thinking" | "over";

const AGAIN = /\b(?:repeat|say (?:that|it) again|come again|pardon|can'?t hear|didn'?t hear|louder)\b|फिर से (?:बोल|कह|बता)|दोबारा|दुबारा|सुनाई नहीं|क्या कहा/i;
/** After this many silences in a row, offer the keyboard. */
const MAX_SILENCES = 2;
const readingTime = (line: string) => 1500 + line.length * 55;

export function CallScreen({ scenario, lang, onCancel, onEnd, onSecret }: RoundProps & { onCancel: () => void }) {
  const [phase, setPhase] = useState<Phase>("ringing");
  const [seconds, setSeconds] = useState(0);
  const [step, setStep] = useState<Step>(scenario.steps[scenario.start]);
  const [captions, setCaptions] = useState(false);
  const [byHand, setByHand] = useState(false);
  const [typed, setTyped] = useState("");
  const [notice, setNotice] = useState<"micBlocked" | "noVoice" | "typeInstead" | null>(null);
  const [helping, setHelping] = useState(false);
  const talk = useRef<HTMLParagraphElement>(null);
  /** The call runs across timers and callbacks, so its story lives here and not in state. */
  const call = useRef({
    path: [] as PathEntry[], messages: [] as Message[], step, turn: 0, silences: 0, byHand: false,
    stopListening: () => {}, speaker: null as Speaker | null,
  });
  const answered = phase !== "ringing";

  useEffect(() => {
    const now = call.current;
    const speaker = createSpeaker(scenario.id, lang);
    now.speaker = speaker;
    speaker.prepare([scenario.start]);
    const hush = () => { if (document.hidden) speaker.stop(); };
    window.addEventListener("pagehide", hush);
    return () => {
      now.turn += 1;
      now.stopListening();
      speaker.stop();
      window.removeEventListener("pagehide", hush);
    };
  }, [scenario, lang]);

  useEffect(() => {
    if (!answered) return startRinging();
    if (phase === "over") return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [answered, phase]);

  useEffect(() => {
    if (talk.current) talk.current.scrollTop = 0;
  }, [step, captions]);

  async function speak(next: Step, lineId = next.id, line = next.line[lang]) {
    const now = call.current;
    const turn = ++now.turn;
    now.stopListening();
    setPhase("speaking");
    // While they talk, get every possible next line ready, so replies come at once.
    now.speaker?.prepare([...next.choices.map((c) => c.next).filter((id) => id !== "end"), "_hello"]);
    const heard = await now.speaker?.say(lineId, line);
    if (turn !== now.turn) return;
    if (heard === "silent") {
      setCaptions(true);
      setNotice("noVoice");
      await new Promise((resolve) => window.setTimeout(resolve, readingTime(line)));
      if (turn !== now.turn) return;
    }
    hear();
  }

  function hear() {
    const now = call.current;
    const turn = ++now.turn;
    setPhase("listening");
    if (now.byHand) return;
    now.stopListening = listen(lang, {
      onText: (text) => { if (turn === now.turn) void reply(text); },
      onFail: (reason) => {
        if (turn !== now.turn) return;
        if (document.hidden) {
          // They switched to another app: carry on when they come back.
          document.addEventListener("visibilitychange", () => { if (turn === now.turn) hear(); }, { once: true });
          return;
        }
        now.silences += 1;
        if (reason === "blocked") switchToKeyboard("micBlocked");
        else if (now.silences > MAX_SILENCES) switchToKeyboard("typeInstead");
        else void speak(now.step, "_hello", fillers._hello[lang]);
      },
    });
  }

  function switchToKeyboard(why: "micBlocked" | "typeInstead" | null) {
    const now = call.current;
    now.byHand = true;
    now.stopListening();
    setByHand(true);
    if (why) setNotice(why);
  }

  function toggleKeyboard() {
    const now = call.current;
    if (!now.byHand) return switchToKeyboard(null);
    now.byHand = false;
    now.silences = 0;
    setByHand(false);
    setNotice(null);
    if (phase === "listening") hear();
  }

  function transcript(text: string): Message[] {
    const now = call.current;
    return [...now.messages, { from: "caller", text: now.step.line[lang], stepId: now.step.id }, { from: "user", text }];
  }

  async function reply(text: string, understood?: Answer) {
    const now = call.current;
    now.stopListening();
    now.silences = 0;
    setTyped("");
    setHelping(false);
    const secret = findSecret(text, now.step.tactics.includes("data_request"));
    if (secret) {
      now.turn += 1;
      now.speaker?.stop();
      onSecret(now.path, transcript(hidden(secret, lang)), now.step, secret);
      return;
    }
    if (!understood && AGAIN.test(text)) return void speak(now.step);
    const turn = ++now.turn;
    now.speaker?.stop();
    setPhase("thinking");
    const answer = understood ?? await answerTo(scenario, now.step, lang, now.path, text);
    if (turn !== now.turn) return;
    now.messages = transcript(text);
    now.path = [...now.path, { stepId: now.step.id, reply: answer.reply }];
    if (answer.status === "ended") {
      setPhase("over");
      onEnd(now.path, now.messages);
      return;
    }
    now.step = answer.step;
    setStep(answer.step);
    // Calls keep to the written line: it matches the recorded voice, and needs no waiting.
    void speak(answer.step);
  }

  function answer() {
    const now = call.current;
    now.speaker?.unlock();
    if (!canListen()) switchToKeyboard("micBlocked");
    void speak(now.step);
  }

  function hangUp() {
    const now = call.current;
    now.turn += 1;
    now.stopListening();
    now.speaker?.stop();
    navigator.vibrate?.(60);
    setHelping(false);
    setPhase("over");
  }

  function afterCall(kind: "stop" | "verify") {
    const now = call.current;
    onEnd([...now.path, { stepId: now.step.id, reply: kind }], transcript(strings[kind === "stop" ? "stop" : "verify"][lang]));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (typed.trim() && phase !== "thinking") void reply(typed.trim());
  }

  const time = [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, "0")).join(":");
  // "Unknown number · Video call" also says what kind of call it is.
  const kind = scenario.caller[lang].split("·")[1]?.trim();
  const isVideo = scenario.caller.en.includes("Video");

  return (
    <section className={`wa wa-call ${phase}`}>
      <header>
        <h1>{contactName(scenario, lang)}</h1>
        <p>{!answered ? <>{kind} · {strings.practice[lang]}</> : phase === "over" ? strings.callEnded[lang] : <>{strings.practice[lang]} · <time>{time}</time></>}</p>
      </header>
      <span className="wa-face"><Icon name="person" /></span>
      {!answered ? (
        <>
          <p className="wa-privacy">{strings.privacy[lang]}</p>
          <div className="wa-ring">
            <button onClick={onCancel}><span className="wa-no"><Icon name="hangup" /></span>{strings.decline[lang]}</button>
            <button onClick={answer}>
              <span className="wa-yes"><Icon name={isVideo ? "video" : "phone"} /></span>{strings.answer[lang]}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="wa-turn" role="status">{phase === "listening" && !byHand && <><Icon name="mic" />{strings.yourTurn[lang]}</>}</p>
          {captions && <p ref={talk} className="wa-caption" tabIndex={0}>{step.line[lang]}</p>}
          {notice && phase !== "over" && <p className="wa-silent" role="status">{strings[notice][lang]}</p>}
          {byHand && phase !== "over" && (
            <form onSubmit={submit}>
              <button type="button" className="wa-help" onClick={() => setHelping(true)} aria-label={strings.needHelp[lang]}>?</button>
              <div className="wa-field">
                <input value={typed} maxLength={300} autoComplete="off" enterKeyHint="send" onChange={(e) => setTyped(e.target.value)}
                  placeholder={strings.typeReply[lang]} aria-label={strings.typeReply[lang]} />
              </div>
              <button aria-label={strings.send[lang]} disabled={!typed.trim() || phase === "thinking"}><Icon name="send" /></button>
            </form>
          )}
          <footer>
            <button aria-pressed={captions} disabled={phase === "over"} onClick={() => setCaptions(!captions)}><span><Icon name="captions" /></span>{strings.captions[lang]}</button>
            <button aria-pressed={byHand} disabled={phase === "over"} onClick={toggleKeyboard}><span><Icon name="keypad" /></span>{strings.keyboard[lang]}</button>
            <button disabled={phase === "over"} onClick={hangUp}><span className="wa-no"><Icon name="hangup" /></span>{strings.hangUp[lang]}</button>
          </footer>
        </>
      )}
      {helping && (
        <Sheet title={strings.needHelp[lang]} onClose={() => setHelping(false)}>
          <p>{strings.helpHow[lang]}</p>
          {step.choices.map((choice) => (
            <button key={choice.kind} onClick={() => void reply(choice.text[lang], follow(scenario, step, lang, choice.kind))}>{choice.text[lang]}</button>
          ))}
        </Sheet>
      )}
      {phase === "over" && !helping && (
        <Sheet title={strings.afterCall[lang]} onClose={() => {}}>
          <button onClick={() => afterCall("verify")}>{strings.verify[lang]}</button>
          <button onClick={() => afterCall("stop")}>{strings.stop[lang]}</button>
        </Sheet>
      )}
    </section>
  );
}
