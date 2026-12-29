import { useEffect, useRef, useState, type FormEvent } from "react";
import { findSecret, saysCode } from "@/lib/secrets";
import type { Lang, PathEntry, Step } from "@/lib/types";
import { contactName, hidden, type Message, type RoundProps } from "./contact";
import { Icon } from "./icons";
import { canListen, listen, notListening } from "./listen";
import { asksForCode, makeCode, PracticeSms } from "./PracticeSms";
import { answerTo, follow, type Answer } from "./reply";
import { Sheet } from "./Sheet";
import { strings } from "./strings";
import "./chat.css";

const clock = (lang: Lang) =>
  new Date().toLocaleTimeString(lang === "hi" ? "hi-IN" : "en-IN", { hour: "numeric", minute: "2-digit" });

/** Roughly how long a person takes to read, then type an answer. */
const typingTime = (line: string) => Math.min(3200, 900 + line.length * 16);
const pause = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export function ChatScreen({ scenario, lang, onEnd, onSecret }: RoundProps) {
  const [step, setStep] = useState<Step>(scenario.steps[scenario.start]);
  const [path, setPath] = useState<PathEntry[]>([]);
  const [messages, setMessages] = useState<Message[]>(() => [{ from: "caller", text: step.line[lang], stepId: step.id, time: clock(lang) }]);
  const [stays, setStays] = useState(0);
  const [code] = useState(makeCode);
  const [sms, setSms] = useState(false);
  const [typed, setTyped] = useState("");
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dictating, setDictating] = useState(false);
  const [sheet, setSheet] = useState<"help" | "leave" | null>(null);
  const thread = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const live = useRef({ round: 0, stopListening: notListening });

  useEffect(() => {
    const active = live.current;
    const view = window.visualViewport;
    const resize = () => {
      // Pinch-zoom also shrinks the visual viewport, but must not squash the chat.
      if (!view || !panel.current || view.scale > 1.01) return;
      const height = view.height + "px";
      panel.current.style.top = view.offsetTop + "px";
      if (panel.current.style.height === height) return;
      panel.current.style.height = height;
      // Keep the newest message in sight when the keyboard opens.
      if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
    };
    resize();
    view?.addEventListener("resize", resize);
    view?.addEventListener("scroll", resize);
    return () => {
      active.round += 1;
      active.stopListening();
      view?.removeEventListener("resize", resize);
      view?.removeEventListener("scroll", resize);
    };
  }, []);

  useEffect(() => {
    const list = thread.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, typing]);

  function leave(kind: "stop" | "verify") {
    live.current.round += 1;
    onEnd([...path, { stepId: step.id, reply: kind }], [...messages, { from: "user", text: strings[kind === "stop" ? "blockChat" : "checkChat"][lang] }]);
  }

  async function send(text: string, understood?: Answer) {
    if (busy) return;
    live.current.stopListening();
    setDictating(false);
    setSheet(null);
    setTyped("");
    const gaveCode = sms && saysCode(text, code);
    const secret = gaveCode ? "otp" : findSecret(text, step.tactics.includes("data_request"));
    if (secret) {
      live.current.round += 1;
      onSecret(path, [...messages, { from: "user", text: gaveCode ? text : hidden(secret, lang) }], step, gaveCode ? "practice" : secret);
      return;
    }
    const round = ++live.current.round;
    const sent: Message[] = [...messages, { from: "user", text, time: clock(lang) }];
    setMessages(sent);
    setBusy(true);
    // First the ticks turn blue, then they start typing.
    const started = performance.now();
    window.setTimeout(() => { if (round === live.current.round) setTyping(true); }, 700);
    const answer = understood ?? await answerTo(scenario, step, lang, path, text, { stays, messages });
    const spent = performance.now() - started;
    await pause(answer.status === "next" ? Math.max(300, 700 + typingTime(answer.line) - spent) : Math.max(0, 1100 - spent));
    if (round !== live.current.round) return;
    setTyping(false);
    setBusy(false);
    const stayed = answer.status === "next" && answer.stayed;
    const nextPath = stayed ? path : [...path, { stepId: step.id, reply: answer.reply }];
    if (answer.status === "ended") {
      onEnd(nextPath, sent);
      return;
    }
    navigator.vibrate?.(40);
    setPath(nextPath);
    setStep(answer.step);
    setStays(stayed ? stays + 1 : 0);
    if (asksForCode(answer.step)) setSms(true);
    setMessages([...sent, { from: "caller", text: answer.line, stepId: answer.step.id, time: clock(lang) }]);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!dictating && typed.trim()) void send(typed.trim());
  }

  function dictate() {
    if (dictating) {
      live.current.stopListening.finish();
      return;
    }
    if (!canListen()) {
      field.current?.focus();
      return;
    }
    setDictating(true);
    // What was heard waits in the box, so it can be read before sending.
    live.current.stopListening = listen(lang, {
      onHearing: setTyped,
      onText: (text) => { setTyped(text); setDictating(false); },
      onFail: () => { setDictating(false); field.current?.focus(); },
    });
  }

  const name = contactName(scenario, lang);

  return (
    <section className="wa" ref={panel}>
      <header>
        <button onClick={() => setSheet("leave")} aria-label={strings.leaveChat[lang]}>
          <Icon name="back" />
          <span className="wa-avatar"><Icon name="person" /></span>
        </button>
        <div className="wa-who">
          <h1>{name}</h1>
          <p>{typing ? strings.typing[lang] : <>{strings.online[lang]} · {strings.practice[lang]}</>}</p>
        </div>
        {/* Scenery only, like the icons in the text box: they are not buttons. */}
        <span className="wa-icons"><Icon name="video" /><Icon name="phone" /></span>
        <button className="wa-more" onClick={() => setSheet("help")} aria-label={strings.needHelp[lang]}><Icon name="menu" /></button>
      </header>
      <div className="wa-unknown">
        <p>{strings.notContact[lang]}</p>
        <button className="wa-block" onClick={() => leave("stop")}>{strings.blockChat[lang]}</button>
        <button onClick={() => leave("verify")}>{strings.checkChat[lang]}</button>
      </div>
      {sms && <PracticeSms scenario={scenario} code={code} lang={lang} />}
      <div className="wa-scroll" ref={thread} tabIndex={0} role="region" aria-label={strings.conversation[lang]}>
        <p className="wa-day">{strings.today[lang]}</p>
        <p className="wa-notice">{strings.chatNotice[lang]}</p>
        <ol aria-live="polite">
          {messages.map((message, index) => {
            const unread = busy && !typing && index === messages.length - 1;
            return (
              <li key={index} className={message.from}>
                <span className="sr-only">{message.from === "user" ? strings.self[lang] : name}: </span>
                {message.text}
                <span className="wa-meta">
                  {message.time}
                  {message.from === "user" && (
                    <svg viewBox="0 0 26 18" aria-hidden="true" className={unread ? undefined : "wa-read"}>
                      <path d="M2 10l4 4L16 4M11 13l1 1L22 4" />
                    </svg>
                  )}
                </span>
              </li>
            );
          })}
          {typing && <li className="caller"><span className="sr-only">{strings.typing[lang]}</span><span className="wa-dots"><i /><i /><i /></span></li>}
        </ol>
      </div>
      <form onSubmit={submit}>
        <div className="wa-field">
          <Icon name="smile" />
          {/* readOnly, not disabled, so the keyboard stays open between messages. */}
          <input ref={field} value={typed} maxLength={300} readOnly={busy || dictating} autoComplete="off" enterKeyHint="send"
            onChange={(e) => setTyped(e.target.value)}
            placeholder={strings[dictating ? "speakNow" : "message"][lang]} aria-label={strings.message[lang]} />
          <Icon name="clip" />
          {!typed && <Icon name="camera" />}
        </div>
        {typed.trim() && !dictating ? (
          <button aria-label={strings.send[lang]} onPointerDown={(e) => e.preventDefault()}><Icon name="send" /></button>
        ) : (
          <button type="button" className={dictating ? "wa-hearing" : undefined} disabled={busy} aria-pressed={dictating}
            aria-label={strings.speak[lang]} onClick={dictate}><Icon name="mic" /></button>
        )}
      </form>
      {sheet === "help" && (
        <Sheet title={strings.needHelp[lang]} onClose={() => setSheet(null)}>
          <p>{strings.helpHow[lang]}</p>
          {step.choices.map((choice) => (
            <button key={choice.kind} disabled={busy}
              onClick={() => void send(choice.text[lang], follow(scenario, step, lang, choice.kind, stays))}>
              {choice.text[lang]}
            </button>
          ))}
        </Sheet>
      )}
      {sheet === "leave" && (
        <Sheet title={strings.leaveChat[lang]} onClose={() => setSheet(null)}>
          <button onClick={() => leave("verify")}>{strings.verifyChat[lang]}</button>
          <button onClick={() => leave("stop")}>{strings.blockChat[lang]}</button>
          <button onClick={() => setSheet(null)}>{strings.stayChat[lang]}</button>
        </Sheet>
      )}
    </section>
  );
}
