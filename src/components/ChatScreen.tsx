"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { sendTurn } from "@/lib/turn";
import type { Lang, PathEntry, Scenario, TurnRequest } from "@/lib/types";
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
  /** Leave without finishing. Nothing is scored. */
  onBack: () => void;
}

const icons = {
  back: "M20 12H5M11 6l-6 6 6 6",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c0-4 4-6 8-6s8 2 8 6z",
  video: "M3 6h12v12H3zM15 11l6-4v10l-6-4",
  phone: "M6 3h3l2 5-2.5 2a12 12 0 0 0 5.5 5.500l2-2.5 5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z",
  menu: "M12 5h0M12 12h0M12 19h0",
  reply: "M10 6l-6 6 6 6M4 12h9a7 7 0 0 1 7 7",
  smile: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 14q4 5 8 0M9 9h0M15 9h0",
  clip: "M19 11l-8 8a5 5 0 0 1-7-7l8-8a3.3 3.3 0 0 1 5 5l-8 8a1.6 1.6 0 0 1-2.5-2.500l7-7",
  camera: "M3 8h4l2-3h6l2 3h4v11H3zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  send: "M4 4l17 8-17 8 3-8zM7 12h7",
};

function Icon({ name }: { name: keyof typeof icons }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[name]} /></svg>;
}

const clock = (lang: Lang) =>
  new Date().toLocaleTimeString(lang === "hi" ? "hi-IN" : "en-IN", { hour: "numeric", minute: "2-digit" });

export function ChatScreen({ scenario, lang, onEnd, onBack }: Props) {
  const first = scenario.steps[scenario.start];
  const [stepId, setStepId] = useState(first.id);
  const [path, setPath] = useState<PathEntry[]>([]);
  const [messages, setMessages] = useState<Message[]>(() => [{ from: "caller", text: first.line[lang], stepId: first.id, time: clock(lang) }]);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [slow, setSlow] = useState(false);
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

  // "Hang up" makes no sense in a text chat.
  const exits = scenario.channel === "chat"
    ? { stop: strings.ignoreChat, verify: strings.checkChat }
    : { stop: strings.stop, verify: strings.verify };

  // Stop and verify are terminal engine decisions, even without a connection.
  function finish(kind: "stop" | "verify") {
    request.current.id++;
    onEnd([...path, { stepId, reply: kind }], [...messages, { from: "user", text: exits[kind][lang] }]);
  }

  async function reply(input: TurnRequest["input"], shown: string) {
    if (busy) return;
    const id = ++request.current.id;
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

  return (
    <section className="wa" ref={panel}>
      <header>
        <button onClick={onBack} aria-label={strings.back[lang]}><Icon name="back" /></button>
        <span className="wa-avatar"><Icon name="person" /></span>
        <div className="wa-who">
          <h1>{scenario.caller[lang]}</h1>
          <p>{strings.practice[lang]}</p>
        </div>
        {/* Scenery only, like the icons in the text box: they are not buttons. */}
        <span className="wa-icons"><Icon name="video" /><Icon name="phone" /><Icon name="menu" /></span>
      </header>
      <div className="wa-scroll" ref={thread} tabIndex={0} role="region" aria-label={strings.conversation[lang]}>
        <p className="wa-notice">{strings.chatNotice[lang]}</p>
        <ol aria-live="polite">
          {shown.map((message, index) => (
            <li key={index} className={message.from}>
              <span className="sr-only">{message.from === "user" ? strings.self[lang] : scenario.caller[lang]}: </span>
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
        {!busy && (
          <div className="wa-replies" role="group" aria-label={strings.replies[lang]}>
            {scenario.steps[stepId].choices.map((choice) => (
              <button key={choice.kind} onClick={() => reply({ type: "tap", kind: choice.kind }, choice.text[lang])}>
                <Icon name="reply" />{choice.text[lang]}
              </button>
            ))}
          </div>
        )}
      </div>
      {notice && <p role="alert">{notice}</p>}
      <div className="wa-exits">
        <button onClick={() => finish("stop")}>{exits.stop[lang]}</button>
        <button onClick={() => finish("verify")}>{exits.verify[lang]}</button>
      </div>
      {scenario.channel === "chat" && (
        <form onSubmit={submit}>
          <div className="wa-field">
            <Icon name="smile" />
            {/* readOnly, not disabled, so the keyboard stays open between messages. */}
            <input value={typed} maxLength={300} readOnly={busy} autoComplete="off" enterKeyHint="send"
              onChange={(e) => setTyped(e.target.value)}
              placeholder={strings.message[lang]} aria-label={strings.message[lang]} />
            {!typed && <><Icon name="clip" /><Icon name="camera" /></>}
          </div>
          {typed.trim() ? (
            <button aria-label={strings.send[lang]} onPointerDown={(e) => e.preventDefault()}><Icon name="send" /></button>
          ) : (
            <span className="wa-mic"><Icon name="mic" /></span>
          )}
        </form>
      )}
    </section>
  );
}
