import type { Lang } from "@/lib/types";
import { strings } from "./strings";

export function Header({ lang, onLang }: { lang: Lang; onLang: (lang: Lang) => void }) {
  return (
    <header className="top">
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
  );
}
