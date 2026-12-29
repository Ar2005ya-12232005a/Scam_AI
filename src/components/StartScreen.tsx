import type { Lang } from "@/lib/types";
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
    <section className="welcome">
      <header className="welcome-bar">
        <div className="brand" lang="en">
          <svg width="36" height="40" viewBox="0 0 36 40" fill="none" aria-hidden="true">
            <path d="M18 2 33 8v11q0 11-15 19Q3 30 3 19V8Z" fill="currentColor" />
            <path d="m10 19 6 6 10-12" stroke="#f3f0e7" strokeWidth="3.5" strokeLinecap="round" />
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
      <div className="welcome-copy">
        <h1>{strings.prompt[lang]}</h1>
        <p>{strings.intro[lang]}</p>
      </div>
      <p className="safety">{strings.safety[lang]}</p>
      <button className="sv-start" onClick={onStart}>{strings.start[lang]} <span aria-hidden="true">→</span></button>
      <button className="sv-invite" onClick={invite}>
        <svg width="23" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="5" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/>
          <path d="m8 11 7-5M8 13l7 5"/>
        </svg>
        {strings.share[lang]}
      </button>
      <p className="invite-note">{strings.privateInvite[lang]}</p>
    </section>
  );
}
