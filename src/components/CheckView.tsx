"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signs, type Sign } from "@/lib/advice";
import type { Lang } from "@/lib/types";
import { Icon } from "./icons";
import { ReadAloud, Steps, Tool, TrustedPerson } from "./Tool";
import styles from "./tools.module.css";

function Check({ lang }: { lang: Lang }) {
  const hi = lang === "hi";
  const [sign, setSign] = useState<Sign | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (sign) { window.scrollTo(0, 0); heading.current?.focus(); } }, [sign]);

  if (!sign) return (
    <>
      <h1>{hi ? "वे आपसे क्या चाहते हैं?" : "What do they want from you?"}</h1>
      <p>{hi ? "जो सबसे ज़्यादा मिलता हो, उसे दबाइए। आप जो चुनते हैं, वह कहीं नहीं भेजा जाता।" : "Tap the closest one. What you choose is not sent anywhere."}</p>
      <div className={styles.choices}>
        {signs.map((s) => <button key={s.id} onClick={() => setSign(s)}>{s.ask[lang]}</button>)}
      </div>
    </>
  );
  const title = sign.sure ? (hi ? "रुकिए। यह ठगी का तरीका है।" : "Stop. This is how scams work.") : hi ? "रुकिए, पहले जाँचिए" : "Wait, check first";
  return (
    <>
      <div className={`hero ${sign.sure ? "scam" : styles.hero2}`}>
        <Icon name={sign.sure ? "hand" : "eye"} />
        <h1 tabIndex={-1} ref={heading}>{title}</h1>
        <p>{sign.why[lang]}</p>
      </div>
      <div className="card">
        <h2>{hi ? "अब यह कीजिए" : "Do this now"}</h2>
        <Steps steps={sign.steps} lang={lang} />
      </div>
      <ReadAloud key={lang} text={[title, sign.why[lang], ...sign.steps.map((s) => s[lang])].join(" ")} lang={lang} />
      <TrustedPerson lang={lang} />
      {sign.done && <Link className="danger" href={`/help?lang=${lang}&what=${sign.done}`}>{hi ? "मैं यह कर चुका/चुकी हूँ" : "I have already done it"}</Link>}
      <button className="quiet" onClick={() => { setSign(null); window.scrollTo(0, 0); }}>{hi ? "कुछ और चुनें" : "Choose something else"}</button>
    </>
  );
}

export const CheckView = ({ lang }: { lang: Lang }) => <Tool initialLang={lang}>{(now) => <Check lang={now} />}</Tool>;
