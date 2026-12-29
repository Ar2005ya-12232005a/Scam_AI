"use client";

import { useEffect, useRef, useState } from "react";
import { advance, judge, MAX_REPLIES, stories, type Story } from "@/lib/friend";
import { findSecret } from "@/lib/secrets";
import type { Lang } from "@/lib/types";
import { Icon } from "./icons";
import { canListen, listen, notListening } from "./listen";
import { strings } from "./strings";
import { ReadAloud, Tool } from "./Tool";
import styles from "./tools.module.css";

interface Line { from: "friend" | "user"; text: string }

function Talk({ story, lang, onDone }: { story: Story; lang: Lang; onDone: () => void }) {
  const hi = lang === "hi";
  const [talk, setTalk] = useState<Line[]>([{ from: "friend", text: story.worries[0].say[lang] }]);
  const [worry, setWorry] = useState(0);
  const [status, setStatus] = useState<"talking" | "saved" | "over">("talking");
  const [phase, setPhase] = useState<"idle" | "listening" | "thinking">("idle");
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [idea, setIdea] = useState(false);
  const live = useRef({ stop: notListening, gone: false, busy: false });
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const now = live.current;
    now.gone = false;
    return () => { now.gone = true; now.stop(); };
  }, []);
  useEffect(() => { if (talk.length > 1) end.current?.scrollIntoView({ block: "end" }); }, [talk, status]);

  async function send(said: string) {
    const words = said.trim().slice(0, 300);
    const now = live.current;
    if (!words || now.busy) return;
    if (findSecret(words, false)) {
      setPhase("idle");
      return setNote(hi ? "इसमें कोई निजी नंबर लगता है, इसलिए हमने इसे नहीं भेजा। नंबर के बिना लिखिए।" : "That looks like a private number, so we did not send it. Please say it without the number.");
    }
    now.busy = true;
    now.stop();
    const before = talk;
    setTalk([...before, { from: "user", text: words }]);
    setText("");
    setNote("");
    setIdea(false);
    setPhase("thinking");
    // If the internet or the AI is off, the same rules run here on the phone.
    const own = advance(story, worry, judge(story.worries[worry], words));
    const next = await fetch("/api/friend", {
      method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(9000),
      body: JSON.stringify({ storyId: story.id, worry, lang, text: words, talk: before.slice(-6) }),
    }).then((r) => (r.ok ? (r.json() as Promise<{ worry: number; status: "talking" | "saved"; line: string }>) : null)).catch(() => null)
      ?? { ...own, line: own.line[lang] };
    now.busy = false;
    if (now.gone) return;
    const all: Line[] = [...before, { from: "user", text: words }, { from: "friend", text: next.line }];
    setTalk(all);
    setWorry(next.worry);
    setPhase("idle");
    setStatus(next.status === "saved" ? "saved" : all.filter((l) => l.from === "user").length >= MAX_REPLIES ? "over" : "talking");
  }

  function speak() {
    if (phase === "listening") return live.current.stop.finish();
    setNote("");
    setPhase("listening");
    live.current.stop = listen(lang, {
      onHearing: setText,
      onText: (heard) => { setPhase("idle"); void send(heard); },
      onFail: (reason) => { setPhase("idle"); setNote(strings[reason === "blocked" ? "micBlocked" : "typeInstead"][lang]); },
    });
  }

  return (
    <>
      <p className="count">{story.about[lang]}</p>
      <ol className={styles.talk} aria-live="polite">
        {talk.map((l, i) => <li key={i} className={l.from === "user" ? styles.me : undefined}>{l.from === "friend" && <b>{story.name[lang]}<br /></b>}{l.text}</li>)}
        {phase === "thinking" && <li>…</li>}
      </ol>
      {status === "talking" ? (
        <div className={styles.compose}>
          {note && <p className="status" role="status">{note}</p>}
          {idea && <button className="secondary" onClick={() => void send(story.worries[worry].idea[lang])}>{story.worries[worry].idea[lang]}</button>}
          <form onSubmit={(e) => { e.preventDefault(); void send(text); }}>
            <textarea rows={2} maxLength={300} value={text} disabled={phase === "thinking"} onChange={(e) => setText(e.target.value)}
              aria-label={hi ? "आप क्या कहेंगे?" : "What would you say?"} placeholder={hi ? `${story.name.hi} से क्या कहेंगे?` : `What will you tell ${story.name.en}?`} />
            <div className={canListen() ? styles.two : undefined}>
              {canListen() && <button type="button" className="secondary" disabled={phase === "thinking"} onClick={speak}><Icon name="mic" />{phase === "listening" ? strings.speakNow[lang] : hi ? "बोलें" : "Speak"}</button>}
              <button className="primary" disabled={phase !== "idle" || !text.trim()}><Icon name="send" />{hi ? "भेजें" : "Send"}</button>
            </div>
          </form>
          {!idea && <button className="quiet" disabled={phase === "thinking"} onClick={() => setIdea(true)}>{hi ? "मुझे सुझाव दीजिए" : "Give me an idea"}</button>}
        </div>
      ) : (
        <>
          <div className={`hero ${status === "saved" ? "good" : "learn"}`} role="status">
            <Icon name="heart" />
            <h1>{status === "saved" ? (hi ? "आपने उन्हें बचा लिया" : "You saved them") : hi ? "किसी को समझाना आसान नहीं होता" : "Convincing someone is hard"}</h1>
            <p>{story.lesson[lang]}</p>
          </div>
          {status === "over" && <p>{hi ? "असल में ऐसा हो तो उनके पास जाइए, या उनके घर वालों को फ़ोन कीजिए।" : "If this happens for real, go to them, or call their family."}</p>}
          <ReadAloud text={story.lesson[lang]} lang={lang} />
          <button className="primary" onClick={onDone}>{hi ? "किसी और को बचाएँ" : "Save someone else"}</button>
        </>
      )}
      <div ref={end} />
    </>
  );
}

function Friend({ lang }: { lang: Lang }) {
  const hi = lang === "hi";
  const [story, setStory] = useState<Story | null>(null);
  if (story) return <Talk key={story.id + lang} story={story} lang={lang} onDone={() => { setStory(null); window.scrollTo(0, 0); }} />;
  return (
    <>
      <h1>{hi ? "दोस्त को ठगी से बचाएँ" : "Save a friend from a scam"}</h1>
      <p>{hi ? "वे आपकी बात मानेंगे, अगर आप उन्हें कारण बताएँगे। किसे बचाना है?" : "They will listen if you tell them why. Who will you help?"}</p>
      <div className={styles.choices}>
        {stories.map((s) => <button key={s.id} onClick={() => { setStory(s); window.scrollTo(0, 0); }}>{s.about[lang]}</button>)}
      </div>
      <p className="help"><Icon name="lock" />{hi ? "ये लोग काल्पनिक हैं। आपकी आवाज़ को एक स्पीच सेवा शब्दों में बदलती है और AI उन्हें पढ़ता है। असली नंबर या जानकारी मत बताइए।" : "These people are made up. A speech service turns your voice into text and an AI reads it. Do not share real numbers or details."}</p>
    </>
  );
}

export const FriendView = ({ lang }: { lang: Lang }) => <Tool initialLang={lang}>{(now) => <Friend lang={now} />}</Tool>;
