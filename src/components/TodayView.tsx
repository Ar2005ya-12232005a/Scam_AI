"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { dayOf, loadSeen, pickItems, saveSeen, type Item } from "@/lib/today";
import type { Lang } from "@/lib/types";
import { Icon } from "./icons";
import { ReadAloud, Tool } from "./Tool";
import styles from "./tools.module.css";

const start = (seed?: string) => {
  const day = dayOf(new Date());
  return { items: pickItems(loadSeen(), day, seed), day };
};

/** Marks the words that give it away. */
function Marked({ text, clue, real }: { text: string; clue: string | null; real: boolean }) {
  const at = clue ? text.indexOf(clue) : -1;
  if (!clue || at < 0) return text;
  return <>{text.slice(0, at)}<mark className={real ? styles.fine : undefined}>{clue}</mark>{text.slice(at + clue.length)}</>;
}

function Message({ item, lang, open }: { item: Item; lang: Lang; open: boolean }) {
  const clue = open ? item.clue[lang] : null;
  return (
    <div className={`${styles.phone} ${styles[item.look] ?? ""}`}>
      <p className={styles.from}><Icon name={item.look === "group" ? "family" : item.look === "payment" ? "rupee" : "person"} />{item.from[lang]}</p>
      <div className={styles.bubble}>
        <p><Marked text={item.body[lang]} clue={clue} real={item.real} /></p>
        {item.extra && <p className={styles.file}><Icon name={item.extra.icon} /><span><Marked text={item.extra.label[lang]} clue={clue} real={item.real} /></span></p>}
      </div>
    </div>
  );
}

function Today({ lang }: { lang: Lang }) {
  const hi = lang === "hi";
  const [{ items, day }, setRound] = useState(start);
  const [at, setAt] = useState(0);
  const [answer, setAnswer] = useState<"fine" | "check" | null>(null);
  const [right, setRight] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) { window.scrollTo(0, 0); heading.current?.focus(); }
  }, [at, answer]);
  const item = items[at];

  function choose(next: "fine" | "check") {
    moved.current = true;
    const good = item.real === (next === "fine");
    // Read again: another tab may have saved something since.
    saveSeen({ ...loadSeen(), [item.id]: { right: good, day } });
    // Checking something genuine costs nothing, so it is never counted against anyone.
    if (good || item.real) setRight((n) => n + 1);
    setAnswer(next);
  }

  if (!item) return (
    <>
      <div className={`hero ${right === items.length ? "good" : "learn"}`}>
        <Icon name={right === items.length ? "check" : "heart"} />
        <h1 tabIndex={-1} ref={heading}>{hi ? "आज का अभ्यास पूरा हुआ" : "Done for today"}</h1>
        <p>{hi ? `${items.length} में से ${right} बार आप सुरक्षित रहे।` : `You stayed safe ${right} out of ${items.length} times.`}</p>
      </div>
      <p className="lead">{right === items.length
        ? hi ? "कल फिर आइए। थोड़ा-थोड़ा रोज़ करने से बात याद रहती है।" : "Come back tomorrow. A little every day is what makes it stick."
        : hi ? "जो छूटा, वह किसी और दिन फिर आएगा ताकि आप उसे पहचान लें।" : "What you missed will come back another day, so that you can catch it."}</p>
      <a className="primary" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(
        `${hi ? "मैंने आज ठगी पहचानने का एक मिनट का अभ्यास किया। आप भी करके देखिए:" : "I did today's one-minute scam practice. Try it too:"} ${window.location.origin}/today?lang=${lang}`)}`}>
        <Icon name="share" />{hi ? "परिवार को भेजें" : "Send it to family"}
      </a>
      <button className="secondary" onClick={() => { setRound(start(`${day}-${Date.now()}`)); setAt(0); setRight(0); setAnswer(null); }}>{hi ? "3 और करें" : "Do 3 more"}</button>
      <Link className="quiet" href={`/?lang=${lang}`}>{hi ? "पहले पन्ने पर जाएँ" : "Go to the first page"}</Link>
    </>
  );

  const verdict = item.real
    ? answer === "fine" ? { en: "Right, this one is fine", hi: "सही, यह ठीक है" } : { en: "This one was fine, but checking is never wrong", hi: "यह ठीक था, पर जाँचना कभी गलत नहीं होता" }
    : answer === "check" ? { en: "Right, this is a scam", hi: "सही पहचाना, यह ठगी है" } : { en: "Careful, this is a scam", hi: "ध्यान दीजिए, यह ठगी है" };
  const spoken = answer
    ? [verdict[lang], item.why[lang], item.instead?.[lang]].filter(Boolean).join(hi ? "। " : ". ").replace(/([.।])[.।]/g, "$1")
    : `${item.scene[lang]} ${item.from[lang]}: ${item.body[lang]} ${item.extra?.label[lang] ?? ""}`;

  return (
    <>
      <p className="count">{hi ? `${items.length} में से मैसेज ${at + 1}` : `Message ${at + 1} of ${items.length}`} · {hi ? "यह अभ्यास है" : "this is practice"}</p>
      {answer ? (
        <div className={`hero ${item.real ? "good" : "scam"}`} role="status">
          <Icon name={item.real ? "check" : "warn"} />
          <h1 tabIndex={-1} ref={heading}>{verdict[lang]}</h1>
        </div>
      ) : <p className={styles.scene}><b tabIndex={-1} ref={heading}>{item.scene[lang]}</b></p>}
      <Message item={item} lang={lang} open={answer !== null} />
      {answer && (
        <div className="card">
          <p>{item.why[lang]}</p>
          {item.instead && <p><b>{item.instead[lang]}</b></p>}
        </div>
      )}
      <ReadAloud key={`${item.id}${answer}${lang}`} text={spoken} lang={lang} />
      {answer ? (
        <button className="primary" onClick={() => { setAnswer(null); setAt(at + 1); }}>{hi ? "आगे" : "Next"}</button>
      ) : (
        <>
          <h2>{hi ? "आप क्या करेंगे?" : "What would you do?"}</h2>
          <div className={styles.two}>
            <button className="secondary" onClick={() => choose("fine")}>{hi ? "यह ठीक है" : "It is fine"}</button>
            <button className="secondary" onClick={() => choose("check")}>{hi ? "रुककर जाँचेंगे" : "Stop and check"}</button>
          </div>
        </>
      )}
    </>
  );
}

export const TodayView = ({ lang }: { lang: Lang }) => <Tool initialLang={lang}>{(now) => <Today lang={now} />}</Tool>;
