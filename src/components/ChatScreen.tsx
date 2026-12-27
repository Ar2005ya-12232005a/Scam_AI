"use client";

import { useState, type FormEvent } from "react";
import { sendTurn } from "@/lib/turn";
import type { Lang, PathEntry, Scenario, TurnRequest } from "@/lib/types";
import { strings } from "./strings";
import { danger, primary, secondary } from "./ui";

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

  async function reply(input: TurnRequest["input"], shown: string) {
    setBusy(true);
    setNotice(null);
    try {
      const turn = await sendTurn({ scenarioId: scenario.id, lang, path, input });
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
      setNotice(strings.failed[lang]);
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = typed.trim();
    if (text) void reply({ type: "text", text }, text);
  }

  return (
    <>
      <h1 className="font-bold">{scenario.caller[lang]}</h1>
      <ol className="flex flex-1 flex-col gap-3" aria-live="polite">
        {messages.map((m, i) => (
          <li key={i} className={m.from === "user" ? "ml-10 rounded-xl bg-[#1f1f1d] p-3 text-white" : "mr-10 rounded-xl bg-white p-3"}>
            {m.text}
          </li>
        ))}
      </ol>
      {scenario.steps[stepId].choices.map((c) => (
        <button key={c.kind} disabled={busy} className={secondary} onClick={() => reply({ type: "tap", kind: c.kind }, c.text[lang])}>
          {c.text[lang]}
        </button>
      ))}
      {notice && <p role="alert">{notice}</p>}
      <form onSubmit={submit} className="flex gap-2">
        <input
          className="min-h-12 min-w-0 flex-1 rounded-xl border-2 border-[#1f1f1d] bg-white px-3"
          value={typed}
          maxLength={300}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={strings.typeHere[lang]}
          aria-label={strings.typeHere[lang]}
        />
        <button className={primary} disabled={busy || !typed.trim()}>{strings.send[lang]}</button>
      </form>
      <button disabled={busy} className={danger} onClick={() => reply({ type: "tap", kind: "stop" }, strings.stop[lang])}>
        {strings.stop[lang]}
      </button>
      <button disabled={busy} className={primary} onClick={() => reply({ type: "tap", kind: "verify" }, strings.verify[lang])}>
        {strings.verify[lang]}
      </button>
    </>
  );
}
