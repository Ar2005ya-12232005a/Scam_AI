import { useEffect, useRef } from "react";
import type { SecretKind } from "@/lib/secrets";
import type { Lang, Scenario } from "@/lib/types";
import { Icon } from "./icons";
import { secretNames, secretRules, strings } from "./strings";

interface Props {
  scenario: Scenario;
  secret: SecretKind;
  lang: Lang;
  onNext: () => void;
}

/** The practice stops here, at once, when someone is about to give away a secret. */
export function SecretScreen({ scenario, secret, lang, onNext }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    navigator.vibrate?.([120, 80, 120]);
    heading.current?.focus();
  }, []);
  return (
    <section className="page secret">
      <div className="hero stop">
        <Icon name="hand" />
        <h1 tabIndex={-1} ref={heading}>{strings.secretTitle[lang]}</h1>
        <p>{strings.secretBody[lang].replace("{secret}", secretNames[secret][lang])}</p>
      </div>
      <p className="safety"><Icon name="lock" />{strings.secretSafe[lang]}</p>
      <div className="card tip">
        <h2>{strings.secretTrick[lang]}</h2>
        <p>{scenario.debrief[lang]}</p>
      </div>
      <div className="card">
        <h2>{strings.secretAvoid[lang]}</h2>
        <ol className="rules">
          <li>{secretRules[secret][lang]}</li>
          <li>{strings.ruleHangUp[lang]}</li>
          <li>{strings.ruleCallBack[lang]}</li>
        </ol>
      </div>
      <p className="help"><Icon name="phone" />{strings.secretReal[lang]}</p>
      <button className="primary" onClick={onNext}>{strings.secretNext[lang]}</button>
    </section>
  );
}
