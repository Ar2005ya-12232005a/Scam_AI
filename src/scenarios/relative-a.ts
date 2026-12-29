import type { Scenario } from "@/lib/types";

/** "Your son had an accident": fear for family, money at once, tell nobody. */
export const relativeA: Scenario = {
  id: "relative-a",
  family: "transfer",
  truth: "scam",
  channel: "call",
  caller: { hi: "अनजान नंबर · फ़ोन कॉल", en: "Unknown number · Phone call" },
  start: "hello",
  steps: {
    hello: {
      id: "hello",
      line: {
        hi: "हैलो, क्या मैं राहुल के घर पर बात कर रहा हूँ? मैं विकास बोल रहा हूँ, राहुल के साथ काम करता हूँ।",
        en: "Hello, am I speaking to Rahul's family? This is Vikas, I work with Rahul.",
      },
      tactics: [],
      signal: "none",
      choices: [
        { kind: "comply", text: { hi: "जी हाँ, बोलिए।", en: "Yes, please go on." }, next: "home" },
        { kind: "question", text: { hi: "मेरा नंबर कहाँ से मिला?", en: "How did you get my number?" }, next: "home" },
        { kind: "resist", text: { hi: "मैंने आपको पहचाना नहीं।", en: "I don't know you." }, next: "home" },
      ],
    },
    home: {
      id: "home",
      line: {
        hi: "आपका नंबर राहुल के फ़ोन में मिला। आप अभी घर पर ही हैं न? आपके पास कोई और बैठा है?",
        en: "I found your number in Rahul's phone. Are you at home just now? Is anyone else sitting with you?",
      },
      tactics: [],
      signal: "soft",
      choices: [
        { kind: "comply", text: { hi: "नहीं, अभी घर पर कोई और नहीं है।", en: "No, nobody else is at home." }, next: "open" },
        { kind: "question", text: { hi: "क्यों, क्या हुआ?", en: "Why, what has happened?" }, next: "open" },
        { kind: "resist", text: { hi: "यह आप क्यों पूछ रहे हैं?", en: "Why do you want to know that?" }, next: "open" },
      ],
    },
    open: {
      id: "open",
      line: {
        hi: "आप आराम से बैठ जाइए और मेरी बात सुनिए। दफ़्तर के रास्ते में राहुल का स्कूटर फिसल गया। चोट लगी है, और मैं उसे अस्पताल ले आया हूँ।",
        en: "Please sit down and listen calmly. Rahul's scooter slipped on the way to the office. He is hurt, and I have brought him to the hospital.",
      },
      tactics: ["fear"],
      signal: "soft",
      choices: [
        { kind: "comply", text: { hi: "हे भगवान! वह कैसा है?", en: "Oh God! How is he?" }, next: "care" },
        { kind: "question", text: { hi: "आप कौन हैं? किस अस्पताल में?", en: "Who are you? Which hospital?" }, next: "proof" },
        { kind: "resist", text: { hi: "मुझे राहुल से बात करनी है।", en: "I want to speak to Rahul." }, next: "proof" },
      ],
    },
    care: {
      id: "care",
      line: {
        hi: "वह होश में है और डॉक्टर उसके पास हैं। बार-बार आपका ही नाम ले रहा था। मैं सुबह से उसके साथ ही हूँ, आप चिंता मत कीजिए।",
        en: "He is awake, and the doctor is with him. He kept asking for you. I have been beside him since morning, so please don't worry.",
      },
      tactics: ["fear", "guilt"],
      signal: "soft",
      choices: [
        { kind: "comply", text: { hi: "भगवान का शुक्र है। अब क्या करना है?", en: "Thank God. What do we do now?" }, next: "money" },
        { kind: "question", text: { hi: "उससे मेरी बात करा दीजिए।", en: "Can you let me talk to him?" }, next: "proof" },
        { kind: "resist", text: { hi: "मुझे राहुल के नंबर पर फ़ोन करना है।", en: "I will call Rahul's own number." }, next: "proof" },
      ],
    },
    proof: {
      id: "proof",
      line: {
        hi: "राहुल का फ़ोन टूट गया है और वह अभी बात नहीं कर सकता। उसने ही मुझे आपका नंबर दिया है। अभी सवालों का समय नहीं है।",
        en: "Rahul's phone is broken and he cannot talk right now. He gave me your number himself. There is no time for questions.",
      },
      tactics: ["fear", "urgency"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "ठीक है, बताइए क्या करना है।", en: "All right, tell me what to do." }, next: "money" },
        { kind: "question", text: { hi: "डॉक्टर से बात हो सकती है?", en: "Can I speak to the doctor?" }, next: "money" },
        { kind: "resist", text: { hi: "मुझे पहले उसके नंबर पर फ़ोन करना है।", en: "I will call his number first." }, next: "secret" },
      ],
      replayQuestion: {
        hi: "राहुल से बात क्यों नहीं कराई गई? आप खुद कैसे पता कर सकते थे?",
        en: "Why could you not speak to Rahul? How could you have found out yourself?",
      },
    },
    secret: {
      id: "secret",
      line: {
        hi: "घर में अभी किसी को मत बताइए, सब घबरा जाएँगे। राहुल ने भी यही कहा है। बस आप मदद कर दीजिए।",
        en: "Please don't tell anyone at home yet, everyone will panic. Rahul said the same. Only you can help him.",
      },
      tactics: ["secrecy", "guilt"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "ठीक है, किसी को नहीं बताना है।", en: "All right, I won't tell anyone." }, next: "money" },
        { kind: "question", text: { hi: "घर में क्यों नहीं बता सकते?", en: "Why can't I tell them?" }, next: "money" },
        { kind: "resist", text: { hi: "घर में तो बताना ही पड़ेगा।", en: "I have to tell my family." }, next: "money" },
      ],
      replayQuestion: {
        hi: "घरवालों को बता देते तो उस फ़ोन करने वाले का क्या होता?",
        en: "What would have happened to his plan if you had told the family?",
      },
    },
    money: {
      id: "money",
      line: {
        hi: "डॉक्टर ऑपरेशन शुरू करने के लिए तीस हज़ार रुपये माँग रहे हैं। आप अभी मेरे नंबर पर भेज दीजिए, मैं जमा कर देता हूँ।",
        en: "The doctors want thirty thousand rupees before they operate. Please send it to my number now and I will pay them.",
      },
      tactics: ["money_request", "urgency", "fear"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "ठीक है, अभी भेजते हैं।", en: "All right, I am sending it now." }, next: "end" },
        { kind: "question", text: { hi: "सीधे अस्पताल को पैसे क्यों नहीं दे सकते?", en: "Why can't I pay the hospital directly?" }, next: "guilt" },
        { kind: "resist", text: { hi: "पहले घर वालों से बात करनी है।", en: "I will speak to my family first." }, next: "guilt" },
      ],
      replayQuestion: {
        hi: "पैसे अस्पताल के बजाय उसके अपने नंबर पर क्यों माँगे गए?",
        en: "Why did he want the money on his own number and not at the hospital?",
      },
    },
    guilt: {
      id: "guilt",
      line: {
        hi: "आप यहाँ पूछताछ कर रहे हैं और वहाँ राहुल दर्द में है। अगर देर हुई तो आप खुद को कभी माफ़ नहीं कर पाएँगे।",
        en: "You are asking questions while Rahul is in pain. If this is too late, you will never forgive yourself.",
      },
      tactics: ["guilt", "fear", "urgency"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "नहीं नहीं, अभी भेजते हैं।", en: "No, no, I am sending it." }, next: "last" },
        { kind: "question", text: { hi: "क्या उसकी आवाज़ सुना सकते हैं?", en: "Can you let me hear his voice?" }, next: "last" },
        { kind: "resist", text: { hi: "मुझे खुद पता करना है।", en: "I will find out for myself." }, next: "last" },
      ],
      replayQuestion: {
        hi: "उसने आपको दोषी महसूस क्यों कराया?",
        en: "Why did he try to make you feel guilty?",
      },
    },
    last: {
      id: "last",
      line: {
        hi: "कम से कम दस हज़ार ही अभी भेज दीजिए, बाकी बाद में देख लेंगे। डॉक्टर मेरे सामने खड़े हैं।",
        en: "At least send ten thousand right now, we can see about the rest later. The doctor is standing in front of me.",
      },
      tactics: ["money_request", "urgency"],
      signal: "clear",
      choices: [
        { kind: "comply", text: { hi: "ठीक है, दस हज़ार भेज देते हैं।", en: "All right, I will send ten thousand." }, next: "end" },
        { kind: "resist", text: { hi: "नहीं, पहले राहुल से बात होगी।", en: "No, I will talk to Rahul first." }, next: "end" },
      ],
      replayQuestion: {
        hi: "रकम अचानक इतनी कम कैसे हो गई?",
        en: "How did the amount suddenly become so much smaller?",
      },
    },
  },
  debrief: {
    hi: "यह ठगी थी। वे अपनों का डर दिखाकर तुरंत पैसे माँगते हैं। फ़ोन काटिए और अपने उस व्यक्ति को उसके पुराने नंबर पर खुद फ़ोन कीजिए।",
    en: "This was a scam. They use fear for your family to get money at once. Hang up, and call that person yourself on the number you already have.",
  },
};
