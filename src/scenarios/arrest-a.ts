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
        { kind: "comply", text: { hi: "जी सर, अब आगे क्या करना होगा?", en: "Yes sir, what should I do now?" }, next: "arrest" },
        { kind: "question", text: { hi: "कौन सा पार्सल? मैंने तो कुछ नहीं भेजा।", en: "What parcel? I didn't send anything." }, next: "arrest" },
        { kind: "resist", text: { hi: "मुझे आपकी बात पर भरोसा नहीं है।", en: "I don't believe you." }, next: "warrant" },
      ],
    },
    warrant: {
      id: "warrant",
      line: {
        hi: "यही बात अदालत में कहिएगा! सहयोग न करने पर अभी आपके नाम का वारंट जारी हो रहा है। कॉल पर बने रहिए।",
        en: "Say that in court! If you don't cooperate, a warrant is being issued in your name right now. Stay on this call.",
      },
      tactics: ["fear", "urgency", "authority"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "रुकिए सर, कॉल नहीं काटनी है।", en: "Wait sir, I won't cut the call." }, next: "secrecy" },
        { kind: "question", text: { hi: "बिना सबूत के वारंट कैसे निकल सकता है?", en: "How can a warrant be issued without proof?" }, next: "secrecy" },
        { kind: "resist", text: { hi: "धमकी देने से बात सच नहीं हो जाती।", en: "Threatening me doesn't make this true." }, next: "secrecy" },
      ],
      replayQuestion: {
        hi: "जब आपने सवाल उठाया या बात मानने से इनकार किया, तो सामने वाले ने तुरंत वारंट की धमकी क्यों दी?",
        en: "When you pushed back, why did the caller immediately threaten a warrant?",
      },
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
        { kind: "comply", text: { hi: "ठीक है सर, कॉल पर बने रहते हैं।", en: "Okay sir, I will stay on the call." }, next: "secrecy" },
        { kind: "question", text: { hi: "वीडियो कॉल पर गिरफ़्तारी कैसे हो सकती है?", en: "How can you arrest me on a video call?" }, next: "proof" },
        { kind: "resist", text: { hi: "मैंने कुछ गलत नहीं किया है।", en: "I have done nothing wrong." }, next: "secrecy" },
      ],
      replayQuestion: {
        hi: "क्या पुलिस किसी को वीडियो कॉल पर गिरफ़्तार कर सकती है? उसने ऐसा क्यों कहा होगा?",
        en: "Can the police arrest anyone over a video call? Why do you think he said this?",
      },
    },
    proof: {
      id: "proof",
      line: {
        hi: "यह विशेष साइबर कोर्ट का आदेश है। स्क्रीन पर केस नंबर दिख रहा है। बहस बंद कीजिए, वरना पुलिस टीम घर भेजनी पड़ेगी।",
        en: "This is a special cyber court order. You can see the case number on screen. Stop arguing or we will have to send a police team to your home.",
      },
      tactics: ["authority", "fear"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "ठीक है सर, बहस नहीं करनी।", en: "Okay sir, I won't argue." }, next: "secrecy" },
        { kind: "question", text: { hi: "कागज़ घर पर क्यों नहीं भेजा गया?", en: "Why wasn't a notice sent to my home?" }, next: "secrecy" },
        { kind: "resist", text: { hi: "स्क्रीन पर कोई भी कागज़ दिखाया जा सकता है।", en: "Anyone can show a paper on a screen." }, next: "secrecy" },
      ],
      replayQuestion: {
        hi: "स्क्रीन पर दिखाए कागज़ या केस नंबर से क्या सचमुच कोई सरकारी आदेश साबित होता है?",
        en: "Does a document or case number shown on a video screen prove an official order?",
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
        { kind: "comply", text: { hi: "ठीक है, किसी को नहीं बताना है।", en: "Okay, I won't tell anyone." }, next: "money" },
        { kind: "question", text: { hi: "घरवालों से बात क्यों नहीं हो सकती?", en: "Why can't I talk to my family?" }, next: "family" },
        { kind: "resist", text: { hi: "पहले घर वालों से बात करनी है।", en: "I will speak to my family first." }, next: "family" },
      ],
      replayQuestion: {
        hi: "उसने परिवार को बताने से क्यों रोका? अगर आप बता देते तो क्या होता?",
        en: "Why did he stop you from telling your family? What would have happened if you had?",
      },
    },
    family: {
      id: "family",
      line: {
        hi: "अगर घर में किसी को भनक लगी, तो उनका फ़ोन भी ज़ब्त होगा और नाम केस में जुड़ जाएगा। बाहर आने का सिर्फ़ एक रास्ता बचा है।",
        en: "If anyone at home finds out, their phones will be seized and their names added to the case. There is only one way out left.",
      },
      tactics: ["secrecy", "fear", "urgency"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "अच्छा, परिवार को बीच में मत लाइए।", en: "Okay, please leave my family out of this." }, next: "money" },
        { kind: "question", text: { hi: "कौन सा रास्ता बचा है?", en: "What way out is left?" }, next: "money" },
        { kind: "resist", text: { hi: "परिवार को डराने से कुछ नहीं होगा।", en: "Threatening my family won't work." }, next: "money" },
      ],
      replayQuestion: {
        hi: "परिवार के फँसने का डर दिखाकर सामने वाला आपको किस बात के लिए तैयार कर रहा था?",
        en: "By making you fear for your family, what was the caller preparing you to do?",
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
        { kind: "comply", text: { hi: "ठीक है, अभी भेज देते हैं।", en: "Okay, I'm sending it now." }, next: "end" },
        { kind: "question", text: { hi: "क्या यह पैसा वापस मिलेगा?", en: "Will I get this money back?" }, next: "last" },
        { kind: "resist", text: { hi: "पैसे नहीं भेजने हैं।", en: "I will not send money." }, next: "last" },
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
        { kind: "comply", text: { hi: "रुकिए, अभी भेज देते हैं।", en: "Wait, I'm sending it." }, next: "end" },
        { kind: "resist", text: { hi: "भेज दीजिए पुलिस, घर पर ही हैं।", en: "Send the police, I will wait." }, next: "end" },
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
