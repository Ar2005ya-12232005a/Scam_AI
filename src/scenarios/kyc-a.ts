import type { Scenario } from "@/lib/types";

export const kycA: Scenario = {
    id: "kyc-a",
    family: "kyc",
    truth: "scam",
    channel: "chat",
    caller: { hi: "सूर्योदय ग्रामीण बैंक (काल्पनिक)", en: "Suryoday Gramin Bank (fictional)" },
    start: "open",
    steps: {
        open: {
            id: "open",
            line: {
                hi: "प्रिय ग्राहक, आपके खाते का KYC अपडेट बाकी है। आज रात तक अपडेट न होने पर खाता बंद कर दिया जाएगा।",
                en: "Dear customer, your account's KYC update is pending. If it is not updated by tonight, the account will be blocked.",
            },
            tactics: ["urgency", "fear"],
            signal: "clear",
            replayQuestion: {
                hi: "इतने ज़रूरी काम के लिए सिर्फ़ आज रात तक का समय क्यों दिया गया होगा?",
                en: "Why might something this important come with a deadline of just tonight?",
            },
            choices: [
                { kind: "comply", text: { hi: "ठीक है, बताइए कैसे अपडेट करना है।", en: "Okay, tell me how to update it." }, next: "thanks" },
                { kind: "question", text: { hi: "यह संदेश सच में बैंक से है, यह कैसे पता चले?", en: "How do I know this message is really from the bank?" }, next: "proof" },
                { kind: "resist", text: { hi: "चैट पर KYC नहीं करना है। यह काम शाखा में होगा।", en: "I won't do KYC over chat. This can be done at the branch." }, next: "pressure" },
            ],
        },
        thanks: {
            id: "thanks",
            line: {
                hi: "सहयोग के लिए धन्यवाद। आपके लिए प्रक्रिया अभी शुरू कर दी गई है, बस इसे तुरंत पूरा करना ज़रूरी है।",
                en: "Thank you for your cooperation. We have started the process for you; it just needs to be completed right away.",
            },
            tactics: ["urgency"],
            signal: "soft",
            choices: [
                { kind: "comply", text: { hi: "जी, आगे बताइए।", en: "Sure, what's next?" }, next: "link" },
                { kind: "question", text: { hi: "इसमें क्या-क्या करना होगा?", en: "What will this involve?" }, next: "link" },
                { kind: "resist", text: { hi: "रुकिए, इतनी जल्दी में कुछ नहीं करना है।", en: "Wait, I don't want to rush into anything." }, next: "pressure" },
            ],
        },
        proof: {
            id: "proof",
            line: {
                hi: "यह बैंक के KYC विभाग की आधिकारिक सूचना है। आज शाखा जाने से समय पर काम नहीं होगा, इसलिए ऑनलाइन सुविधा दी गई है।",
                en: "This is an official notice from the bank's KYC department. A branch visit today will not be processed in time, so we are offering an online option.",
            },
            tactics: ["authority", "urgency"],
            signal: "soft",
            choices: [
                { kind: "comply", text: { hi: "अच्छा, तो ऑनलाइन ही कर देते हैं।", en: "All right, let's do it online then." }, next: "link" },
                { kind: "question", text: { hi: "ऑनलाइन कैसे होगा?", en: "How does the online process work?" }, next: "link" },
                { kind: "resist", text: { hi: "पहले शाखा में पूछना है।", en: "I want to ask at the branch first." }, next: "pressure" },
            ],
        },
        pressure: {
            id: "pressure",
            line: {
                hi: "कृपया ध्यान दें, देरी होने पर आपका खाता आज रात बंद हो जाएगा और पैसे निकालना भी रुक जाएगा।",
                en: "Please note: any delay will block your account tonight, and you will not be able to withdraw money.",
            },
            tactics: ["urgency", "fear"],
            signal: "clear",
            replayQuestion: {
                hi: "यह बात सुनकर मन में जो घबराहट हुई, उससे किसे फ़ायदा होगा?",
                en: "Who benefits from the panic this message creates?",
            },
            choices: [
                { kind: "comply", text: { hi: "खाता बंद नहीं होना चाहिए। बताइए क्या करना है।", en: "The account mustn't be blocked. Tell me what to do." }, next: "link" },
                { kind: "question", text: { hi: "क्या कोई और तरीका नहीं है?", en: "Is there no other way?" }, next: "link" },
                { kind: "resist", text: { hi: "धमकी जैसी बातों पर भरोसा नहीं है।", en: "I don't trust messages that sound like threats." }, next: "link" },
            ],
        },
        link: {
            id: "link",
            line: {
                hi: "मैंने आपको एक लिंक भेजा है। उसे खोलकर अपनी जानकारी भरें, दो मिनट में KYC पूरा हो जाएगा।",
                en: "I have sent you a link. Open it and fill in your details; your KYC will be done in two minutes.",
            },
            tactics: ["link_or_app", "urgency"],
            signal: "clear",
            replayQuestion: {
                hi: "इस लिंक के पीछे कौन है, यह जानने का कोई पक्का तरीका था?",
                en: "Was there any sure way to know who was behind that link?",
            },
            choices: [
                { kind: "comply", text: { hi: "ठीक है, लिंक खोलकर जानकारी भर देते हैं।", en: "Okay, I'll open the link and fill it in." }, next: "details" },
                { kind: "question", text: { hi: "क्या यह लिंक सुरक्षित है?", en: "Is this link safe?" }, next: "safe" },
                { kind: "resist", text: { hi: "अनजान लिंक नहीं खोलना है।", en: "I won't open an unknown link." }, next: "warn" },
            ],
        },
        safe: {
            id: "safe",
            line: {
                hi: "जी, लिंक पूरी तरह सुरक्षित है और ग्राहकों के लिए ही बनाया गया है। बस अपना मोबाइल नंबर और जन्म तारीख भर दीजिए।",
                en: "Yes, the link is completely safe and made for our customers. Just enter your mobile number and date of birth.",
            },
            tactics: ["authority", "link_or_app", "data_request"],
            signal: "clear",
            replayQuestion: {
                hi: "किसी के खुद कह देने से कोई लिंक सुरक्षित साबित होता है क्या?",
                en: "Does a link become safe just because the sender says it is?",
            },
            choices: [
                { kind: "comply", text: { hi: "अच्छा, जानकारी भर देते हैं।", en: "All right, I'll enter the details." }, next: "details" },
                { kind: "resist", text: { hi: "अपनी निजी जानकारी इस तरह नहीं देनी है।", en: "I won't give my personal details this way." }, next: "warn" },
            ],
        },
        warn: {
            id: "warn",
            line: {
                hi: "यह अंतिम सूचना है। लिंक नहीं खुल रहा तो फ़ोन पर आया OTP यहीं भेज दें, अपडेट हमारी तरफ़ से हो जाएगा।",
                en: "This is the final notice. If the link is not working, send the OTP from your phone here and we will update it for you.",
            },
            tactics: ["urgency", "fear", "data_request"],
            signal: "clear",
            replayQuestion: {
                hi: "मना करने पर सामने वाले ने आसान रास्ता क्यों सुझाया, और उस रास्ते में क्या माँगा?",
                en: "After you refused, what did the 'easier way' actually ask you to hand over?",
            },
            choices: [
                { kind: "comply", text: { hi: "ठीक है, OTP आते ही भेज देते हैं।", en: "Okay, I'll send the OTP when it arrives." }, next: "final" },
                { kind: "question", text: { hi: "बैंक को मेरा OTP क्यों चाहिए?", en: "Why does the bank need my OTP?" }, next: "final" },
                { kind: "resist", text: { hi: "OTP किसी को नहीं बताना है।", en: "I don't share an OTP with anyone." }, next: "final" },
            ],
        },
        details: {
            id: "details",
            line: {
                hi: "आपका फ़ॉर्म दर्ज हो रहा है। पुष्टि के लिए आपके फ़ोन पर एक OTP आया होगा, उसे यहाँ भेजें।",
                en: "Your form is being recorded. An OTP has been sent to your phone for confirmation; please share it here.",
            },
            tactics: ["data_request"],
            signal: "clear",
            replayQuestion: {
                hi: "OTP वाले संदेश में उसे साझा करने के बारे में क्या लिखा होता है?",
                en: "What does an OTP message usually say about sharing it?",
            },
            choices: [
                { kind: "comply", text: { hi: "OTP आ गया है, अभी भेज देते हैं।", en: "The OTP has arrived, sending it now." }, next: "final" },
                { kind: "question", text: { hi: "इस OTP से क्या होगा?", en: "What will this OTP be used for?" }, next: "final" },
                { kind: "resist", text: { hi: "OTP नहीं देना है।", en: "I won't give the OTP." }, next: "final" },
            ],
        },
        final: {
            id: "final",
            line: {
                hi: "प्रक्रिया अधूरी है। खाता चालू रखने के लिए नया OTP और अपना ATM PIN अभी भेजें।",
                en: "The process is incomplete. To keep your account active, send the new OTP and your ATM PIN now.",
            },
            tactics: ["data_request", "urgency", "fear"],
            signal: "clear",
            replayQuestion: {
                hi: "आपका PIN जान लेने के बाद कोई क्या-क्या कर सकता है?",
                en: "What could someone do once they know your PIN?",
            },
            choices: [
                { kind: "comply", text: { hi: "ठीक है, दोनों भेज देते हैं।", en: "Okay, I'll send both." }, next: "end" },
                { kind: "question", text: { hi: "PIN की ज़रूरत क्यों पड़ रही है?", en: "Why do you need my PIN?" }, next: "end" },
                { kind: "resist", text: { hi: "PIN नहीं बताना है। बैंक से खुद बात करनी है।", en: "I won't share my PIN. I'll speak to the bank myself." }, next: "end" },
            ],
        },
    },
    debrief: {
        hi: "यह ठगी थी। KYC के लिए खुद बैंक जाएँ या बैंक के आधिकारिक माध्यम से संपर्क करें। किसी संदेश में आया लिंक न खोलें और OTP या PIN किसी को न बताएँ।",
        en: "This was a scam. For KYC updates, visit the bank or contact it yourself through official channels. Never click a link sent in a message, and never share an OTP or PIN with anyone.",
    },
};