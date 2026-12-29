"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { sendTurn } from "@/lib/turn";
import type { Lang, PathEntry, Scenario, TurnRequest } from "@/lib/types";
import { Icon } from "./icons";
import { Sheet } from "./Sheet";
import { strings } from "./strings";
import "./chat.css";

export interface Message {
  from: "caller" | "user";
  text: string;
  /** The step this caller line belongs to. */
  stepId?: string;
  /** Clock time shown in the bubble. */
  time?: string;
}

interface Props {
  scenario: Scenario;
  lang: Lang;
  onEnd: (path: PathEntry[], messages: Message[]) => void;
}

/** The name as a phone would show it. The notice in the chat says everyone is made up. */
export const contactName = (scenario: Scenario, lang: Lang) =>
  scenario.caller[lang].replace(/\s*(\(.*\)|·.*)$/, "");

const clock = (lang: Lang) =>
  new Date().toLocaleTimeString(lang === "hi" ? "hi-IN" : "en-IN", { hour: "numeric", minute: "2-digit" });

export function ChatScreen({ scenario, lang, onEnd }: Props) {
  const first = scenario.steps[scenario.start];
  const [stepId, setStepId] = useState(first.id);
  const [path, setPath] = useState<PathEntry[]>([]);
  const [messages, setMessages] = useState<Message[]>(() => [{ from: "caller", text: first.line[lang], stepId: first.id, time: clock(lang) }]);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [slow, setSlow] = useState(false);
  const [sheet, setSheet] = useState<"replies" | "leave" | null>(null);
  const [pending, setPending] = useState<Message | null>(null);
  const thread = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const request = useRef({ id: 0 });

  useEffect(() => {
    const active = request.current;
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
      active.id++;
      view?.removeEventListener("resize", resize);
      view?.removeEventListener("scroll", resize);
    };
  }, []);

  useEffect(() => {
    const list = thread.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, busy, notice, slow]);

  // Stop and verify are terminal engine decisions, even without a connection.
  function finish(kind: "stop" | "verify") {
    request.current.id++;
    onEnd([...path, { stepId, reply: kind }], [...messages, { from: "user", text: strings[kind === "stop" ? "ignoreChat" : "checkChat"][lang] }]);
  }

  async function reply(input: TurnRequest["input"], shown: string) {
    if (busy) return;
    const id = ++request.current.id;
    setSheet(null);
    setBusy(true);
    const sent: Message = { from: "user", text: shown, time: clock(lang) };
    setPending(sent);
    setTyped("");
    setNotice(null);
    setSlow(false);
    const waiting = window.setTimeout(() => setSlow(true), 3000);
    let deadline: number | undefined;
    try {
      const timeout = new Promise<never>((_, reject) => {
        deadline = window.setTimeout(() => reject(new Error("timeout")), 15000);
      });
      const [turn] = await Promise.all([
        Promise.race([sendTurn({ scenarioId: scenario.id, lang, path, input }), timeout]),
        new Promise(resolve => window.setTimeout(resolve, 550)),
      ]);
      if (id !== request.current.id) return;
      if (turn.status === "needs_tap") {
        setNotice(strings.needsTap[lang]);
        setSheet("replies");
        if (input.type === "text") setTyped(input.text);
        return;
      }
      const nextPath = [...path, { stepId, reply: turn.reply }];
      const nextMessages: Message[] = [...messages, sent];
      if (turn.status === "ended") {
        onEnd(nextPath, nextMessages);
        return;
      }
      setPath(nextPath);
      setMessages([...nextMessages, { from: "caller", text: turn.line, stepId: turn.stepId, time: clock(lang) }]);
      setStepId(turn.stepId);
    } catch {
      if (id !== request.current.id) return;
      setNotice(strings.failed[lang]);
      if (input.type === "text") setTyped(input.text);
    } finally {
      window.clearTimeout(waiting);
      window.clearTimeout(deadline);
      if (id === request.current.id) setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = typed.trim();
    if (text) void reply({ type: "text", text }, text);
  }

  const shown = busy && pending ? [...messages, pending] : messages;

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
          <p>{strings.practice[lang]}</p>
        </div>
        {/* Scenery only, like the icons in the text box: they are not buttons. */}
        <span className="wa-icons"><Icon name="video" /><Icon name="phone" /><Icon name="menu" /></span>
      </header>
      <div className="wa-scroll" ref={thread} tabIndex={0} role="region" aria-label={strings.conversation[lang]}>
        <p className="wa-day">{strings.today[lang]}</p>
        <p className="wa-notice">{strings.chatNotice[lang]}</p>
        <ol aria-live="polite">
          {shown.map((message, index) => (
            <li key={index} className={message.from}>
              <span className="sr-only">{message.from === "user" ? strings.self[lang] : name}: </span>
              {message.text}
              <span className="wa-meta">
                {message.time}
                {message.from === "user" && (
                  <svg viewBox="0 0 26 18" aria-hidden="true" className={busy && message === pending ? undefined : "wa-read"}>
                    <path d={busy && message === pending ? "M6 10l4 4L20 4" : "M2 10l4 4L16 4M11 13l1 1L22 4"} />
                  </svg>
                )}
              </span>
            </li>
          ))}
          {busy && (
            <li className="caller">
              {slow ? strings.waiting[lang] : (
                <><span className="sr-only">{strings.typing[lang]}</span><span className="wa-dots"><i /><i /><i /></span></>
              )}
            </li>
          )}
        </ol>
      </div>
      {notice && !sheet && <p role="alert">{notice}</p>}
      <div className="wa-chips">
        <button disabled={busy} onClick={() => setSheet("replies")}>{strings.replies[lang]}</button>
        <button onClick={() => finish("verify")}>{strings.checkChat[lang]}</button>
        <button onClick={() => finish("stop")}>{strings.ignoreChat[lang]}</button>
      </div>
      <form onSubmit={submit}>
        <div className="wa-field">
          <Icon name="smile" />
          {/* readOnly, not disabled, so the keyboard stays open between messages. */}
          <input value={typed} maxLength={300} readOnly={busy} autoComplete="off" enterKeyHint="send"
            onChange={(e) => setTyped(e.target.value)}
            placeholder={strings.message[lang]} aria-label={strings.message[lang]} />
          <Icon name="clip" />
          {!typed && <><Icon name="rupee" /><Icon name="camera" /></>}
        </div>
        {typed.trim() ? (
          <button aria-label={strings.send[lang]} onPointerDown={(e) => e.preventDefault()}><Icon name="send" /></button>
        ) : (
          // There is no voice recording here, so the microphone offers the ready-made replies.
          <button type="button" disabled={busy} aria-label={strings.replies[lang]} onClick={() => setSheet("replies")}>
            <Icon name="mic" />
          </button>
        )}
      </form>
      {sheet === "replies" && (
        <Sheet title={strings.replies[lang]} onClose={() => setSheet(null)}>
          {notice && <p role="alert">{notice}</p>}
          {scenario.steps[stepId].choices.map((choice) => (
            <button key={choice.kind} onClick={() => reply({ type: "tap", kind: choice.kind }, choice.text[lang])}>
              {choice.text[lang]}
            </button>
          ))}
        </Sheet>
      )}
      {sheet === "leave" && (
        <Sheet title={strings.leaveChat[lang]} onClose={() => setSheet(null)}>
          <button onClick={() => finish("verify")}>{strings.checkChat[lang]}</button>
          <button onClick={() => finish("stop")}>{strings.ignoreChat[lang]}</button>
          <button onClick={() => setSheet(null)}>{strings.stayChat[lang]}</button>
        </Sheet>
      )}
    </section>
  );
}
