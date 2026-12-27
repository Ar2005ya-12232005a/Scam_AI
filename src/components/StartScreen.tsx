import type { Lang } from "@/lib/types";
import { strings } from "./strings";
import { primary, secondary } from "./ui";

interface Props {
  lang: Lang;
  onLang: (lang: Lang) => void;
  onStart: () => void;
}

export function StartScreen({ lang, onLang, onStart }: Props) {
  return (
    <>
      <h1 className="text-3xl font-bold">Scam Vaccine</h1>
      <p>{strings.tagline[lang]}</p>
      <div className="flex gap-2">
        <button className={lang === "hi" ? primary : secondary} aria-pressed={lang === "hi"} onClick={() => onLang("hi")}>
          हिंदी
        </button>
        <button className={lang === "en" ? primary : secondary} aria-pressed={lang === "en"} onClick={() => onLang("en")}>
          English
        </button>
      </div>
      <p>{strings.safety[lang]}</p>
      <button className={primary} onClick={onStart}>{strings.start[lang]}</button>
    </>
  );
}
