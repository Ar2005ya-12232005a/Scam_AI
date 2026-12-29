import Link from "next/link";
import type { Lang } from "@/lib/types";
import { Header } from "./Header";
import { Icon } from "./icons";
import { Illustration } from "./Illustration";
import { useIsSharing } from "./invite";
import { strings } from "./strings";

interface Props {
  lang: Lang;
  /** Rounds finished, and rounds in this practice. */
  done: number;
  rounds: number;
  onLang: (lang: Lang) => void;
  onStart: () => void;
}

/** Parent: one button. Also shown after a declined call, as the "phone at rest". */
export function StartScreen({ lang, done, rounds, onLang, onStart }: Props) {
  const sharing = useIsSharing();
  return (
    <section className="page start">
      <Header lang={lang} onLang={onLang} />
      <Illustration />
      <h1>{strings.prompt[lang]}</h1>
      <p className="lead">{strings.intro[lang]}</p>
      <button className="primary" onClick={onStart}>{strings[done ? "again" : "start"][lang]}</button>
      <p className="count">{strings.roundOf[lang].replace("{n}", String(done + 1)).replace("{all}", String(rounds))}</p>
      <ul className="card facts">
        <li><Icon name="phone" />{strings.briefing[lang]}</li>
        <li><Icon name="mic" />{strings.briefingVoice[lang]}</li>
        <li><Icon name="lock" />{strings.safety[lang]}</li>
      </ul>
      {sharing && <Link className="quiet" href={`/family?lang=${lang}`}>{strings.sharingManage[lang]}</Link>}
    </section>
  );
}
