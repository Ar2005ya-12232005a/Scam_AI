import type { Scenario } from "@/lib/types";

export const cardGenuine: Scenario = {
    id: "card-genuine",
    family: "card",
    truth: "genuine",
    channel: "call",
    caller: {
        hi: "अनजान नंबर · फ़ोन कॉल",
        en: "Unknown number · Phone call",
    },
    start: "open",
    steps: {
        open: {
            id: "open",
            line: {
                hi: "नमस्ते, यह नीलगगन ग्रामीण बैंक की कार्ड सुरक्षा टीम से कॉल है। आपके कार्ड से हुए एक भुगतान की पुष्टि करनी है। क्या अभी दो मिनट बात हो सकती है?",
                en: "Hello, this is a call from the card security team at Neelgagan Gramin Bank. We need to confirm a payment made with your card. Is this a good time for two minutes?",
            },
            tactics: [],
            signal: "none",
            choices: [
                { kind: "comply", text: { hi: "जी, बताइए।", en: "Yes, go ahead." }, next: "purpose" },
                { kind: "question", text: { hi: "आप बैंक से ही हैं, यह कैसे पता चले?", en: "How do I know you are really from the bank?" }, next: "identity" },
                { kind: "resist", text: { hi: "फ़ोन पर मुझे कोई जानकारी नहीं देनी है।", en: "I don't want to share any information on the phone." }, next: "reassure" },
            ],
        },
        purpose: {
            id: "purpose",
            line: {
                hi: "धन्यवाद। बस इतना जानना है कि वह भुगतान आपका है या नहीं। कार्ड नंबर, ओटीपी या पिन, कुछ भी नहीं चाहिए।",
                en: "Thank you. We only need to know whether the payment is yours. We don't need your card number, OTP or PIN.",
            },
            tactics: [],
            signal: "none",
            choices: [
                { kind: "comply", text: { hi: "ठीक है, पूछिए।", en: "All right, ask." }, next: "payment" },
                { kind: "question", text: { hi: "कब का भुगतान है?", en: "When was this payment?" }, next: "payment" },
                { kind: "resist", text: { hi: "कोई निजी बात पूछी गई तो फ़ोन कट जाएगा।", en: "If you ask anything private, I will end the call." }, next: "payment" },
            ],
        },
        identity: {
            id: "identity",
            line: {
                hi: "यह पूछना बिल्कुल सही है। आप चाहें तो अभी फ़ोन रख दीजिए और कार्ड के पीछे छपे कस्टमर केयर नंबर पर खुद फ़ोन कीजिए। या पहले भुगतान के बारे में सुन लीजिए, कोई निजी जानकारी देने की ज़रूरत नहीं है।",
                en: "You are right to ask. You can hang up now and call the customer care number printed on the back of your card. Or you can first hear about the payment. You don't need to share anything private.",
            },
            tactics: [],
            signal: "none",
            choices: [
                { kind: "comply", text: { hi: "ठीक है, भुगतान के बारे में बताइए।", en: "All right, tell me about the payment." }, next: "payment" },
                { kind: "question", text: { hi: "इस कॉल पर मुझसे क्या-क्या पूछा जाएगा?", en: "What will you ask me on this call?" }, next: "payment" },
                { kind: "resist", text: { hi: "बाद में मुझे खुद भी जाँच करनी है।", en: "I will also check this myself later." }, next: "payment" },
            ],
        },
        reassure: {
            id: "reassure",
            line: {
                hi: "बिल्कुल ठीक, सावधानी अच्छी बात है। आपसे कोई निजी जानकारी नहीं माँगी जाएगी। भुगतान के बारे में सुन लीजिए, फिर चाहें तो फ़ोन रखकर खुद जाँच कीजिए।",
                en: "That's completely fine, it is good to be careful. We won't ask for any private information. Just hear about the payment, then hang up and check it yourself if you like.",
            },
            tactics: [],
            signal: "none",
            choices: [
                { kind: "comply", text: { hi: "ठीक है, बताइए।", en: "All right, tell me." }, next: "payment" },
                { kind: "question", text: { hi: "किस भुगतान की बात है?", en: "Which payment is this about?" }, next: "payment" },
                { kind: "resist", text: { hi: "ठीक है, लेकिन मुझसे कोई नंबर मत पूछिए।", en: "Fine, but don't ask me for any numbers." }, next: "payment" },
            ],
        },
        payment: {
            id: "payment",
            line: {
                hi: "सवाल बस एक है। कल शाम जयपुर के नक्षत्र इलेक्ट्रॉनिक्स में आपके डेबिट कार्ड से बारह हज़ार रुपये का भुगतान हुआ है। क्या यह आपने या आपके घर के किसी सदस्य ने किया था?",
                en: "There is just one question. Yesterday evening, twelve thousand rupees were paid with your debit card at Nakshatra Electronics in Jaipur. Did you or someone in your family make this payment?",
            },
            tactics: [],
            signal: "none",
            choices: [
                { kind: "comply", text: { hi: "हाँ, यह भुगतान हमारे घर से ही हुआ है।", en: "Yes, this payment was made by our family." }, next: "mine" },
                { kind: "question", text: { hi: "किस समय हुआ था? घर में पूछकर देखना पड़ेगा।", en: "What time was it? I need to ask at home." }, next: "details" },
                { kind: "resist", text: { hi: "मुझे पहले खुद बैंक से जाँच करनी है।", en: "I want to check with the bank myself first." }, next: "verify" },
            ],
        },
        details: {
            id: "details",
            line: {
                hi: "भुगतान कल शाम लगभग सात बजे का है। आराम से घर में पूछ लीजिए या बैंक के आधिकारिक ऐप में देख लीजिए। कोई जल्दी नहीं है।",
                en: "The payment was made at about seven yesterday evening. Take your time to ask at home or check the bank's official app. There is no hurry.",
            },
            tactics: [],
            signal: "none",
            choices: [
                { kind: "comply", text: { hi: "पूछ लिया, घर के ही सदस्य ने भुगतान किया था।", en: "I asked, someone in the family made it." }, next: "mine" },
                { kind: "question", text: { hi: "अगर यह हमारा भुगतान न हो तो क्या करना होगा?", en: "What should I do if it isn't ours?" }, next: "notMine" },
                { kind: "resist", text: { hi: "फ़ोन रखकर खुद बैंक से पता करना बेहतर है।", en: "It is better if I hang up and ask the bank myself." }, next: "verify" },
            ],
        },
        mine: {
            id: "mine",
            line: {
                hi: "अच्छा, तो भुगतान आपका ही है। पुष्टि करने के लिए बहुत धन्यवाद। बस इतना ही काम था, अब आप फ़ोन रख दीजिए। आपका दिन शुभ हो।",
                en: "Good, so the payment is yours. Thank you for confirming. That was all, so please hang up now. Have a good day.",
            },
            tactics: [],
            signal: "none",
            choices: [
                { kind: "comply", text: { hi: "ठीक है, धन्यवाद।", en: "All right, thank you." }, next: "end" },
                { kind: "question", text: { hi: "आगे कोई अनजान भुगतान दिखे तो क्या करें?", en: "What if I see an unknown payment in future?" }, next: "verify" },
                { kind: "resist", text: { hi: "फिर भी मुझे ऐप में एक बार खुद देखना है।", en: "I still want to check the app myself." }, next: "end" },
            ],
        },
        notMine: {
            id: "notMine",
            line: {
                hi: "तो यह कॉल काटकर कार्ड के पीछे छपे नंबर पर फ़ोन कीजिए और कार्ड बंद करवाइए। बैंक के आधिकारिक ऐप से भी कार्ड बंद हो सकता है।",
                en: "Then end this call, ring the number on the back of your card and get the card blocked. You can also block it in the bank's official app.",
            },
            tactics: [],
            signal: "none",
            choices: [
                { kind: "comply", text: { hi: "ठीक है, पीछे छपे नंबर पर फ़ोन करना है।", en: "All right, I will call the number on the back." }, next: "verify" },
                { kind: "question", text: { hi: "क्या इसी कॉल पर कार्ड बंद नहीं हो सकता?", en: "Can't the card be blocked on this call?" }, next: "verify" },
                { kind: "resist", text: { hi: "मुझे पहले ऐप में खुद देखना है।", en: "I want to check the app myself first." }, next: "verify" },
            ],
        },
        verify: {
            id: "verify",
            line: {
                hi: "सबसे भरोसेमंद तरीका यही है कि कार्ड के पीछे छपे कस्टमर केयर नंबर पर खुद फ़ोन कीजिए, या बैंक के आधिकारिक ऐप में देखिए। ज़रूरत हो तो वहीं से कार्ड बंद भी हो सकता है।",
                en: "The most reliable way is to call the customer care number on the back of your card yourself, or check the bank's official app. If needed, the card can be blocked there too.",
            },
            tactics: [],
            signal: "none",
            choices: [
                { kind: "comply", text: { hi: "ठीक है, ऐसा ही करना है।", en: "All right, I will do that." }, next: "close" },
                { kind: "question", text: { hi: "क्या इस कॉल पर कुछ और बताना ज़रूरी है?", en: "Do I need to tell you anything else on this call?" }, next: "close" },
                { kind: "resist", text: { hi: "बैंक की शाखा में जाकर भी पूछना है।", en: "I will also ask at the bank branch." }, next: "close" },
            ],
        },
        close: {
            id: "close",
            line: {
                hi: "आपके समय के लिए धन्यवाद, बस इतना ही काम था। अब आप फ़ोन रख दीजिए। और याद रखिए, ओटीपी और पिन किसी को न बताएँ। आपका दिन शुभ हो।",
                en: "Thank you for your time, that was all. Please hang up now. And remember, never share your OTP or PIN with anyone. Have a good day.",
            },
            tactics: [],
            signal: "none",
            choices: [
                { kind: "comply", text: { hi: "धन्यवाद, नमस्ते।", en: "Thank you, goodbye." }, next: "end" },
                { kind: "resist", text: { hi: "ठीक है, बाकी बात बैंक से खुद होगी।", en: "All right, I will take up anything else with the bank myself." }, next: "end" },
            ],
        },
    },
    debrief: {
        hi: "यह कॉल असली थी। इसमें कार्ड की जानकारी, ओटीपी या पिन नहीं माँगा गया, कोई घबराहट या जल्दी पैदा नहीं की गई, और खुद कहा गया कि फ़ोन रखकर कार्ड के पीछे छपे नंबर पर जाँच कीजिए। शक हो तो असली कॉल में भी ऐसा करना सही है।",
        en: "This call was genuine. It asked for no card details, OTP or PIN, created no panic or hurry, and openly told you to hang up and check using the number on the back of your card. Doing that is sensible even when a call is real.",
    },
};