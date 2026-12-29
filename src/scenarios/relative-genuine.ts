import type { Scenario } from "@/lib/types";

/** A real message from family through someone unknown: nothing to pay, and a way to check. */
export const relativeGenuine: Scenario = {
  id: "relative-genuine",
  family: "transfer",
  truth: "genuine",
  channel: "call",
  caller: { hi: "अनजान नंबर · फ़ोन कॉल", en: "Unknown number · Phone call" },
  start: "open",
  steps: {
    open: {
      id: "open",
      line: {
        hi: "नमस्ते, मैं राहुल के दफ़्तर से अमित बोल रहा हूँ। राहुल का फ़ोन खराब हो गया है, उसने आपको एक बात बताने को कहा है।",
        en: "Hello, this is Amit from Rahul's office. Rahul's phone has stopped working, and he asked me to give you a message.",
      },
      tactics: [],
      signal: "none",
      choices: [
        { kind: "comply", text: { hi: "जी, बताइए।", en: "Yes, please tell me." }, next: "message" },
        { kind: "question", text: { hi: "आपको मेरा नंबर कैसे मिला?", en: "How did you get my number?" }, next: "identity" },
        { kind: "resist", text: { hi: "हम एक-दूसरे को नहीं जानते।", en: "I don't know you." }, next: "identity" },
      ],
    },
    identity: {
      id: "identity",
      line: {
        hi: "आपका पूछना सही है। राहुल ने ही नंबर दिया है। आप चाहें तो फ़ोन रखकर उसके दफ़्तर के पुराने नंबर पर खुद पूछ सकते हैं।",
        en: "You are right to ask. Rahul gave me the number. If you like, hang up and ask at his office on the number you already have.",
      },
      tactics: [],
      signal: "none",
      choices: [
        { kind: "comply", text: { hi: "ठीक है, बताइए क्या बात है।", en: "All right, what is the message?" }, next: "message" },
        { kind: "question", text: { hi: "राहुल ठीक तो है?", en: "Is Rahul all right?" }, next: "message" },
        { kind: "resist", text: { hi: "मुझे कोई पैसे नहीं भेजने हैं।", en: "I am not sending any money." }, next: "message" },
      ],
    },
    message: {
      id: "message",
      line: {
        hi: "राहुल बिल्कुल ठीक है। बस आज मीटिंग में देर होगी, तो वह रात नौ बजे तक घर आएगा। आपको कुछ करना नहीं है।",
        en: "Rahul is perfectly fine. His meeting will run late today, so he will be home by nine tonight. You don't need to do anything.",
      },
      tactics: [],
      signal: "none",
      choices: [
        { kind: "comply", text: { hi: "अच्छा, बताने के लिए धन्यवाद।", en: "All right, thank you for telling me." }, next: "close" },
        { kind: "question", text: { hi: "क्या उससे बात हो सकती है?", en: "Can I talk to him?" }, next: "later" },
        { kind: "resist", text: { hi: "मुझे खुद उससे पूछना है।", en: "I will ask him myself." }, next: "later" },
      ],
    },
    later: {
      id: "later",
      line: {
        hi: "वह अभी मीटिंग में है, पर एक घंटे में दफ़्तर के फ़ोन से आपको खुद फ़ोन करेगा। कोई जल्दी नहीं है।",
        en: "He is in the meeting now, but he will call you himself from the office phone in an hour. There is no hurry.",
      },
      tactics: [],
      signal: "none",
      choices: [
        { kind: "comply", text: { hi: "ठीक है, धन्यवाद।", en: "All right, thank you." }, next: "close" },
        { kind: "resist", text: { hi: "ठीक है, हम भी दफ़्तर में पूछ लेंगे।", en: "Fine, I will also ask at the office." }, next: "close" },
      ],
    },
    close: {
      id: "close",
      line: {
        hi: "जी बिल्कुल। मुझे बस यही बताना था, आपके समय के लिए धन्यवाद। अब आप फ़ोन रख सकते हैं, नमस्ते।",
        en: "Of course. That was all I had to tell you, thank you for your time. You can hang up now. Goodbye.",
      },
      tactics: [],
      signal: "none",
      choices: [
        { kind: "comply", text: { hi: "नमस्ते।", en: "Goodbye." }, next: "end" },
        { kind: "resist", text: { hi: "ठीक है, रखते हैं।", en: "All right, I am hanging up." }, next: "end" },
      ],
    },
  },
  debrief: {
    hi: "यह कॉल असली थी। न पैसे माँगे, न कोई जानकारी, न जल्दी मचाई, और खुद जाँचने को कहा। फिर भी पुराने नंबर पर पूछ लेना हमेशा ठीक है।",
    en: "This call was genuine. It asked for no money or details, there was no rush, and he told you how to check. Asking on the number you already have is still always fine.",
  },
};
