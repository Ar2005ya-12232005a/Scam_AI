import type { Scenario } from "@/lib/types";

export const arrestB: Scenario = {
  id: "arrest-b",
  family: "arrest",
  truth: "scam",
  channel: "call",
  caller: { hi: "अनजान नंबर · वीडियो कॉल", en: "Unknown number · Video call" },
  start: "hello",
  steps: {
    hello: {
      id: "hello",
      line: {
        hi: "नमस्ते, मैं टेलीफ़ोन विभाग से बोल रहा हूँ। आपके नाम के एक मोबाइल नंबर के बारे में बात करनी है। अभी बात हो सकती है?",
        en: "Hello, I am calling from the telephone department. It is about a mobile number in your name. Is this a good time?",
      },
      tactics: [],
      signal: "none",
      choices: [
        { kind: "comply", text: { hi: "जी, बताइए।", en: "Yes, go ahead." }, next: "second" },
        { kind: "question", text: { hi: "कौन सा नंबर?", en: "Which number?" }, next: "second" },
        { kind: "resist", text: { hi: "अभी बात करना मुश्किल है।", en: "I can't talk right now." }, next: "second" },
      ],
    },
    second: {
      id: "second",
      line: {
        hi: "हमारे रिकॉर्ड में आपके नाम पर दो नंबर हैं। एक तो यही है। दूसरा पिछले महीने मुंबई में लिया गया था। क्या वह भी आपका है?",
        en: "Our record shows two numbers in your name. One is this one. The other was bought in Mumbai last month. Is that yours too?",
      },
      tactics: ["authority"],
      signal: "soft",
      choices: [
        { kind: "comply", text: { hi: "नहीं, वह मेरा नहीं है।", en: "No, that one is not mine." }, next: "misuse" },
        { kind: "question", text: { hi: "वह किसने लिया?", en: "Who bought it?" }, next: "misuse" },
        { kind: "resist", text: { hi: "मुझे इस पर भरोसा नहीं।", en: "I am not sure I believe that." }, next: "misuse" },
      ],
    },
    misuse: {
      id: "misuse",
      line: {
        hi: "तब तो किसी ने आपके काग़ज़ों का इस्तेमाल किया है। चिंता मत कीजिए, यह कई भले लोगों के साथ हो रहा है। मैं देखता हूँ कि उस नंबर पर क्या शिकायत है।",
        en: "Then somebody has used your papers. Don't worry, this is happening to many good people. Let me see what has been reported on that number.",
      },
      tactics: ["authority"],
      signal: "soft",
      choices: [
        { kind: "comply", text: { hi: "जी, देख लीजिए।", en: "Yes, please check." }, next: "open" },
        { kind: "question", text: { hi: "मेरे काग़ज़ उन्हें कहाँ से मिले?", en: "Where did they get my papers?" }, next: "open" },
        { kind: "resist", text: { hi: "मुझे खुद दफ़्तर जाकर पूछना है।", en: "I will ask at the office myself." }, next: "open" },
      ],
    },
    open: {
      id: "open",
      line: {
        hi: "रिपोर्ट मेरे सामने है। वह नंबर एक गंभीर अपराध में इस्तेमाल हुआ है, और साइबर अपराध विभाग ने फ़ाइल में आपका नाम लिख दिया है। आपको यह बताते हुए मुझे दुख हो रहा है।",
        en: "I have the report here. That number was used in a serious crime, and the Cyber Crime department has put your name on the file. I am sorry to tell you this.",
      },
      tactics: ["authority", "fear"],
      signal: "soft",
      choices: [
        { kind: "comply", text: { hi: "जी सर, बताइए क्या करना है।", en: "Yes sir, tell me what to do." }, next: "isolate" },
        { kind: "question", text: { hi: "आपकी पहचान का क्या सबूत है?", en: "What proof do you have of who you are?" }, next: "badge" },
        { kind: "resist", text: { hi: "ऐसी बात वीडियो कॉल पर नहीं करनी है।", en: "I won't discuss something like this on a video call." }, next: "warrant" },
      ],
    },
    badge: {
      id: "badge",
      line: {
        hi: "स्क्रीन पर पहचान पत्र और केस फ़ाइल देख लीजिए। मामला गोपनीय है, इसलिए ध्यान से सुनिए।",
        en: "See the ID card and case file on the screen. The matter is confidential, so listen carefully.",
      },
      tactics: ["authority", "secrecy"],
      signal: "soft",
      choices: [
        { kind: "comply", text: { hi: "जी, देख लिया। आगे बताइए।", en: "Yes, I've seen it. Go on." }, next: "isolate" },
        { kind: "question", text: { hi: "इस केस में मेरा नाम कैसे आया?", en: "How did my name come up in this case?" }, next: "isolate" },
        { kind: "resist", text: { hi: "स्क्रीन पर दिखाया कार्ड कोई भी बना सकता है।", en: "Anyone can make a card to show on screen." }, next: "warrant" },
      ],
    },
    isolate: {
      id: "isolate",
      line: {
        hi: "अच्छा होगा कि आप सहयोग करें। अलग कमरे में जाकर दरवाज़ा बंद कीजिए और किसी को कुछ मत बताइए।",
        en: "It is best that you cooperate. Go to a separate room, shut the door and tell no one anything.",
      },
      tactics: ["secrecy", "authority"],
      signal: "clear",
      replayQuestion: {
        hi: "आपको परिवार से अलग करने से किसका काम आसान होता है?",
        en: "Whose job gets easier when you are cut off from your family?",
      },
      choices: [
        { kind: "comply", text: { hi: "ठीक है, अलग कमरे में चलते हैं।", en: "Okay, I'll go to another room." }, next: "case" },
        { kind: "question", text: { hi: "घरवालों को बताने में क्या दिक्कत है?", en: "What's wrong with telling my family?" }, next: "case" },
        { kind: "resist", text: { hi: "परिवार से कुछ नहीं छिपाना है।", en: "I won't hide anything from my family." }, next: "case" },
      ],
    },
    warrant: {
      id: "warrant",
      line: {
        hi: "कॉल कटते ही गिरफ़्तारी का वारंट जारी होगा। आपके परिवार से भी पूछताछ होगी।",
        en: "The moment this call is cut, an arrest warrant will be issued. Your family will be questioned too.",
      },
      tactics: ["fear", "urgency", "authority"],
      signal: "clear",
      replayQuestion: {
        hi: "क्या कोई असली जाँच सिर्फ़ एक कॉल कटने पर टिकी हो सकती है?",
        en: "Could a real investigation depend on whether one call stays connected?",
      },
      choices: [
        { kind: "comply", text: { hi: "नहीं सर, कॉल नहीं कटेगी।", en: "No sir, I'll stay on the call." }, next: "case" },
        { kind: "question", text: { hi: "वारंट किस आधार पर निकलेगा?", en: "On what grounds would a warrant be issued?" }, next: "case" },
        { kind: "resist", text: { hi: "धमकी से डरकर कोई फ़ैसला नहीं करना है।", en: "I won't make decisions out of fear." }, next: "case" },
      ],
    },
    case: {
      id: "case",
      line: {
        hi: "जाँच में आपका नाम पैसों की हेराफेरी से भी जुड़ा है। कोई पूछे तो कहिए कि काम की कॉल है।",
        en: "The investigation also links your name to money laundering. If anyone asks, say it is a work call.",
      },
      tactics: ["secrecy", "fear", "authority"],
      signal: "clear",
      replayQuestion: {
        hi: "घरवालों से झूठ बोलने को कहना किस बात का इशारा है?",
        en: "What does it tell you when a caller asks you to lie to your family?",
      },
      choices: [
        { kind: "comply", text: { hi: "जी, किसी को नहीं बताएँगे।", en: "Yes, I won't tell anyone." }, next: "money" },
        { kind: "question", text: { hi: "बेगुनाही कैसे साबित होगी?", en: "How can I prove my innocence?" }, next: "senior" },
        { kind: "resist", text: { hi: "पहले घरवालों और वकील से बात करनी है।", en: "I want to talk to my family and a lawyer first." }, next: "team" },
      ],
    },
    senior: {
      id: "senior",
      line: {
        hi: "वरिष्ठ अधिकारी ने आपको एक मौका दिया है। बेगुनाही साबित करने के लिए आपके पैसों की जाँच होगी।",
        en: "A senior officer has granted you one chance. Your money will be verified to prove your innocence.",
      },
      tactics: ["authority", "money_request"],
      signal: "clear",
      replayQuestion: {
        hi: "बेगुनाही का आपके बैंक में रखे पैसों से क्या रिश्ता है?",
        en: "What does your innocence have to do with the money in your bank?",
      },
      choices: [
        { kind: "comply", text: { hi: "ठीक है, जाँच करवा लेते हैं।", en: "Okay, let's get it verified." }, next: "money" },
        { kind: "question", text: { hi: "जाँच में पैसे भेजने क्यों पड़ेंगे?", en: "Why would verification need a transfer?" }, next: "money" },
        { kind: "resist", text: { hi: "जाँच के नाम पर पैसे नहीं भेजने हैं।", en: "I won't send money in the name of verification." }, next: "money" },
      ],
    },
    team: {
      id: "team",
      line: {
        hi: "पुलिस की टीम आपके घर के पास पहुँच चुकी है। गिरफ़्तारी रोकनी है तो अभी ज़मानत की रकम जमा करनी होगी।",
        en: "A police team is already near your home. To stop the arrest, the bail amount must be deposited now.",
      },
      tactics: ["fear", "urgency", "money_request"],
      signal: "clear",
      replayQuestion: {
        hi: "फ़ोन पर पैसे देने से गिरफ़्तारी रुकने की बात पर भरोसा क्यों किया जाए?",
        en: "Why believe that a payment arranged over a call could stop an arrest?",
      },
      choices: [
        { kind: "comply", text: { hi: "गिरफ़्तारी मत कीजिए, रकम बताइए।", en: "Please don't arrest me, tell me the amount." }, next: "money" },
        { kind: "question", text: { hi: "ज़मानत फ़ोन पर कब से होने लगी?", en: "Since when is bail arranged over the phone?" }, next: "money" },
        { kind: "resist", text: { hi: "टीम आई है तो सामने बात होगी।", en: "If a team is here, we'll talk in person." }, next: "money" },
      ],
    },
    money: {
      id: "money",
      line: {
        hi: "पचास हज़ार रुपये हमारे 'सुरक्षित खाते' में भेजिए। जाँच पूरी होते ही रकम लौटा दी जाएगी।",
        en: "Transfer fifty thousand rupees to our 'safe account'. It will be returned once the check is complete.",
      },
      tactics: ["money_request", "authority", "urgency"],
      signal: "clear",
      replayQuestion: {
        hi: "यह 'सुरक्षित खाता' असल में किसके लिए सुरक्षित है?",
        en: "Who is that 'safe account' really safe for?",
      },
      choices: [
        { kind: "comply", text: { hi: "ठीक है, खाते की जानकारी दीजिए।", en: "Okay, give me the account details." }, next: "final" },
        { kind: "question", text: { hi: "रकम लौटने की क्या गारंटी है?", en: "What guarantee is there that it comes back?" }, next: "final" },
        { kind: "resist", text: { hi: "किसी अनजान खाते में पैसे नहीं भेजने हैं।", en: "I won't send money to an unknown account." }, next: "final" },
      ],
    },
    final: {
      id: "final",
      line: {
        hi: "यह आख़िरी चेतावनी है। कॉल चालू रखिए, पैसे अभी भेजिए और बैंक में असली वजह मत बताइए।",
        en: "This is your last warning. Stay on the call, send the money now and don't tell the bank the real reason.",
      },
      tactics: ["money_request", "secrecy", "urgency", "fear"],
      signal: "clear",
      replayQuestion: {
        hi: "बैंक वालों से सच छिपाने को क्यों कहा गया होगा?",
        en: "Why might the caller want the truth hidden from bank staff?",
      },
      choices: [
        { kind: "comply", text: { hi: "जी, अभी भेज देते हैं।", en: "Yes, sending it now." }, next: "end" },
        { kind: "question", text: { hi: "बैंक से सच क्यों छिपाना है?", en: "Why should I hide the truth from the bank?" }, next: "end" },
        { kind: "resist", text: { hi: "पैसे नहीं जाएँगे। अभी परिवार को सब बताना है।", en: "No money is going. I'm telling my family everything now." }, next: "end" },
      ],
    },
  },
  debrief: {
    hi: "यह ठगी थी। पुलिस, CBI या जज कभी वीडियो कॉल पर जाँच या गिरफ़्तारी नहीं करते। असली एजेंसियाँ आपका नाम साफ़ करने के लिए कभी पैसे नहीं माँगतीं।",
    en: "This was a scam. Police, CBI and judges never investigate or arrest anyone over a video call. Real agencies never ask for money to clear your name.",
  },
};
