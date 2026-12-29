"use client";

import { useEffect, useRef, useState } from "react";
import { aftermaths } from "@/lib/advice";
import type { Lang } from "@/lib/types";
import { Icon } from "./icons";
import { Call1930, ReadAloud, Steps, Tool, TrustedPerson } from "./Tool";
import styles from "./tools.module.css";

function Help({ lang, what }: { lang: Lang; what?: string }) {
  const hi = lang === "hi";
  const [id, setId] = useState(what);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (id) { window.scrollTo(0, 0); heading.current?.focus(); } }, [id]);
  const chosen = aftermaths.find((a) => a.id === id);
  const calm = hi ? "घबराइए मत। यह आपकी गलती नहीं है। जितनी जल्दी बताएँगे, पैसे रुकने की उम्मीद उतनी ज़्यादा है।" : "Take a breath. This is not your fault. The sooner you report it, the better the chance of stopping the money.";

  return (
    <>
      <h1 tabIndex={-1} ref={heading}>{chosen ? chosen.what[lang] : hi ? "हम बताते हैं कि अब क्या करना है" : "Here is what to do now"}</h1>
      <p>{calm}</p>
      {chosen ? (
        <>
          <div className="card"><Steps steps={chosen.steps} lang={lang} /></div>
          <Call1930 lang={lang} />
          <TrustedPerson lang={lang} />
          <ReadAloud key={chosen.id + lang} text={[calm, ...chosen.steps.map((s) => s[lang])].join(" ")} lang={lang} />
          <button className="quiet" onClick={() => { setId(undefined); window.scrollTo(0, 0); }}>{hi ? "कुछ और हुआ है" : "Something else happened"}</button>
        </>
      ) : (
        <>
          <Call1930 lang={lang} />
          <p className="help"><Icon name="phone" />{hi ? "1930 भारत सरकार की साइबर ठगी हेल्पलाइन है।" : "1930 is the Government of India's cyber fraud helpline."}</p>
          <h2>{hi ? "क्या हुआ?" : "What happened?"}</h2>
          <div className={styles.choices}>
            {aftermaths.map((a) => <button key={a.id} onClick={() => setId(a.id)}>{a.what[lang]}</button>)}
          </div>
        </>
      )}
      <p className="help"><Icon name="warn" />{hi ? "कोई फ़ीस लेकर पैसे वापस दिलाने का वादा करे, तो वह भी ठगी है।" : "Anyone who promises to get your money back for a fee is also a scammer."}</p>
    </>
  );
}

export const HelpView = ({ lang, what }: { lang: Lang; what?: string }) => <Tool initialLang={lang}>{(now) => <Help lang={now} what={what} />}</Tool>;
