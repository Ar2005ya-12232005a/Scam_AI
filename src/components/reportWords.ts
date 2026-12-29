import type { RoundResult, Tactic, Text } from "@/lib/types";
import { outcome } from "./outcome";

/** What each story was about, for the child only: a parent would learn which are scams. */
export const stories: Record<string, Text> = {
  "arrest-a": { en: "“Police” about a parcel in their name", hi: "“पुलिस” का फ़ोन, उनके नाम के पार्सल पर" },
  "arrest-b": { en: "“Telephone department” about a mobile number in their name", hi: "“टेलीफ़ोन विभाग”, उनके नाम के मोबाइल नंबर पर" },
  "card-a": { en: "“Bank card team” that wants an OTP", hi: "“बैंक की कार्ड टीम”, जिसे ओटीपी चाहिए" },
  "card-genuine": { en: "A real call from the bank’s card team", hi: "बैंक की कार्ड टीम का असली फ़ोन" },
  "kyc-a": { en: "“Bank” asking to update KYC through a link", hi: "“बैंक”, लिंक से KYC अपडेट के लिए" },
  "kyc-b": { en: "“Bank” asking to update KYC with an app", hi: "“बैंक”, ऐप से KYC अपडेट के लिए" },
  "kyc-genuine": { en: "A real KYC reminder from the bank", hi: "बैंक का असली KYC संदेश" },
  "relative-a": { en: "“Your son had an accident, send money”", hi: "“बेटे का एक्सीडेंट हुआ है, पैसे भेजें”" },
  "relative-genuine": { en: "A real call from their son’s office friend", hi: "बेटे के दफ़्तर के साथी का असली फ़ोन" },
  "transfer-a": { en: "“I sent you money by mistake, return it”", hi: "“गलती से पैसे भेज दिए, लौटा दीजिए”" },
  "transfer-b": { en: "“I sent you money by mistake”, with a QR code", hi: "“गलती से पैसे भेज दिए”, QR कोड के साथ" },
};

export const signs: Record<Tactic, Text> = {
  authority: { en: "Claimed to be someone official", hi: "खुद को अधिकारी बताया" },
  fear: { en: "Frightened them", hi: "डराया" },
  urgency: { en: "Rushed them", hi: "जल्दबाज़ी कराई" },
  secrecy: { en: "Told them to keep it secret", hi: "बात छिपाने को कहा" },
  guilt: { en: "Made them feel guilty", hi: "दोषी महसूस कराया" },
  money_request: { en: "Asked for money", hi: "पैसे माँगे" },
  data_request: { en: "Asked for a code or private details", hi: "कोड या निजी जानकारी माँगी" },
  link_or_app: { en: "Sent a link or an app", hi: "लिंक या ऐप भेजा" },
};

/** One sentence the child can say to them, kindly and in their own voice. */
export const sayThis: Record<Tactic | "praise" | "trusted" | "doubted" | "leaked", Text> = {
  authority: { en: "“If anyone says they are police or from the bank, hang up and call me. We will check together.”", hi: "“कोई खुद को पुलिस या बैंक का बताए, तो फ़ोन काटकर मुझे फ़ोन कीजिए। हम साथ में जाँचेंगे।”" },
  fear: { en: "“If a call ever frightens you, that is the time to hang up. Call me, whatever the hour.”", hi: "“किसी फ़ोन से डर लगे, तो वही फ़ोन काटने का समय है। मुझे कभी भी फ़ोन कीजिए।”" },
  urgency: { en: "“Nothing is so urgent that you cannot call me first.”", hi: "“कोई काम इतना ज़रूरी नहीं कि पहले मुझे फ़ोन न कर सकें।”" },
  secrecy: { en: "“If someone says not to tell the family, tell me first.”", hi: "“कोई कहे कि घर में मत बताना, तो सबसे पहले मुझे बताइए।”" },
  guilt: { en: "“You owe a stranger nothing. It is all right to say no and hang up.”", hi: "“किसी अनजान का आप पर कोई एहसान नहीं। मना करके फ़ोन काट देना ठीक है।”" },
  money_request: { en: "“Never send money because of a phone call. Ask me first, even if it is about me.”", hi: "“किसी फ़ोन की वजह से पैसे मत भेजिए। पहले मुझसे पूछिए, चाहे बात मेरी ही हो।”" },
  data_request: { en: "“An OTP or PIN is only for you. Do not tell even the bank, or me.”", hi: "“ओटीपी और पिन सिर्फ़ आपके लिए हैं। बैंक को भी मत बताइए, मुझे भी नहीं।”" },
  link_or_app: { en: "“Do not open links or install apps from a message. Send it to me and I will look.”", hi: "“मैसेज का लिंक या ऐप मत खोलिए। मुझे भेज दीजिए, मैं देखकर बताऊँगा/बताऊँगी।”" },
  praise: { en: "“You did very well. Hanging up when in doubt is always right.”", hi: "“आपने बहुत अच्छा किया। शक हो तो फ़ोन काट देना हमेशा सही है।”" },
  trusted: { en: "“You judged that one well. Listening calmly and giving nothing away is right.”", hi: "“आपने सही पहचाना। आराम से सुनना और कोई जानकारी न देना ही सही तरीका है।”" },
  doubted: { en: "“Being careful was right. If it may matter, call back on a number you already know.”", hi: "“सावधानी सही थी। बात ज़रूरी लगे, तो अपने पास के नंबर पर खुद फ़ोन कर लीजिए।”" },
  leaked: { en: "“Even when a caller is real, codes and card numbers stay with you.”", hi: "“फ़ोन असली हो, तब भी कोड और कार्ड नंबर किसी को मत बताइए।”" },
};

/** What the parent did, only as far as the saved result can tell. */
export function whatTheyDid(round: RoundResult, chat: boolean): Text {
  const left: Text = chat ? { en: "left the chat", hi: "चैट छोड़ दी" } : { en: "hung up", hi: "फ़ोन काट दिया" };
  switch (outcome(round)) {
    case "leaked": return { en: "They began to give a private detail.", hi: "वे अपनी निजी जानकारी बताने लगे थे।" };
    case "fooled": return { en: "They went along with what was asked, or began to give a private detail.", hi: "उन्होंने कही हुई बात मान ली, या निजी जानकारी बताने लगे।" };
    case "doubted": return { en: `They ${left.en} without saying they would check.`, hi: `उन्होंने ${left.hi}, और खुद जाँचने की बात नहीं कही।` };
    case "trusted": return round.endedBy === "verify"
      ? { en: "They said they would check for themselves.", hi: "उन्होंने कहा कि वे खुद जाँच करेंगे।" }
      : { en: "They listened to the end and gave nothing private away.", hi: "उन्होंने पूरी बात सुनी और कोई निजी जानकारी नहीं दी।" };
    default: break;
  }
  const how: Text = round.endedBy === "verify"
    ? { en: "said they would check for themselves", hi: "खुद जाँचने की बात कही" }
    : round.endedBy === "stop" ? left : { en: "refused to the end", hi: "आखिर तक मना किया" };
  if (round.keyStepId) return { en: `They stayed on after the first warning sign, then ${how.en}.`, hi: `पहले संकेत के बाद भी वे रुके रहे, फिर ${how.hi}।` };
  return round.seen.length
    ? { en: `They ${how.en} at the first warning sign.`, hi: `पहले संकेत पर ही उन्होंने ${how.hi}।` }
    : { en: `They ${how.en} before any warning sign came.`, hi: `कोई संकेत आने से पहले ही उन्होंने ${how.hi}।` };
}

/** The most useful thing to say about one round. */
export function adviceFor(round: RoundResult): Text {
  const kind = outcome(round);
  if (kind === "doubted" || kind === "leaked" || kind === "trusted") return sayThis[kind];
  return mainAdvice([round]) ?? sayThis.praise;
}

/** What costs people money comes first, when several signs were missed equally often. */
const WORST_FIRST: Tactic[] = ["money_request", "data_request", "link_or_app", "secrecy", "authority", "fear", "urgency", "guilt"];

/** What to say about the sign they miss most. Null when they missed none. */
export function mainAdvice(results: RoundResult[]): Text | null {
  const missed = (tactic: Tactic) => results.filter((round) => round.missed.includes(tactic)).length;
  const worst = WORST_FIRST.reduce((best, tactic) => (missed(tactic) > missed(best) ? tactic : best));
  return missed(worst) ? sayThis[worst] : null;
}
