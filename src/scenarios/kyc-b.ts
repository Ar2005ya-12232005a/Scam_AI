import type { Scenario } from "@/lib/types";

export const kycB: Scenario = {
    id: "kyc-b",
    family: "kyc",
    truth: "scam",
    channel: "chat",
    caller: { hi: "नीलगगन ग्रामीण बैंक (काल्पनिक)", en: "Neelgagan Gramin Bank (fictional)" },
    start: "hello",
    steps: {
        hello: {
            id: "hello",
            line: {
                hi: "नमस्ते, यह नीलगगन ग्रामीण बैंक का पेंशन सहायता केंद्र है। क्या इस महीने की पेंशन आपके खाते में आ गई?",
                en: "Hello, this is the pension help desk at Neelgagan Gramin Bank. Has this month's pension reached your account?",
            },
            tactics: [],
            signal: "none",
            choices: [
                { kind: "comply", text: { hi: "देखना पड़ेगा, शायद नहीं।", en: "I will have to look, maybe not." }, next: "look" },
                { kind: "question", text: { hi: "आप क्यों पूछ रहे हैं?", en: "Why do you ask?" }, next: "look" },
                { kind: "resist", text: { hi: "आप कौन हैं?", en: "Who are you?" }, next: "look" },
            ],
        },
        look: {
            id: "look",
            line: {
                hi: "मैं आपका रिकॉर्ड देख रहा हूँ, एक मिनट रुकिए। हाँ, एक छोटी सी दिक्कत दिख रही है। चिंता मत कीजिए, यह यहीं ठीक हो सकती है।",
                en: "Let me look at your record, one minute please. Yes, I can see a small problem. Don't worry, it can be fixed right here.",
            },
            tactics: ["authority"],
            signal: "soft",
            choices: [
                { kind: "comply", text: { hi: "क्या दिक्कत है?", en: "What is the problem?" }, next: "notice" },
                { kind: "question", text: { hi: "मेरा रिकॉर्ड आपके पास कैसे है?", en: "How do you have my record?" }, next: "notice" },
                { kind: "resist", text: { hi: "मुझे शाखा जाकर पूछना है।", en: "I will ask at the branch." }, next: "notice" },
            ],
        },
        notice: {
            id: "notice",
            line: {
                hi: "आपका PAN और KYC मेल नहीं खा रहा, इसलिए पेंशन और सब्सिडी रुकी हुई है। दो घंटे के अंदर दोबारा KYC कर लीजिए। मैंने आपको एक लिंक भेजा है।",
                en: "Your PAN and your KYC do not match, so your pension and subsidy are on hold. Please redo your KYC within two hours. I have sent you a link.",
            },
            tactics: ["urgency", "fear", "link_or_app"],
            signal: "clear",
            replayQuestion: {
                hi: "इस संदेश में किन बातों से आपको सावधान होना चाहिए था?",
                en: "What in this message should have put you on guard?",
            },
            choices: [
                { kind: "comply", text: { hi: "अरे, पेंशन रुक गई? बताइए क्या करना है।", en: "Oh, my pension is stopped? Tell me what to do." }, next: "app" },
                { kind: "question", text: { hi: "आप सच में बैंक से हैं, यह कैसे पता चले?", en: "How do I know you are really from the bank?" }, next: "proof" },
                { kind: "resist", text: { hi: "संदेश में आए लिंक पर मुझे भरोसा नहीं है।", en: "I don't trust links sent in messages." }, next: "threat" },
            ],
        },
        proof: {
            id: "proof",
            line: {
                hi: "यह बैंक की आधिकारिक KYC टीम है और आपका रिकॉर्ड हमारे सामने खुला है। शाखा के चक्कर में हफ़्ते लग जाएँगे, यहाँ दो मिनट में काम हो जाएगा।",
                en: "This is the bank's official KYC team and your record is open in front of us. Going to the branch will take weeks, but here it takes two minutes.",
            },
            tactics: ["authority", "urgency"],
            signal: "soft",
            choices: [
                { kind: "comply", text: { hi: "ठीक है, दो मिनट की बात है तो कर लेते हैं।", en: "Fine, if it takes two minutes, let's do it." }, next: "app" },
                { kind: "question", text: { hi: "मेरे रिकॉर्ड में गड़बड़ी क्या है?", en: "What exactly is wrong in my record?" }, next: "app" },
                { kind: "resist", text: { hi: "सिर्फ़ कह देने से आप बैंक वाले साबित नहीं होते।", en: "Just saying so doesn't prove you are from the bank." }, next: "app" },
            ],
        },
        threat: {
            id: "threat",
            line: {
                hi: "देर हुई तो इस महीने की पेंशन वापस लौट जाएगी और अगली भी अटक सकती है। घर का खर्च रुका तो ज़िम्मेदारी आपकी होगी। हम तो बस मदद करना चाहते हैं।",
                en: "If you delay, this month's pension will be sent back and the next one may get stuck too. If household expenses suffer, that will be on you. We only want to help.",
            },
            tactics: ["fear", "guilt", "urgency"],
            signal: "soft",
            choices: [
                { kind: "comply", text: { hi: "नहीं-नहीं, पेंशन नहीं रुकनी चाहिए। बताइए।", en: "No, the pension must not stop. Tell me." }, next: "app" },
                { kind: "question", text: { hi: "बैंक ने पहले कोई सूचना क्यों नहीं दी?", en: "Why didn't the bank inform me earlier?" }, next: "app" },
                { kind: "resist", text: { hi: "डराने से मुझे आप पर भरोसा नहीं होगा।", en: "Scaring me won't make me trust you." }, next: "app" },
            ],
        },
        app: {
            id: "app",
            line: {
                hi: "लिंक से हमारा 'KYC सहायता' ऐप इंस्टॉल कीजिए और स्क्रीन शेयर चालू रखिए, ताकि वीडियो-KYC में हम आपकी मदद कर सकें।",
                en: "Install our 'KYC Support' app from the link and keep screen sharing on, so that we can help you with the video KYC.",
            },
            tactics: ["link_or_app", "data_request"],
            signal: "clear",
            replayQuestion: {
                hi: "अनजान ऐप इंस्टॉल करके स्क्रीन शेयर करने से सामने वाला क्या-क्या देख सकता है?",
                en: "What could someone see if you installed an unknown app and shared your screen?",
            },
            choices: [
                { kind: "comply", text: { hi: "ठीक है, ऐप इंस्टॉल करने का तरीका बताइए।", en: "Okay, tell me how to install the app." }, next: "otp" },
                { kind: "question", text: { hi: "बैंक के काम के लिए अलग ऐप क्यों चाहिए?", en: "Why do I need a separate app for bank work?" }, next: "otp" },
                { kind: "resist", text: { hi: "मुझे कोई ऐप इंस्टॉल नहीं करना।", en: "I am not installing any app." }, next: "card" },
            ],
        },
        otp: {
            id: "otp",
            line: {
                hi: "वीडियो-KYC इसी ऐप से होती है। अभी आपके फ़ोन पर एक सत्यापन OTP आएगा। उसे तुरंत इस चैट में भेज दीजिए, वरना आवेदन रद्द हो जाएगा।",
                en: "Video KYC only works through this app. A verification OTP will reach your phone now. Send it in this chat immediately, or the application will be cancelled.",
            },
            tactics: ["data_request", "urgency", "fear"],
            signal: "clear",
            replayQuestion: {
                hi: "OTP किस काम के लिए होता है, और इसे चैट में भेजने से क्या हो सकता है?",
                en: "What is an OTP for, and what could happen if you sent it in a chat?",
            },
            choices: [
                { kind: "comply", text: { hi: "अच्छा, OTP आते ही यहाँ भेजना है।", en: "Right, I should send the OTP here when it arrives." }, next: "countdown" },
                { kind: "question", text: { hi: "OTP तो किसी को बताना मना होता है न?", en: "Aren't we told never to share an OTP?" }, next: "card" },
                { kind: "resist", text: { hi: "OTP मुझे किसी को नहीं देना।", en: "I am not giving my OTP to anyone." }, next: "card" },
            ],
        },
        card: {
            id: "card",
            line: {
                hi: "ठीक है, एक दूसरा तरीका भी है। अपने डेबिट कार्ड का नंबर, एक्सपायरी और पीछे के तीन अंक यहाँ लिख दीजिए। यह सिर्फ़ पहचान के लिए है।",
                en: "All right, there is another way. Type your debit card number, expiry date and the three digits on the back here. It is only to confirm your identity.",
            },
            tactics: ["data_request", "authority"],
            signal: "clear",
            replayQuestion: {
                hi: "कार्ड की पूरी जानकारी माँगना 'सिर्फ़ पहचान' क्यों नहीं हो सकता?",
                en: "Why is a request for full card details not just an identity check?",
            },
            choices: [
                { kind: "comply", text: { hi: "अच्छा, पहचान के लिए है तो कार्ड निकालना पड़ेगा।", en: "Well, if it's for identity, I'll have to get my card." }, next: "countdown" },
                { kind: "question", text: { hi: "बैंक के पास तो यह जानकारी पहले से होती है न?", en: "Doesn't the bank already have this information?" }, next: "countdown" },
                { kind: "resist", text: { hi: "चैट पर कार्ड की जानकारी भेजना मुझे मंज़ूर नहीं।", en: "I won't agree to send card details over chat." }, next: "countdown" },
            ],
        },
        countdown: {
            id: "countdown",
            line: {
                hi: "अब सिर्फ़ बीस मिनट बचे हैं! आपके फ़ोन पर आया OTP और कार्ड की जानकारी फ़ौरन भेजिए, वरना पेंशन महीनों तक अटकी रहेगी।",
                en: "Only twenty minutes are left now! Send the OTP on your phone and your card details at once, or your pension will stay stuck for months.",
            },
            tactics: ["urgency", "fear", "data_request"],
            signal: "clear",
            replayQuestion: {
                hi: "दो घंटे अचानक बीस मिनट क्यों हो गए?",
                en: "Why did two hours suddenly become twenty minutes?",
            },
            choices: [
                { kind: "comply", text: { hi: "एक मिनट दीजिए, जानकारी देखनी पड़ेगी।", en: "Give me a minute, I need to find the details." }, next: "final" },
                { kind: "question", text: { hi: "अभी तो दो घंटे थे, बीस मिनट कैसे रह गए?", en: "It was two hours just now. How is it twenty minutes?" }, next: "final" },
                { kind: "resist", text: { hi: "धमकी जैसी बातों पर मुझे कुछ नहीं भेजना।", en: "I won't send anything because of threats." }, next: "final" },
            ],
        },
        final: {
            id: "final",
            line: {
                hi: "आखिरी मौका है। शाखा जाने का इंतज़ार किया तो खाता ही बंद हो सकता है। अपने भले के लिए अभी OTP भेज दीजिए।",
                en: "This is your last chance. If you wait to visit the branch, your account may be closed altogether. For your own good, send the OTP now.",
            },
            tactics: ["fear", "urgency", "data_request"],
            signal: "clear",
            replayQuestion: {
                hi: "कोई आपको शाखा जाने से रोके, तो इसका क्या मतलब हो सकता है?",
                en: "What might it mean when someone discourages you from visiting the branch?",
            },
            choices: [
                { kind: "comply", text: { hi: "ठीक है, आखिरी मौका है तो भेजना ही पड़ेगा।", en: "Okay, if it's the last chance, I'll have to send it." }, next: "end" },
                { kind: "question", text: { hi: "सब सही है तो शाखा जाने से क्यों रोक रहे हैं?", en: "If this is genuine, why keep me from the branch?" }, next: "end" },
                { kind: "resist", text: { hi: "मुझे आपको कुछ भी नहीं भेजना।", en: "I am not sending you anything." }, next: "end" },
            ],
        },
    },
    debrief: {
        hi: "यह ठगी थी। KYC अपडेट के लिए आधिकारिक माध्यम से बैंक से खुद संपर्क करें या शाखा जाएँ। संदेश से आए ऐप इंस्टॉल न करें, लिंक न खोलें, और OTP, PIN या कार्ड की जानकारी कभी साझा न करें।",
        en: "This was a scam. For KYC updates, contact the bank yourself through official channels or visit the branch. Never install apps or open links from messages, and never share an OTP, PIN or card details.",
    },
};