import type { Scenario } from "@/lib/types";

export const transferB: Scenario = {
    id: "transfer-b",
    family: "transfer",
    truth: "scam",
    channel: "chat",
    caller: { hi: "अनजान नंबर · संदेश", en: "Unknown number · Chat" },
    start: "hello",
    steps: {
        hello: {
            id: "hello",
            line: {
                hi: "नमस्ते, मैं आपके मोहल्ले में डिलीवरी का काम करता हूँ। पिछले हफ़्ते आपकी गली में पार्सल देने आया था। एक मिनट बात हो सकती है?",
                en: "Hello, I do deliveries in your area. I brought a parcel to your lane last week. Do you have a minute?",
            },
            tactics: [],
            signal: "none",
            choices: [
                { kind: "comply", text: { hi: "जी, बताइए।", en: "Yes, go ahead." }, next: "double" },
                { kind: "question", text: { hi: "मेरा नंबर कैसे मिला?", en: "How did you get my number?" }, next: "double" },
                { kind: "resist", text: { hi: "मुझे याद नहीं है।", en: "I don't remember you." }, next: "double" },
            ],
        },
        double: {
            id: "double",
            line: {
                hi: "दवा का बिल भर रहा था, और पैसे दो बार कट गए। दुकान वाले ने बताया कि एक भुगतान किसी गलत नंबर पर चला गया।",
                en: "I was paying a medicine bill, and the money went out twice. The shopkeeper told me one payment went to a wrong number.",
            },
            tactics: ["guilt"],
            signal: "soft",
            choices: [
                { kind: "comply", text: { hi: "अरे, यह तो बुरा हुआ।", en: "Oh, that is bad luck." }, next: "plea" },
                { kind: "question", text: { hi: "इसमें मुझसे क्या मदद चाहिए?", en: "What can I do about it?" }, next: "plea" },
                { kind: "resist", text: { hi: "यह आप बैंक से पूछिए।", en: "Ask your bank about that." }, next: "plea" },
            ],
        },
        plea: {
            id: "plea",
            line: {
                hi: "वह नंबर आपका है। दो हज़ार चार सौ रुपये थे, मेरी दो दिन की कमाई। दुकान बंद होने वाली है, अभी लौटा देंगे तो दवा मिल जाएगी।",
                en: "That number is yours. It was two thousand four hundred rupees, two days of my earnings. The shop is about to close, so if you return it now I can still get the medicine.",
            },
            tactics: ["guilt", "urgency", "money_request"],
            signal: "clear",
            replayQuestion: {
                hi: "पैसे लौटाने से पहले आपको कौन-सी बात खुद जाँचनी चाहिए?",
                en: "What should you check for yourself before returning any money?",
            },
            choices: [
                { kind: "comply", text: { hi: "ओह, परेशान मत होइए। बताइए कैसे लौटाना है।", en: "Oh, don't worry. Tell me how to return it." }, next: "qr" },
                { kind: "question", text: { hi: "आपको कैसे पता कि पैसे मेरे पास ही आए?", en: "How do you know the money came to me?" }, next: "screenshot" },
                { kind: "resist", text: { hi: "अनजान नंबर के कहने पर मुझे पैसे नहीं भेजने।", en: "I don't send money because an unknown number asks." }, next: "guilt" },
            ],
        },
        screenshot: {
            id: "screenshot",
            line: {
                hi: "यह देखिए, भुगतान का स्क्रीनशॉट भेज दिया है। आपके पड़ोस में ही किसी ने आपका नंबर पहचाना। इससे बड़ा सबूत और क्या चाहिए? जल्दी कीजिए।",
                en: "Look, I have sent a screenshot of the payment. Someone in your neighbourhood recognised your number. What more proof do you need? Please hurry.",
            },
            tactics: ["urgency", "guilt"],
            signal: "soft",
            choices: [
                { kind: "comply", text: { hi: "अच्छा, स्क्रीनशॉट है तो लौटा देते हैं।", en: "Well, if there's a screenshot, I'll return it." }, next: "qr" },
                { kind: "question", text: { hi: "पड़ोस में किसने पहचाना? नाम बताइए।", en: "Who in the neighbourhood recognised it? Give me a name." }, next: "qr" },
                { kind: "resist", text: { hi: "स्क्रीनशॉट तो नकली भी हो सकता है।", en: "A screenshot can easily be fake." }, next: "qr" },
            ],
        },
        guilt: {
            id: "guilt",
            line: {
                hi: "यह मेरी पूरी कमाई है। हिसाब कम निकला तो नौकरी चली जाएगी, और घर पर दवा का इंतज़ार हो रहा है। क्या आप इतनी-सी मदद भी नहीं करेंगे?",
                en: "This is all I have earned. If my accounts come up short I will lose my job, and someone at home is waiting for the medicine. Won't you help even this much?",
            },
            tactics: ["guilt", "fear", "money_request"],
            signal: "soft",
            choices: [
                { kind: "comply", text: { hi: "ठीक है, आपकी नौकरी नहीं जानी चाहिए।", en: "Okay, you shouldn't lose your job over this." }, next: "qr" },
                { kind: "question", text: { hi: "आपने अपने बैंक में शिकायत क्यों नहीं की?", en: "Why haven't you complained to your own bank?" }, next: "qr" },
                { kind: "resist", text: { hi: "बुरा लग रहा है, पर ऐसे पैसे भेजना ठीक नहीं।", en: "I feel bad, but sending money like this isn't right." }, next: "qr" },
            ],
        },
        qr: {
            id: "qr",
            line: {
                hi: "मैंने आपको एक QR कोड भेजा है। पेमेंट ऐप खोलकर इसे स्कैन कीजिए, रकम पहले से भरी है। आसान रिफ़ंड है, बस जल्दी कीजिए।",
                en: "I have sent you a QR code. Open your payment app and scan it, the amount is already filled in. It is an easy refund, just be quick.",
            },
            tactics: ["money_request", "link_or_app", "urgency"],
            signal: "clear",
            replayQuestion: {
                hi: "अनजान व्यक्ति का भेजा QR स्कैन करने पर पैसे किस तरफ़ जाते हैं?",
                en: "Which way does money go when you scan a QR code sent by a stranger?",
            },
            choices: [
                { kind: "comply", text: { hi: "ठीक है, पेमेंट ऐप खोलना पड़ेगा।", en: "Okay, I'll have to open the payment app." }, next: "pin" },
                { kind: "question", text: { hi: "स्कैन करने से पैसे जाएँगे या आएँगे?", en: "Will scanning this send money or receive it?" }, next: "pin" },
                { kind: "resist", text: { hi: "मुझे कोई QR स्कैन नहीं करना।", en: "I am not scanning any QR code." }, next: "request" },
            ],
        },
        pin: {
            id: "pin",
            line: {
                hi: "यह तो बस रिफ़ंड की पुष्टि है। ऐप में अपना UPI PIN डाल दीजिए और काम खत्म। जल्दी, काउंटर वाले रुक नहीं रहे।",
                en: "This is only to confirm the refund. Enter your UPI PIN in the app and you're done. Quick, the people at the counter won't wait.",
            },
            tactics: ["money_request", "data_request", "urgency"],
            signal: "clear",
            replayQuestion: {
                hi: "UPI PIN डालने का असली मतलब क्या होता है?",
                en: "What does entering your UPI PIN actually do?",
            },
            choices: [
                { kind: "comply", text: { hi: "अच्छा, PIN डालने से पुष्टि हो जाएगी?", en: "So entering the PIN will confirm it?" }, next: "rush" },
                { kind: "question", text: { hi: "सिर्फ़ पुष्टि है तो PIN की क्या ज़रूरत?", en: "If it's only a confirmation, why is a PIN needed?" }, next: "request" },
                { kind: "resist", text: { hi: "PIN डालने वाला कोई काम मुझे नहीं करना।", en: "I won't do anything that needs my PIN." }, next: "request" },
            ],
        },
        request: {
            id: "request",
            line: {
                hi: "ठीक है, QR छोड़िए। मैंने एक 'रिफ़ंड रिक्वेस्ट' भेज दी है। उसे खोलकर मंज़ूर कर दीजिए, और तब तक चैट बंद मत कीजिए।",
                en: "Fine, forget the QR code. I have sent a 'refund request'. Open it and approve it, and don't close the chat until you do.",
            },
            tactics: ["money_request", "link_or_app", "urgency"],
            signal: "clear",
            replayQuestion: {
                hi: "'रिफ़ंड' लिखा होने पर भी किसी रिक्वेस्ट को मंज़ूर करने से क्या हो सकता है?",
                en: "What can happen if you approve a request, even one labelled 'refund'?",
            },
            choices: [
                { kind: "comply", text: { hi: "ठीक है, रिक्वेस्ट खोलकर देखनी पड़ेगी।", en: "Okay, I'll have to open the request." }, next: "rush" },
                { kind: "question", text: { hi: "आपके पैसे मेरे खाते में आए भी हैं या नहीं?", en: "Has your money even reached my account?" }, next: "rush" },
                { kind: "resist", text: { hi: "पक्के सबूत के बिना मुझे कुछ मंज़ूर नहीं करना।", en: "I won't approve anything without solid proof." }, next: "rush" },
            ],
        },
        rush: {
            id: "rush",
            line: {
                hi: "बैंक ऐप देखने में समय मत गँवाइए, वहाँ देर से दिखता है। लाइन लगी है और सब मुझे घूर रहे हैं। अभी PIN डालिए!",
                en: "Don't waste time looking at your bank app, it shows up late there. There is a queue and everyone is staring at me. Enter the PIN now!",
            },
            tactics: ["urgency", "guilt", "money_request"],
            signal: "clear",
            replayQuestion: {
                hi: "कोई आपको अपना खाता जाँचने से क्यों रोकेगा?",
                en: "Why would someone stop you from checking your own account?",
            },
            choices: [
                { kind: "comply", text: { hi: "आप घबराइए मत, PIN डालने की कोशिश करनी पड़ेगी।", en: "Don't panic, I'll try entering the PIN." }, next: "final" },
                { kind: "question", text: { hi: "पैसे सच में आए हैं तो जाँचने से क्यों रोक रहे हैं?", en: "If the money really came, why stop me from checking?" }, next: "final" },
                { kind: "resist", text: { hi: "दबाव डालने से बात नहीं बनेगी। मुझे PIN नहीं डालना।", en: "Pressure won't work. I am not entering my PIN." }, next: "final" },
            ],
        },
        final: {
            id: "final",
            line: {
                hi: "पैसे नहीं लौटाए तो आपके खिलाफ़ चोरी की पुलिस शिकायत होगी। आखिरी मौका है, PIN डालकर रकम लौटा दीजिए।",
                en: "If you don't return the money, a police complaint of theft will be filed against you. This is your last chance, enter your PIN and send it back.",
            },
            tactics: ["fear", "authority", "urgency", "money_request"],
            signal: "clear",
            replayQuestion: {
                hi: "मदद की गुहार धमकी में बदल जाए, तो यह किस बात का इशारा है?",
                en: "What does it tell you when a plea for help turns into a threat?",
            },
            choices: [
                { kind: "comply", text: { hi: "झंझट से बचने के लिए लौटा देना ही ठीक लगता है।", en: "Returning it seems the best way to avoid trouble." }, next: "end" },
                { kind: "question", text: { hi: "गलती हुई है तो आपका बैंक इसे क्यों नहीं सुलझा सकता?", en: "If it was a mistake, why can't your bank sort it out?" }, next: "end" },
                { kind: "resist", text: { hi: "अपने बैंक से शिकायत कीजिए। मुझे कुछ नहीं भेजना।", en: "Complain to your bank. I am not sending anything." }, next: "end" },
            ],
        },
    },
    debrief: {
        hi: "यह ठगी थी। पहले कॉल या चैट खत्म करें, फिर अपना बैंक ऐप खुद जाँचें; सिर्फ़ SMS या स्क्रीनशॉट पर भरोसा न करें। सामने वाला इंतज़ार में हो, तब पेमेंट ऐप कभी न खोलें। पैसे पाने के लिए UPI PIN या QR स्कैन की ज़रूरत कभी नहीं होती। अगर सच में गलती से पैसे आए हैं, तो भेजने वाला अपने बैंक के ज़रिए इसे सुलझाए।",
        en: "This was a scam. End the call or chat first, then check your own bank app directly, and never trust an SMS or screenshot alone. Never open a payment app while the caller or sender is waiting. You never need a UPI PIN or a QR scan to receive money. If money really did arrive by mistake, the sender should resolve it through their own bank.",
    },
};