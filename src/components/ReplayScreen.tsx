import type { Lang, RoundResult, Scenario } from "@/lib/types";
import type { Message } from "./ChatScreen";
import { strings } from "./strings";
import { primary } from "./ui";

interface Props {
  scenario: Scenario;
  result: RoundResult;
  messages: Message[];
  lang: Lang;
  onNext: () => void;
}

export function ReplayScreen({ scenario, result, messages, lang, onNext }: Props) {
  const question = result.keyStepId ? scenario.steps[result.keyStepId].replayQuestion : undefined;
  return (
    <>
      <ol className="flex flex-col gap-3">
        {messages.map((m, i) => {
          const key = m.stepId !== undefined && m.stepId === result.keyStepId;
          return (
            <li key={i} className={`rounded-xl p-3 ${m.from === "user" ? "ml-10 bg-[#1f1f1d] text-white" : "mr-10 bg-white"} ${key ? "border-4 border-[#b00000]" : ""}`}>
              {key && <strong className="block text-[#b00000]">{strings.stopHere[lang]}</strong>}
              {m.text}
            </li>
          );
        })}
      </ol>
      {question ? (
        <p className="text-xl font-bold">{question[lang]}</p>
      ) : (
        result.trust === "calibrated" && <p className="text-xl font-bold">{strings.wellDone[lang]}</p>
      )}
      <p>{scenario.debrief[lang]}</p>
      <button className={primary} onClick={onNext}>{strings.showResult[lang]}</button>
    </>
  );
}
