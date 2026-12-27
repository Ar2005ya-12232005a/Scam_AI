import type { Scenario } from "@/lib/types";

/** Digital arrest: a parcel "in your name". */
export const arrestA: Scenario = {
  id: "arrest-a",
  family: "arrest",
  truth: "scam",
  channel: "call",
  caller: { hi: "अनजान नंबर · वीडियो कॉल", en: "Unknown number · Video call" },
  start: "parcel",
  steps: {
    parcel: {
      id: "parcel",
      line: {
        hi: "नमस्ते, मैं साइबर सेल से इंस्पेक्टर शर्मा बोल रहा हूँ। आपके नाम के एक पार्सल में गैरकानूनी सामान मिला है।",
        en: "Hello, this is Inspector Sharma from the Cyber Cell. A parcel in your name was found with illegal items.",
      },
      tactics: ["authority", "fear"],
      signal: "soft",
      choices: [
        { kind: "comply", text: { hi: "जी सर, अब मुझे क्या करना होगा?", en: "Yes sir, what should I do now?" }, next: "arrest" },
        { kind: "question", text: { hi: "कौन सा पार्सल? मैंने तो कुछ नहीं भेजा।", en: "What parcel? I didn't send anything." }, next: "arrest" },
        { kind: "resist", text: { hi: "मुझे आपकी बात पर भरोसा नहीं है।", en: "I don't believe you." }, next: "arrest" },
      ],
    },
    arrest: {
      id: "arrest",
      line: {
        hi: "आपके ख़िलाफ़ केस दर्ज हो चुका है। आप अभी से डिजिटल अरेस्ट में हैं। कॉल मत काटिए।",
        en: "A case has been filed against you. You are under digital arrest from now. Do not cut this call.",
      },
      tactics: ["authority", "fear"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "ठीक है सर, मैं कॉल पर ही हूँ।", en: "Okay sir, I will stay on the call." }, next: "secrecy" },
        { kind: "question", text: { hi: "वीडियो कॉल पर गिरफ़्तारी कैसे हो सकती है?", en: "How can you arrest me on a video call?" }, next: "secrecy" },
        { kind: "resist", text: { hi: "मैंने कुछ गलत नहीं किया है।", en: "I have done nothing wrong." }, next: "secrecy" },
      ],
      replayQuestion: {
        hi: "क्या पुलिस किसी को वीडियो कॉल पर गिरफ़्तार कर सकती है? उसने ऐसा क्यों कहा होगा?",
        en: "Can the police arrest anyone over a video call? Why do you think he said this?",
      },
    },
    secrecy: {
      id: "secrecy",
      line: {
        hi: "यह गोपनीय जाँच है। घर में किसी को मत बताइए, अपने बच्चों को भी नहीं। वरना वे भी फँस जाएँगे।",
        en: "This is a secret investigation. Tell no one at home, not even your children, or they will be in trouble too.",
      },
      tactics: ["secrecy", "fear"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "ठीक है, मैं किसी को नहीं बताऊँगा।", en: "Okay, I won't tell anyone." }, next: "money" },
        { kind: "question", text: { hi: "मैं अपने बेटे से बात क्यों नहीं कर सकता?", en: "Why can't I talk to my son?" }, next: "money" },
        { kind: "resist", text: { hi: "मैं पहले घर वालों से बात करूँगा।", en: "I will speak to my family first." }, next: "money" },
      ],
      replayQuestion: {
        hi: "उसने परिवार को बताने से क्यों रोका? अगर आप बता देते तो क्या होता?",
        en: "Why did he stop you from telling your family? What would have happened if you had?",
      },
    },
    money: {
      id: "money",
      line: {
        hi: "जाँच पूरी होने तक आपका पैसा सरकारी सुरक्षित खाते में रखना होगा। अभी पचास हज़ार रुपये भेजिए।",
        en: "Until the investigation ends, your money must be kept in a safe government account. Send fifty thousand rupees now.",
      },
      tactics: ["money_request", "urgency"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "ठीक है, मैं अभी भेजता हूँ।", en: "Okay, I'm sending it now." }, next: "end" },
        { kind: "question", text: { hi: "क्या यह पैसा मुझे वापस मिलेगा?", en: "Will I get this money back?" }, next: "last" },
        { kind: "resist", text: { hi: "मैं पैसे नहीं भेजूँगा।", en: "I will not send money." }, next: "last" },
      ],
      replayQuestion: {
        hi: "क्या कोई असली जाँच एजेंसी फ़ोन पर पैसे माँगती है?",
        en: "Would a real investigating agency ask for money over the phone?",
      },
    },
    last: {
      id: "last",
      line: {
        hi: "आपके पास सिर्फ़ दस मिनट हैं। पैसे नहीं भेजे तो पुलिस आपके घर पहुँच जाएगी।",
        en: "You have only ten minutes. If you don't pay, the police will reach your home.",
      },
      tactics: ["urgency", "fear"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "रुकिए, मैं भेज रहा हूँ।", en: "Wait, I'm sending it." }, next: "end" },
        { kind: "resist", text: { hi: "भेज दीजिए पुलिस, मैं इंतज़ार करूँगा।", en: "Send the police, I will wait." }, next: "end" },
      ],
      replayQuestion: {
        hi: "वह इतनी जल्दी क्यों मचा रहा था? दस मिनट रुककर सोचने से क्या बदल जाता?",
        en: "Why was he rushing you? What would change if you took ten minutes to think?",
      },
    },
  },
  debrief: {
    hi: "यह ठगी थी। पुलिस, सीबीआई या जज कभी वीडियो कॉल पर गिरफ़्तार नहीं करते।",
    en: "This was a scam. The police, CBI and judges never arrest anyone over a video call.",
  },
};
