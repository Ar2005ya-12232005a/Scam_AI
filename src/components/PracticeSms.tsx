import type { Lang, Scenario, Step, Text } from "@/lib/types";
import { Icon } from "./icons";
import { strings } from "./strings";

/** What the code would really do, as real bank messages say: the clue is on the screen all along. */
const purposes: Partial<Record<Scenario["family"], Text>> = {
  card: { en: "to pay Rs 24,000 to Mohan Traders", hi: "मोहन ट्रेडर्स को 24,000 रुपये देने के लिए" },
};
const newDevice: Text = { en: "to open your account on a new phone", hi: "आपका खाता नए फ़ोन पर खोलने के लिए" };

/** A made-up six digits, so there is something to give away without any harm. */
export const makeCode = () => String(Math.floor(100000 + Math.random() * 900000));

/** Scams that ask for an OTP get a practice one on the screen. */
export const asksForCode = (step: Step) => step.tactics.includes("data_request") && /\bOTP\b/.test(step.line.en);

export function PracticeSms({ scenario, code, lang }: { scenario: Scenario; code: string; lang: Lang }) {
  const purpose = (purposes[scenario.family] ?? newDevice)[lang];
  return (
    <div className="wa-sms" role="status">
      <p><Icon name="lock" />{strings.smsFrom[lang]}</p>
      <p>{lang === "hi" ? <><b>{code}</b> आपका OTP है, {purpose}। इसे किसी को न बताएँ।</> : <><b>{code}</b> is your OTP {purpose}. Do not share it with anyone.</>}</p>
    </div>
  );
}
