"use client";

import type { Lang } from "@/lib/types";
import { Tool } from "./Tool";

const parts = [
  { title: { en: "When you talk", hi: "जब आप बोलते हैं" }, body: { en: "In practice calls and chats, your voice goes to a speech service (Cartesia), which turns it into text. An AI service (Google Gemini) reads that text to work out a reply. We do not keep your voice or your words. Those companies handle them under their own rules.", hi: "अभ्यास कॉल और चैट में आपकी आवाज़ एक स्पीच सेवा (Cartesia) के पास जाती है, जो उसे शब्दों में बदलती है। एक AI सेवा (Google Gemini) जवाब सोचने के लिए उन शब्दों को पढ़ती है। हम आपकी आवाज़ या शब्द नहीं रखते। वे कंपनियाँ अपने नियमों के अनुसार उन्हें सँभालती हैं।" } },
  { title: { en: "If you say a real secret", hi: "अगर आप असली जानकारी बता दें" }, body: { en: "This app looks for numbers like an OTP, PIN or card number and stops them. What you type is checked on your phone, before it is sent. What you speak is first turned into text by the speech service, so please never say real details.", hi: "यह ऐप ओटीपी, पिन या कार्ड नंबर जैसे नंबर पहचानकर रोकने की कोशिश करता है। लिखी हुई बात भेजने से पहले आपके फ़ोन पर ही जाँची जाती है। बोली हुई बात पहले स्पीच सेवा में शब्द बनती है, इसलिए असली जानकारी कभी मत बोलिए।" } },
  { title: { en: "What stays on this phone", hi: "क्या इसी फ़ोन में रहता है" }, body: { en: "Your practice results, the messages you have seen and the number of the person you trust.", hi: "आपके अभ्यास के नतीजे, देखे हुए मैसेज और आपके भरोसे वाले व्यक्ति का नंबर।" } },
  { title: { en: "What your family can see", hi: "परिवार को क्या दिखता है" }, body: { en: "Nothing, unless you say yes on a link they sent you. Then they see when you practised, what you decided and the signs you missed, never your conversations. They can also open this with a private link of their own, so anyone they give that link to can see it. You can stop at any time, and what was shared is deleted.", hi: "कुछ नहीं, जब तक आप उनके भेजे लिंक पर हाँ न कहें। तब उन्हें दिखता है कि आपने कब अभ्यास किया, क्या फ़ैसला लिया और कौन से संकेत छूटे। आपकी बातचीत कभी नहीं दिखती। वे इसे अपने निजी लिंक से भी खोल सकते हैं, इसलिए जिसे वे वह लिंक दें, वह भी देख सकता है। आप इसे कभी भी बंद कर सकते हैं, और साझा किए नतीजे मिट जाते हैं।" } },
  { title: { en: "What this app is not", hi: "यह ऐप क्या नहीं है" }, body: { en: "It is practice and general advice. It is not a bank, the police or a government service, and it cannot promise that a call or message is safe.", hi: "यह अभ्यास और आम सलाह है। यह कोई बैंक, पुलिस या सरकारी सेवा नहीं है, और किसी कॉल या मैसेज के सुरक्षित होने का वादा नहीं कर सकता।" } },
];

export const PrivacyView = ({ lang }: { lang: Lang }) => (
  <Tool initialLang={lang}>
    {(now) => (
      <>
        <h1>{now === "hi" ? "आपकी निजी जानकारी" : "Your privacy"}</h1>
        {parts.map((p) => <div className="card" key={p.title.en}><h2>{p.title[now]}</h2><p>{p.body[now]}</p></div>)}
      </>
    )}
  </Tool>
);
