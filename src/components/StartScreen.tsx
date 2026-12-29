import Link from "next/link";
import type { Lang } from "@/lib/types";
import { Icon } from "./icons";
import { Illustration } from "./Illustration";
import { strings } from "./strings";

interface Props {
  lang: Lang;
  onLang: (lang: Lang) => void;
  onStart: () => void;
}

export function StartScreen({ lang, onLang, onStart }: Props) {
  async function invite() {
    // Build a clean link. Never include history, codes or other URL parameters.
    const url = new URL("/", window.location.origin);
    url.searchParams.set("lang", lang);
    const text = strings.invitation[lang];
    if (navigator.share) {
      try {
        await navigator.share({ text, url: url.href });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    window.location.assign("https://wa.me/?text=" + encodeURIComponent(text + " " + url.href));
  }

  return (
    <section className="page start">
      <header>
        <div className="brand" lang="en">
          <svg width="28" height="31" viewBox="0 0 36 40" fill="none" aria-hidden="true">
            <path d="M18 2 33 8v11q0 11-15 19Q3 30 3 19V8Z" fill="currentColor" />
            <path d="m10 19 6 6 10-12" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
          {strings.brand[lang]}
        </div>
        <div className="languages" role="group" aria-label={strings.language[lang]}>
          {(["hi", "en"] as const).map((id) => (
            <button key={id} lang={id} aria-pressed={lang === id} onClick={() => onLang(id)}>
              {id === "hi" ? "हिंदी" : "English"}
            </button>
          ))}
        </div>
      </header>
      <Illustration />
      <h1>{strings.prompt[lang]}</h1>
      <p className="lead">{strings.intro[lang]}</p>
      <button className="primary" onClick={onStart}>{strings.start[lang]}</button>
      <p className="safety"><Icon name="lock" />{strings.safety[lang]}</p>
      <ol className="steps">
        <li><Icon name="phone" />{strings.stepOne[lang]}</li>
        <li><Icon name="hangup" />{strings.stepTwo[lang]}</li>
        <li><Icon name="eye" />{strings.stepThree[lang]}</li>
      </ol>
      <div className="card">
        <h2>{strings.forFamily[lang]}</h2>
        <p>{strings.privateInvite[lang]}</p>
        <button className="secondary" onClick={invite}><Icon name="share" />{strings.share[lang]}</button>
        <Link className="quiet" href={`/family?lang=${lang}`}>{strings.child[lang]}</Link>
      </div>
    </section>
  );
}
