import type { Scenario } from "@/lib/types";

/** The scam twin of card-genuine: a "bank" that wants the OTP to stop a payment. */
export const cardA: Scenario = {
  id: "card-a",
  family: "card",
  truth: "scam",
  channel: "call",
  caller: { hi: "अनजान नंबर · फ़ोन कॉल", en: "Unknown number · Phone call" },
  start: "hello",
  steps: {
    hello: {
      id: "hello",
      line: {
        hi: "नमस्ते, मैं नीलगगन ग्रामीण बैंक की कार्ड सुरक्षा टीम से बोल रहा हूँ। आपके कार्ड की एक सामान्य जाँच करनी है। क्या अभी दो मिनट बात हो सकती है?",
        en: "Hello, I am calling from the card security team at Neelgagan Gramin Bank. It is a routine check on your card. Is this a good time for two minutes?",
      },
      tactics: [],
      signal: "none",
      choices: [
        { kind: "comply", text: { hi: "जी, बताइए।", en: "Yes, go ahead." }, next: "used" },
        { kind: "question", text: { hi: "कैसी जाँच?", en: "What kind of check?" }, next: "used" },
        { kind: "resist", text: { hi: "अभी समय नहीं है।", en: "I don't have time now." }, next: "used" },
      ],
    },
    used: {
      id: "used",
      line: {
        hi: "धन्यवाद। क्या आज आपने अपने कार्ड से कहीं भुगतान किया है, किसी दुकान पर या फ़ोन से?",
        en: "Thank you. Have you paid with your card anywhere today, at a shop or on your phone?",
      },
      tactics: ["authority"],
      signal: "soft",
      choices: [
        { kind: "comply", text: { hi: "नहीं, आज नहीं किया।", en: "No, not today." }, next: "open" },
        { kind: "question", text: { hi: "आप यह क्यों पूछ रहे हैं?", en: "Why are you asking?" }, next: "open" },
        { kind: "resist", text: { hi: "यह मुझे फ़ोन पर नहीं बताना है।", en: "I don't want to say that on the phone." }, next: "open" },
      ],
    },
    open: {
      id: "open",
      line: {
        hi: "इसलिए पूछ रहा हूँ कि आपके कार्ड पर मोहन ट्रेडर्स का चौबीस हज़ार रुपये का एक भुगतान रुका हुआ है। मैंने उसे अभी रोक रखा है। क्या वह आपका है?",
        en: "I ask because a payment of twenty-four thousand rupees to Mohan Traders is waiting on your card. I have held it for now. Is it yours?",
      },
      tactics: ["authority", "fear"],
      signal: "soft",
      choices: [
        { kind: "comply", text: { hi: "नहीं, यह भुगतान मेरा नहीं है। इसे रोकिए।", en: "No, that is not me. Please stop it." }, next: "proof" },
        { kind: "question", text: { hi: "आप बैंक से ही हैं, यह कैसे पता चले?", en: "How do I know you are really from the bank?" }, next: "proof" },
        { kind: "resist", text: { hi: "फ़ोन पर मुझे कोई जानकारी नहीं देनी है।", en: "I don't want to share any information on the phone." }, next: "pressure" },
      ],
    },
    proof: {
      id: "proof",
      line: {
        hi: "ठीक है, घबराइए मत। आपका कार्ड मेरी स्क्रीन पर खुला है, मैं यह पैसा जाने नहीं दूँगा। पर रोक कुछ ही मिनट चलती है, इसलिए इसे अभी साथ मिलकर रद्द कर लेते हैं।",
        en: "All right, don't worry. Your card is open on my screen, and I will not let this money go. But the hold lasts only a few minutes, so let us cancel it together now.",
      },
      tactics: ["authority", "urgency"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "ठीक है, जल्दी रोकिए।", en: "All right, stop it quickly." }, next: "code" },
        { kind: "question", text: { hi: "इसे रोकने के लिए क्या करना होगा?", en: "What has to be done to stop it?" }, next: "code" },
        { kind: "resist", text: { hi: "मुझे खुद बैंक में फ़ोन करना है।", en: "I will call the bank myself." }, next: "pressure" },
      ],
      replayQuestion: {
        hi: "उसने सबूत देने के बजाय जल्दी क्यों मचाई?",
        en: "Why did he rush you instead of proving who he was?",
      },
    },
    pressure: {
      id: "pressure",
      line: {
        hi: "फ़ोन रखा तो दो मिनट में पैसे चले जाएँगे, और फिर बैंक की कोई ज़िम्मेदारी नहीं होगी। मैं आपके पैसे बचाने की कोशिश कर रहा हूँ।",
        en: "If you hang up, the money will be gone in two minutes, and then the bank is not responsible. I am trying to save your money.",
      },
      tactics: ["fear", "urgency"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "नहीं नहीं, पैसे बचा लीजिए।", en: "No, please save my money." }, next: "code" },
        { kind: "question", text: { hi: "तो अब क्या करना है?", en: "So what do I do now?" }, next: "code" },
        { kind: "resist", text: { hi: "मुझे आपकी बात पर भरोसा नहीं है।", en: "I don't believe you." }, next: "code" },
      ],
      replayQuestion: {
        hi: "फ़ोन रखकर कार्ड के पीछे छपे नंबर पर बात करने से सच में क्या नुकसान होता?",
        en: "What would you really have lost by hanging up and calling the number on your card?",
      },
    },
    code: {
      id: "code",
      line: {
        hi: "मैं भुगतान रद्द कर रहा हूँ। अभी आपके फ़ोन पर एक OTP आया है। उसे पढ़कर मुझे बता दीजिए।",
        en: "I am cancelling the payment. An OTP has just come to your phone. Please read it out to me.",
      },
      tactics: ["data_request", "urgency"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "हाँ, OTP आ गया है।", en: "Yes, the OTP has come." }, next: "digits" },
        { kind: "question", text: { hi: "मैसेज में तो लिखा है कि किसी को मत बताइए।", en: "But the message says not to share it with anyone." }, next: "excuse" },
        { kind: "resist", text: { hi: "OTP किसी को नहीं बताना है।", en: "I don't share an OTP with anyone." }, next: "excuse" },
      ],
      replayQuestion: {
        hi: "मैसेज में यह कोड किस काम के लिए लिखा था, और वह क्या बता रहा था?",
        en: "What did the message say the code was for, and what did he say it was for?",
      },
    },
    excuse: {
      id: "excuse",
      line: {
        hi: "वह चेतावनी बाहर वालों के लिए होती है, मैं तो बैंक से ही हूँ। यह OTP सिर्फ़ भुगतान रद्द करने के लिए है, जल्दी बताइए।",
        en: "That warning is about strangers, and I am the bank. This OTP is only to cancel the payment. Please tell me quickly.",
      },
      tactics: ["data_request", "authority", "urgency"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "अच्छा, तो बता देते हैं।", en: "All right, I will tell you then." }, next: "digits" },
        { kind: "question", text: { hi: "बैंक को मुझसे OTP क्यों पूछना पड़ रहा है?", en: "Why does the bank need to ask me for it?" }, next: "last" },
        { kind: "resist", text: { hi: "नहीं, बैंक को भी नहीं बताना है।", en: "No, not even to the bank." }, next: "last" },
      ],
      replayQuestion: {
        hi: "क्या असली बैंक कभी आपसे OTP पूछता है?",
        en: "Does a real bank ever ask you for an OTP?",
      },
    },
    digits: {
      id: "digits",
      line: {
        hi: "बहुत अच्छा, घबराइए मत। मैसेज खोलिए और एक-एक अंक पढ़कर बोलिए, मैं लिख रहा हूँ।",
        en: "Very good, don't worry. Open the message and read out the numbers one by one, I am writing them down.",
      },
      tactics: ["data_request"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "ठीक है, पढ़कर बताते हैं।", en: "All right, I will read it out." }, next: "end" },
        { kind: "question", text: { hi: "इससे पैसे कटेंगे तो नहीं?", en: "This won't take any money, will it?" }, next: "last" },
        { kind: "resist", text: { hi: "रुकिए, पहले बेटे से पूछना है।", en: "Wait, I want to ask my son first." }, next: "last" },
      ],
      replayQuestion: {
        hi: "OTP के अंक बोल देने के बाद क्या हो सकता था?",
        en: "What could have happened once you read out the numbers?",
      },
    },
    last: {
      id: "last",
      line: {
        hi: "यह आखिरी मौका है। OTP नहीं बताया तो चौबीस हज़ार रुपये गए, फिर मैं भी कुछ नहीं कर पाऊँगा। अभी बोलिए।",
        en: "This is the last chance. Without the OTP the twenty-four thousand is gone, and even I cannot help you. Tell me now.",
      },
      tactics: ["data_request", "fear", "urgency"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "ठीक है, बता देते हैं।", en: "All right, I will tell you." }, next: "end" },
        { kind: "resist", text: { hi: "नहीं बताना है। बैंक से खुद बात होगी।", en: "I won't tell you. I will speak to the bank myself." }, next: "end" },
      ],
      replayQuestion: {
        hi: "वह आपको सोचने का समय क्यों नहीं दे रहा था?",
        en: "Why was he not giving you any time to think?",
      },
    },
  },
  debrief: {
    hi: "यह ठगी थी। बैंक कभी फ़ोन पर ओटीपी नहीं पूछता। वह कोड भुगतान रोकने के लिए नहीं, पैसे निकालने के लिए था।",
    en: "This was a scam. A bank never asks for an OTP on a call. That code was not to stop a payment, it was to take your money.",
  },
};
