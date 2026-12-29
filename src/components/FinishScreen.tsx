import { useEffect, useRef } from "react";
import type { Lang } from "@/lib/types";
import { helperUrl, says } from "./explain";
import { Icon } from "./icons";
import { createSpeaker, helperPlayer } from "./speaker";
import { strings } from "./strings";

/** The end: well done, and one thing to remember, said aloud. */
export function FinishScreen({ lang, onMore }: { lang: Lang; onMore: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    const speaker = createSpeaker("reader", lang, helperPlayer());
    const words = says("finish");
    const begin = window.setTimeout(() => void speaker.play({ text: words.text[lang], url: helperUrl(words.id, lang) }).catch(() => {}), 300);
    return () => {
      window.clearTimeout(begin);
      speaker.dispose?.();
    };
  }, [lang]);
  return (
    <section className="page simple">
      <div className="hero good big">
        <Icon name="check" />
        <h1 tabIndex={-1} ref={heading}>{strings.wellFinished[lang]}</h1>
        <p>{strings.oneRule[lang]}</p>
      </div>
      <button className="quiet" onClick={onMore}>{strings.practiseMore[lang]}</button>
    </section>
  );
}
