"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { sendTurn } from "@/lib/turn";
import type { Lang, PathEntry, Scenario, TurnRequest } from "@/lib/types";
import { strings } from "./strings";

export interface Message {
  from: "caller" | "user";
  text: string;
  /** The step this caller line belongs to. */
  stepId?: string;
}

interface Props {
  scenario: Scenario;
  lang: Lang;
  onEnd: (path: PathEntry[], messages: Message[]) => void;
}

export function ChatScreen({ scenario, lang, onEnd }: Props) {
  const first = scenario.steps[scenario.start];
  const [stepId, setStepId] = useState(first.id);
  const [path, setPath] = useState<PathEntry[]>([]);
  const [messages, setMessages] = useState<Message[]>([{ from: "caller", text: first.line[lang], stepId: first.id }]);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [slow, setSlow] = useState(false);
  const [pending, setPending] = useState("");
  const thread = useRef<HTMLOListElement>(null);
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
    onEnd([...path, { stepId, reply: kind }], [...messages, { from: "user", text: strings[kind][lang] }]);
  }

  async function reply(input: TurnRequest["input"], shown: string) {
    if (busy) return;
    const id = ++request.current.id;
    setBusy(true);
    setPending(shown);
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
        return;
      }
      const nextPath = [...path, { stepId, reply: turn.reply }];
      const nextMessages: Message[] = [...messages, { from: "user", text: shown }];
      if (turn.status === "ended") {
        onEnd(nextPath, nextMessages);
        return;
      }
      setPath(nextPath);
      setMessages([...nextMessages, { from: "caller", text: turn.line, stepId: turn.stepId }]);
      setStepId(turn.stepId);
      setTyped("");
    } catch {
      if (id === request.current.id) setNotice(strings.failed[lang]);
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

  return (
    <section className="sv-chat" ref={panel}>
      <header>
        <h1>{scenario.caller[lang]}</h1>
        <span>{strings.practice[lang]}</span>
      </header>
      <ol ref={thread} tabIndex={0} aria-label={strings.conversation[lang]} aria-live="polite">
        {messages.map((message, index) => (
          <li key={index} className={message.from}>
            <span className="sr-only">{message.from === "user" ? strings.self[lang] : scenario.caller[lang]}: </span>
            {message.text}
          </li>
        ))}
        {busy && <li className="user">{pending}</li>}
        {busy && <li className="typing">{slow ? strings.waiting[lang] : strings.typing[lang]}</li>}
      </ol>
      {notice && <p role="alert">{notice}</p>}
      <div className="sv-actions" role="group" aria-label={strings.replies[lang]}>
        {scenario.steps[stepId].choices.map((choice) => (
          <button key={choice.kind} disabled={busy}
            onClick={() => reply({ type: "tap", kind: choice.kind }, choice.text[lang])}>
            {choice.text[lang]}
          </button>
        ))}
        {scenario.channel === "chat" && (
          <form onSubmit={submit}>
            <input value={typed} maxLength={300} disabled={busy} autoComplete="off"
              onChange={(e) => setTyped(e.target.value)}
              placeholder={strings.typeHere[lang]} aria-label={strings.typeHere[lang]} />
            <button disabled={busy || !typed.trim()}>{strings.send[lang]}</button>
          </form>
        )}
      </div>
      <footer>
        <button onClick={() => finish("stop")}>{strings.stop[lang]}</button>
        <button onClick={() => finish("verify")}>{strings.verify[lang]}</button>
      </footer>
    </section>
  );
}
