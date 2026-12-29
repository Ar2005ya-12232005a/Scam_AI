import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/types";
import { createSpeaker, type Speaker } from "./speaker";

/** Reads text aloud with the phone's own voice, so it is free and sends nothing. */
export function useReader(lang: Lang) {
  const speaker = useRef<Speaker | null>(null);
  const turn = useRef(0);
  const [reading, setReading] = useState(false);
  const [silent, setSilent] = useState(false);

  function hush() {
    turn.current += 1;
    speaker.current?.stop();
    setReading(false);
  }
  useEffect(() => () => {
    turn.current += 1;
    speaker.current?.dispose?.();
    speaker.current = null;
  }, [lang]);

  async function read(text: string) {
    hush();
    const mine = turn.current;
    speaker.current ??= createSpeaker("reader", lang);
    setReading(true);
    const heard = await speaker.current.play({ text, url: null }).catch(() => "silent");
    if (mine !== turn.current) return;
    setReading(false);
    setSilent(heard === "silent");
  }
  return { read, hush, reading, silent };
}
