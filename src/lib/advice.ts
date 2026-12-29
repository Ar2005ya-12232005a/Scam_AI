import type { Text } from "@/lib/types";

/** What they want from you, and what that means. For a real call or message happening now. */
export interface Sign { id: string; ask: Text; sure: boolean; why: Text; steps: Text[]; done?: string }

const callBack: Text = { en: "If you are unsure, call the number printed on your card, bill or passbook. Never the number they give you.", hi: "शक हो तो अपने कार्ड, बिल या पासबुक पर छपे नंबर पर फ़ोन कीजिए। उनके दिए नंबर पर कभी नहीं।" };
const hangUp: Text = { en: "Hang up, or stop replying. You do not have to be polite.", hi: "फ़ोन काट दीजिए, या जवाब देना बंद कर दीजिए। शिष्टाचार की ज़रूरत नहीं है।" };

export const signs: Sign[] = [
  {
    id: "code", sure: true, done: "code",
    ask: { en: "An OTP, PIN, password or card number", hi: "ओटीपी, पिन, पासवर्ड या कार्ड नंबर" },
    why: { en: "No bank, office or company ever needs these from you. Anyone who asks is a thief.", hi: "कोई बैंक, दफ़्तर या कंपनी आपसे ये कभी नहीं माँगती। जो माँगे, वह ठग है।" },
    steps: [hangUp, { en: "Do not tell them the code, even a part of it.", hi: "कोड मत बताइए, उसका एक हिस्सा भी नहीं।" }, callBack],
  },
  {
    id: "police", sure: true, done: "money",
    ask: { en: "Police or officers on a call, threatening me", hi: "पुलिस या अफ़सर बनकर फ़ोन पर धमकी" },
    why: { en: "There is no such thing as a digital arrest. Police do not arrest people or take money on a call.", hi: "डिजिटल अरेस्ट जैसी कोई चीज़ नहीं होती। पुलिस फ़ोन पर न गिरफ़्तार करती है, न पैसे लेती है।" },
    steps: [{ en: "Hang up now, even if they say you must stay. Nothing will happen to you.", hi: "अभी फ़ोन काटिए, चाहे वे रुकने को कहें। आपको कुछ नहीं होगा।" }, { en: "Tell someone in your family straight away.", hi: "तुरंत घर में किसी को बताइए।" }, { en: "Do not send any money, for any reason.", hi: "किसी भी कारण से पैसे मत भेजिए।" }],
  },
  {
    id: "app", sure: true, done: "app",
    ask: { en: "To install an app, open a file or share my screen", hi: "ऐप डालने, फ़ाइल खोलने या स्क्रीन शेयर करने को कहा" },
    why: { en: "This lets them see your phone and read your OTPs. Wedding cards, fines and bills never come as an app.", hi: "इससे वे आपका फ़ोन देख सकते हैं और ओटीपी पढ़ सकते हैं। शादी का कार्ड, चालान या बिल कभी ऐप बनकर नहीं आता।" },
    steps: [{ en: "Do not open or install anything.", hi: "कुछ भी मत खोलिए, कुछ भी मत डालिए।" }, { en: "If someone you know sent it, call them. Their phone may be hacked.", hi: "किसी जानने वाले ने भेजा है तो उन्हें फ़ोन कीजिए। हो सकता है उनका फ़ोन हैक हो गया हो।" }, hangUp],
  },
  {
    id: "receive", sure: true, done: "money",
    ask: { en: "To scan a code or enter my PIN to get money", hi: "पैसे पाने के लिए कोड स्कैन करने या पिन डालने को कहा" },
    why: { en: "You never need a PIN or a scan to receive money. This will take money out of your account.", hi: "पैसे पाने के लिए न पिन लगता है, न स्कैन। इससे आपके खाते से पैसे निकल जाएँगे।" },
    steps: [{ en: "Press decline or close the app.", hi: "मना करें दबाइए या ऐप बंद कर दीजिए।" }, hangUp, callBack],
  },
  {
    id: "profit", sure: true, done: "money",
    ask: { en: "Big profit, a prize or an easy job", hi: "बड़ा मुनाफ़ा, इनाम या आसान काम" },
    why: { en: "Sure profit does not exist, and a real prize or job never asks you to pay first.", hi: "पक्का मुनाफ़ा होता ही नहीं, और असली इनाम या काम के लिए पहले पैसे नहीं देने पड़ते।" },
    steps: [{ en: "Do not pay, not even a small amount.", hi: "पैसे मत दीजिए, थोड़े से भी नहीं।" }, { en: "Leave the group and block the number.", hi: "ग्रुप छोड़ दीजिए और नंबर ब्लॉक कीजिए।" }, { en: "Before investing anywhere, talk to your family.", hi: "कहीं भी पैसा लगाने से पहले घर में बात कीजिए।" }],
  },
  {
    id: "dial", sure: true, done: "dial",
    ask: { en: "To dial a code with a star or hash, or send a 6-digit code", hi: "स्टार या हैश वाला कोड डायल करने, या 6 अंकों का कोड भेजने को कहा" },
    why: { en: "This can send your calls to them, or give them your chat account.", hi: "इससे आपके फ़ोन उनके पास जाने लगते हैं, या आपका चैट खाता उनके हाथ लग जाता है।" },
    steps: [{ en: "Do not dial it, and do not send the code.", hi: "डायल मत कीजिए, और कोड मत भेजिए।" }, hangUp],
  },
  {
    id: "family", sure: false, done: "money",
    ask: { en: "Family or a friend needs money urgently", hi: "परिवार या दोस्त को तुरंत पैसे चाहिए" },
    why: { en: "It may be true, but thieves copy photos and even voices. Check before you send anything.", hi: "बात सच हो सकती है, पर ठग तस्वीर और आवाज़ तक की नकल कर लेते हैं। कुछ भी भेजने से पहले जाँचिए।" },
    steps: [{ en: "Hang up, and call that person on their old number.", hi: "फ़ोन काटिए, और उस व्यक्ति को उनके पुराने नंबर पर फ़ोन कीजिए।" }, { en: "No answer? Call someone else in the family first.", hi: "नहीं उठाया? पहले परिवार में किसी और को फ़ोन कीजिए।" }, { en: "Ask something only they would know.", hi: "ऐसी बात पूछिए जो सिर्फ़ वही जानते हों।" }],
  },
  {
    id: "pay", sure: false, done: "money",
    ask: { en: "To pay a bill, fine or fee quickly", hi: "बिल, जुर्माना या फ़ीस जल्दी भरने को कहा" },
    why: { en: "Some bills are real, but a real office gives you time. Hurry is the usual trick.", hi: "कुछ बिल असली होते हैं, पर असली दफ़्तर समय देता है। जल्दी मचाना पुरानी चाल है।" },
    steps: [{ en: "Do not use their link, file or number.", hi: "उनका लिंक, फ़ाइल या नंबर मत इस्तेमाल कीजिए।" }, { en: "Pay the way you always pay, or go to the office.", hi: "वैसे ही भरिए जैसे हमेशा भरते हैं, या दफ़्तर जाइए।" }, callBack],
  },
  {
    id: "none", sure: false,
    ask: { en: "None of these", hi: "इनमें से कुछ नहीं" },
    why: { en: "We do not see a common warning sign. That does not prove it is safe.", hi: "हमें कोई आम ख़तरे का निशान नहीं दिखा। पर इससे यह साबित नहीं होता कि यह सुरक्षित है।" },
    steps: [{ en: "Take your time. Nothing real is lost by waiting a day.", hi: "समय लीजिए। असली काम एक दिन रुकने से नहीं बिगड़ता।" }, callBack, { en: "Ask someone you trust what they think.", hi: "किसी भरोसे वाले से पूछिए कि उन्हें क्या लगता है।" }],
  },
];

/** After it has happened: what to do, in order. */
export interface Aftermath { id: string; what: Text; steps: Text[] }

const bank: Text = { en: "Call your bank on the number printed on your card or passbook. Ask them to stop payments from your account.", hi: "कार्ड या पासबुक पर छपे नंबर पर बैंक को फ़ोन कीजिए। उनसे कहिए कि आपके खाते से पैसे जाना रोक दें।" };
const helpline: Text = { en: "Call 1930. Tell them how much went, when, and to whom.", hi: "1930 पर फ़ोन कीजिए। बताइए कितने पैसे गए, कब गए और किसे गए।" };
const report: Text = { en: "Write a complaint at cybercrime.gov.in. Someone in the family can help you.", hi: "cybercrime.gov.in पर शिकायत लिखिए। घर में कोई मदद कर सकता है।" };
const keep: Text = { en: "Keep the messages, numbers and payment details. Do not delete them.", hi: "मैसेज, नंबर और पेमेंट की जानकारी सँभालकर रखिए। मिटाइए मत।" };

export const aftermaths: Aftermath[] = [
  { id: "money", what: { en: "I sent money", hi: "मैंने पैसे भेज दिए" }, steps: [helpline, bank, keep, report] },
  {
    id: "code", what: { en: "I gave an OTP, PIN or card number", hi: "मैंने ओटीपी, पिन या कार्ड नंबर बता दिया" },
    steps: [bank, { en: "Ask them to block the card, and change your PIN and password.", hi: "उनसे कार्ड बंद करवाइए, और अपना पिन और पासवर्ड बदलिए।" }, { en: "If any money has gone, call 1930.", hi: "अगर पैसे गए हैं तो 1930 पर फ़ोन कीजिए।" }, keep],
  },
  {
    id: "app", what: { en: "I installed an app or shared my screen", hi: "मैंने ऐप डाल दिया या स्क्रीन शेयर कर दी" },
    steps: [{ en: "Turn off Wi-Fi and mobile data on that phone now.", hi: "उस फ़ोन का वाई-फ़ाई और इंटरनेट अभी बंद कीजिए।" }, { en: "From another phone, call your bank and ask them to stop payments.", hi: "किसी दूसरे फ़ोन से बैंक को फ़ोन कीजिए और पैसे जाना रुकवाइए।" }, { en: "Remove the app. Before you use a bank app again, have someone you trust reset the phone.", hi: "वह ऐप हटाइए। बैंक का ऐप फिर चलाने से पहले किसी भरोसे वाले से फ़ोन रीसेट करवाइए।" }, { en: "If any money has gone, call 1930.", hi: "अगर पैसे गए हैं तो 1930 पर फ़ोन कीजिए।" }],
  },
  {
    id: "dial", what: { en: "I dialled a code, or lost my chat account", hi: "मैंने कोई कोड डायल किया, या मेरा चैट खाता चला गया" },
    steps: [{ en: "Dial ##002# and press call. This stops your calls going to someone else.", hi: "##002# डायल करके कॉल दबाइए। इससे आपके फ़ोन किसी और के पास जाना बंद हो जाते हैं।" }, { en: "Sign in to your chat app again with your own number. Then turn on two-step verification.", hi: "अपने नंबर से चैट ऐप में फिर लॉग इन कीजिए। फिर टू-स्टेप वेरिफ़िकेशन चालू कीजिए।" }, { en: "In linked devices, sign out of any you do not know.", hi: "लिंक्ड डिवाइस में जाकर अनजान डिवाइस हटाइए।" }, { en: "Tell your family and friends not to send money if you seem to ask.", hi: "घर और दोस्तों को बता दीजिए कि आपके नाम से कोई पैसे माँगे तो न भेजें।" }],
  },
  {
    id: "held", what: { en: "They will not let me hang up", hi: "वे मुझे फ़ोन नहीं काटने दे रहे" },
    steps: [{ en: "Hang up now. If you cannot, switch the phone off.", hi: "अभी फ़ोन काटिए। न हो पाए तो फ़ोन बंद कर दीजिए।" }, { en: "Go to someone near you, or to a neighbour, and tell them.", hi: "पास में किसी के पास या पड़ोसी के पास जाइए और बताइए।" }, { en: "No police will come for you. There is no digital arrest.", hi: "आपके लिए कोई पुलिस नहीं आएगी। डिजिटल अरेस्ट होता ही नहीं।" }, { en: "If you sent any money, call 1930.", hi: "अगर पैसे भेजे हैं तो 1930 पर फ़ोन कीजिए।" }],
  },
];
