import { trustPosition } from "@/lib/engine";
import type { Lang, RoundResult } from "@/lib/types";
import { strings } from "./strings";
import { primary } from "./ui";

interface Props {
  history: RoundResult[];
  lang: Lang;
  onNext: () => void;
}

export function CompassScreen({ history, lang, onNext }: Props) {
  const position = trustPosition(history);
  const label = history.at(-1)?.trust ?? "calibrated";
  return (
    <>
      <h1 className="text-2xl font-bold">{strings[label][lang]}</h1>
      <div className="relative h-4 rounded-full bg-white" aria-hidden>
        <span className="absolute top-0 size-4 -translate-x-1/2 rounded-full bg-[#b00000]" style={{ left: `${(position + 1) * 50}%` }} />
      </div>
      <div className="flex justify-between gap-2 text-sm">
        <span>{strings.blind[lang]}</span>
        <span>{strings.calibrated[lang]}</span>
        <span>{strings.no_trust[lang]}</span>
      </div>
      <button className={primary} onClick={onNext}>{strings.again[lang]}</button>
      <p>{strings.help[lang]}</p>
    </>
  );
}
