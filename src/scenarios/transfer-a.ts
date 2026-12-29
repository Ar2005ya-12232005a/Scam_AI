import type { Scenario } from "@/lib/types";

export const transferA: Scenario = {
    id: "transfer-a",
    family: "transfer",
    truth: "scam",
    channel: "chat",
    caller: { hi: "अनजान नंबर · संदेश", en: "Unknown number · Chat" },
    start: "hello",
    steps: {
        hello: {
            id: "hello",
            line: {
                hi: "नमस्ते, आपको परेशान करने के लिए माफ़ी चाहता हूँ। मुझसे एक गलती हो गई है, क्या एक मिनट बात हो सकती है?",
                en: "Hello, I am sorry to trouble you. I have made a mistake. Can we talk for a minute?",
            },
            tactics: [],
            signal: "none",
            choices: [
                { kind: "comply", text: { hi: "जी, बताइए।", en: "Yes, go ahead." }, next: "digit" },
                { kind: "question", text: { hi: "आप कौन हैं?", en: "Who are you?" }, next: "digit" },
                { kind: "resist", text: { hi: "हमारी तो जान-पहचान नहीं है।", en: "I don't know you." }, next: "digit" },
            ],
        },
        digit: {
            id: "digit",
            line: {
                hi: "मैं अपनी बहन को मम्मी की दवा के पैसे भेज रहा था। नंबर में एक अंक गलत लिख गया, और लगता है कि पैसे आपके पास आ गए।",
                en: "I was sending my sister money for our mother's medicines. I typed one digit wrong, and I think it went to you.",
            },
            tactics: ["guilt"],
            signal: "soft",
            choices: [
                { kind: "comply", text: { hi: "अच्छा, कितने पैसे थे?", en: "Oh, how much was it?" }, next: "open" },
                { kind: "question", text: { hi: "आपको कैसे पता कि मेरे पास आए?", en: "How do you know it came to me?" }, next: "open" },
                { kind: "resist", text: { hi: "मेरे पास कोई पैसे नहीं आए।", en: "No money has come to me." }, next: "open" },
            ],
        },
        open: {
            id: "open",
            line: {
                hi: "पाँच हज़ार रुपये थे। मम्मी अस्पताल में हैं और मेरे पास बस यही बचा था। कृपया लौटा दीजिए, बड़ी मेहरबानी होगी।",
                en: "It was five thousand rupees. My mother is in hospital, and that was all I had left. Please return it, I would be so grateful.",
            },
            tactics: ["guilt", "urgency", "money_request"],
            signal: "soft",
            choices: [
                { kind: "comply", text: { hi: "अरे, चिंता मत कीजिए, अभी लौटा देते हैं।", en: "Oh, don't worry, I'll return it right away." }, next: "thanks" },
                { kind: "question", text: { hi: "पैसे आने का क्या सबूत है?", en: "What proof is there that the money arrived?" }, next: "proof" },
                { kind: "resist", text: { hi: "अपने बैंक से बात कीजिए, यहाँ से पैसे नहीं भेजने हैं।", en: "Talk to your bank. I'm not sending money from here." }, next: "guilt" },
            ],
        },
        thanks: {
            id: "thanks",
            line: {
                hi: "भगवान आपका भला करे! इसी नंबर पर अभी भेज दीजिए, अस्पताल वाले इंतज़ार में हैं।",
                en: "God bless you! Please send it to this number now, the hospital is waiting.",
            },
            tactics: ["guilt", "urgency", "money_request"],
            signal: "clear",
            replayQuestion: {
                hi: "भेजने से पहले कौन-सी बात खुद जाँचना बाकी थी?",
                en: "What still needed checking before sending anything?",
            },
            choices: [
                { kind: "comply", text: { hi: "ठीक है, अभी करते हैं।", en: "Okay, doing it now." }, next: "fakesms" },
                { kind: "question", text: { hi: "पैसे किस समय भेजे थे?", en: "What time did you send the money?" }, next: "fakesms" },
                { kind: "resist", text: { hi: "पहले अपना खाता देखना है, तब तक कुछ नहीं भेजना।", en: "I need to check my account first. Nothing goes until then." }, next: "guilt" },
            ],
        },
        proof: {
            id: "proof",
            line: {
                hi: "यह देखिए, भुगतान का स्क्रीनशॉट भेजा है। आपके फ़ोन पर भी संदेश आया होगा।",
                en: "Look, I've sent a screenshot of the payment. You must have received a message too.",
            },
            tactics: ["urgency"],
            signal: "soft",
            choices: [
                { kind: "comply", text: { hi: "हाँ, स्क्रीनशॉट तो सही लग रहा है।", en: "Yes, the screenshot looks right." }, next: "fakesms" },
                { kind: "question", text: { hi: "संदेश किस नंबर से आया होगा?", en: "Which sender would the message come from?" }, next: "fakesms" },
                { kind: "resist", text: { hi: "स्क्रीनशॉट से कुछ साबित नहीं होता।", en: "A screenshot doesn't prove anything." }, next: "guilt" },
            ],
        },
        fakesms: {
            id: "fakesms",
            line: {
                hi: "संदेश आया है: 'आपके खाते में पाँच हज़ार रुपये जमा हुए।' बैंक ऐप देखने में समय मत गँवाइए, बस लौटा दीजिए।",
                en: "A message has arrived: 'Five thousand rupees credited to your account.' Don't waste time checking the bank app, just send it back.",
            },
            tactics: ["urgency", "money_request"],
            signal: "clear",
            replayQuestion: {
                hi: "सामने वाले को आपका बैंक ऐप देखना क्यों पसंद नहीं आया?",
                en: "Why would the sender not want you to check your bank app?",
            },
            choices: [
                { kind: "comply", text: { hi: "संदेश आ गया है, तो भेज देते हैं।", en: "The message is here, so I'll send it." }, next: "app" },
                { kind: "question", text: { hi: "वापस किस तरह भेजना है?", en: "How should I send it back?" }, next: "app" },
                { kind: "resist", text: { hi: "सिर्फ़ संदेश पर भरोसा नहीं करना है।", en: "I won't rely on a text message alone." }, next: "threat" },
            ],
        },
        guilt: {
            id: "guilt",
            line: {
                hi: "मम्मी की हालत खराब है और आपको शक हो रहा है? किसी गरीब का पैसा रखना अच्छी बात नहीं है।",
                en: "My mother is in a bad way and you're doubting me? It isn't right to keep a poor person's money.",
            },
            tactics: ["guilt", "urgency"],
            signal: "clear",
            replayQuestion: {
                hi: "बुरा महसूस कराने वाली इन बातों में कोई सबूत भी था?",
                en: "Did any of those guilt-inducing words actually prove anything?",
            },
            choices: [
                { kind: "comply", text: { hi: "माफ़ कीजिए, बताइए कैसे लौटाना है।", en: "Sorry, tell me how to return it." }, next: "app" },
                { kind: "question", text: { hi: "किस अस्पताल में भर्ती हैं?", en: "Which hospital is she in?" }, next: "app" },
                { kind: "resist", text: { hi: "पैसा सच में आया है तो बैंक के ज़रिए ही लौटेगा।", en: "If money really came, it will go back through the bank." }, next: "threat" },
            ],
        },
        app: {
            id: "app",
            line: {
                hi: "अपना पेमेंट ऐप खोलिए, मैंने एक अनुरोध भेजा है। चैट पर बने रहिए और बस मंज़ूरी दे दीजिए।",
                en: "Open your payment app, I have sent a request. Stay on the chat and just approve it.",
            },
            tactics: ["urgency", "money_request", "link_or_app"],
            signal: "clear",
            replayQuestion: {
                hi: "किसी के इंतज़ार करते हुए पेमेंट ऐप खोलने में क्या जोखिम है?",
                en: "What is risky about opening a payment app while someone is waiting on you?",
            },
            choices: [
                { kind: "comply", text: { hi: "ऐप खुल गया है, अनुरोध भी दिख रहा है।", en: "The app is open and I can see the request." }, next: "pin" },
                { kind: "question", text: { hi: "मंज़ूरी देने से पैसे किसके खाते से जाएँगे?", en: "If I approve, whose account does the money leave?" }, next: "pin" },
                { kind: "resist", text: { hi: "चैट चलते हुए पेमेंट ऐप नहीं खोलना है।", en: "I won't open a payment app during this chat." }, next: "threat" },
            ],
        },
        threat: {
            id: "threat",
            line: {
                hi: "अगर अभी पैसे नहीं लौटे तो पुलिस में चोरी की शिकायत होगी। आपके पास बस दस मिनट हैं।",
                en: "If the money isn't returned now, a theft complaint will go to the police. You have just ten minutes.",
            },
            tactics: ["fear", "urgency", "money_request"],
            signal: "clear",
            replayQuestion: {
                hi: "विनती अचानक धमकी में क्यों बदल गई?",
                en: "Why did the pleading suddenly turn into a threat?",
            },
            choices: [
                { kind: "comply", text: { hi: "शिकायत मत कीजिए, अभी भेज देते हैं।", en: "Please don't complain, I'll send it now." }, next: "pin" },
                { kind: "resist", text: { hi: "धमकी से पैसे नहीं मिलेंगे।", en: "Threats won't get you any money." }, next: "pin" },
            ],
        },
        pin: {
            id: "pin",
            line: {
                hi: "पैसे लौटाने के लिए अनुरोध पर अपना UPI PIN डाल दीजिए, काम तुरंत हो जाएगा।",
                en: "To return the money, enter your UPI PIN on the request and it will be done at once.",
            },
            tactics: ["data_request", "money_request", "urgency"],
            signal: "clear",
            replayQuestion: {
                hi: "UPI PIN डालने पर पैसा आता है या जाता है?",
                en: "When you enter a UPI PIN, does money come in or go out?",
            },
            choices: [
                { kind: "comply", text: { hi: "अच्छा, PIN डाल देते हैं।", en: "All right, entering the PIN." }, next: "last" },
                { kind: "question", text: { hi: "PIN डालना क्यों ज़रूरी है?", en: "Why is the PIN needed?" }, next: "last" },
                { kind: "resist", text: { hi: "PIN नहीं डालना है।", en: "I won't enter my PIN." }, next: "last" },
            ],
        },
        last: {
            id: "last",
            line: {
                hi: "अनुरोध पूरा नहीं दिख रहा। आख़िरी विनती है, आधे पैसे ही अभी भेज दीजिए, मम्मी का इलाज रुका है।",
                en: "The request doesn't show as complete. One last plea: send at least half now, my mother's treatment has stopped.",
            },
            tactics: ["guilt", "urgency", "money_request"],
            signal: "clear",
            replayQuestion: {
                hi: "रकम आधी कर देने से कहानी ज़्यादा सच्ची हो गई क्या?",
                en: "Did asking for half make the story any more true?",
            },
            choices: [
                { kind: "comply", text: { hi: "ठीक है, आधे पैसे भेज देते हैं।", en: "Okay, I'll send half." }, next: "end" },
                { kind: "question", text: { hi: "अपने बैंक में शिकायत क्यों नहीं करते?", en: "Why not raise it with your own bank?" }, next: "end" },
                { kind: "resist", text: { hi: "चैट बंद करके खुद अपना खाता जाँचना है।", en: "I'm ending this chat and checking my account myself." }, next: "end" },
            ],
        },
    },
    debrief: {
        hi: "यह ठगी थी। पहले कॉल या चैट बंद करें, फिर खुद अपने बैंक ऐप में जाँचें; सिर्फ़ SMS पर भरोसा न करें और सामने वाले के इंतज़ार करते समय पेमेंट ऐप कभी न खोलें। पैसे पाने के लिए UPI PIN कभी नहीं लगता, और गलती से पैसे सच में आए हों तो भेजने वाला अपने बैंक के ज़रिए मामला सुलझाए।",
        en: "This was a scam. End the call or chat first, then check your own bank app; never trust an SMS alone, and never open a payment app while the other person is waiting. You never need a UPI PIN to receive money, and if money really did arrive by mistake, the sender should resolve it through their own bank.",
    },
};