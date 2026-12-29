import { useEffect, useRef } from "react";
import type { Lang, Scenario } from "@/lib/types";
import { helperUrl, says } from "./explain";
import { Icon } from "./icons";
import { askForMicrophone } from "./recorder";
import { createSpeaker, helperPlayer } from "./speaker";
import { strings } from "./strings";

/** A voice says what is about to happen, the phone asks for the microphone, and then it rings by itself. */
export function ReadyScreen({ channel, lang, onReady }: { channel: Scenario["channel"]; lang: Lang; onReady: () => void }) {
  const go = useRef<() => void>(() => {});
  const call = channel === "call";

  useEffect(() => {
    const speaker = createSpeaker("reader", lang, helperPlayer());
    let left = false;
    let going = false;
    go.current = async () => {
      if (going) return;
      going = true;
      speaker.stop();
      // Without it they can still type, and the call says so.
      if (call) await askForMicrophone();
      if (!left) onReady();
    };
    const guide = says(call ? "guideCall" : "guideChat");
    const begin = window.setTimeout(async () => {
      const heard = await speaker.play({ text: guide.text[lang], url: helperUrl(guide.id, lang) }).catch(() => "silent");
      // Nothing was heard: they read it, and press the button themselves.
      if (heard === "spoken") go.current();
    }, 300);
    return () => {
      left = true;
      window.clearTimeout(begin);
      speaker.dispose?.();
    };
    // Said once: the screen is made anew each time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="page simple ready">
      <span className="bell"><Icon name={call ? "phone" : "mic"} /></span>
      <h1>{strings[call ? "showCall" : "showChat"][lang]}</h1>
      <button className="primary" onClick={() => go.current()}>{strings.ready[lang]}</button>
      <p className="tiny">{strings.whereWordsGo[lang]}</p>
    </section>
  );
}
