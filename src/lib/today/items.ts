import type { Text } from "@/lib/types";

/** One message to judge. Everything in it is made up. */
export interface Item {
  id: string;
  real: boolean;
  look: "sms" | "chat" | "group" | "payment";
  /** What is going on in the person's day. It is often the best clue. */
  scene: Text;
  from: Text;
  body: Text;
  extra?: { icon: "clip" | "send" | "camera" | "rupee"; label: Text };
  /** The words that give it away, exactly as they appear in `body` or `extra`. */
  clue: Text;
  why: Text;
  /** What to do instead. Only for scams. */
  instead?: Text;
}

const unknown: Text = { en: "Unknown number", hi: "अनजान नंबर" };

export const items: Item[] = [
  {
    id: "wedding-file", real: false, look: "chat",
    scene: { en: "A message from someone you know.", hi: "आपके एक जानने वाले का मैसेज आया है।" },
    from: { en: "Suresh ji", hi: "सुरेश जी" },
    body: { en: "You are invited to our daughter's wedding! Please open the card to see the date and place.", hi: "हमारी बेटी की शादी में आपका स्वागत है! तारीख और जगह देखने के लिए कार्ड खोलिए।" },
    extra: { icon: "clip", label: { en: "Wedding card.apk", hi: "Wedding card.apk" } },
    clue: { en: "Wedding card.apk", hi: "Wedding card.apk" },
    why: { en: "A wedding card is a picture. This file is an app that can read your messages and OTPs. Suresh ji's phone may already be hacked.", hi: "शादी का कार्ड एक तस्वीर होता है। यह फ़ाइल एक ऐप है, जो आपके मैसेज और ओटीपी पढ़ सकता है। हो सकता है सुरेश जी का फ़ोन हैक हो चुका हो।" },
    instead: { en: "Do not open it. Call Suresh ji and ask.", hi: "इसे मत खोलिए। सुरेश जी को फ़ोन करके पूछिए।" },
  },
  {
    id: "own-otp", real: true, look: "sms",
    scene: { en: "You are signing in to your own bank app right now.", hi: "आप अभी खुद अपने बैंक के ऐप में लॉग इन कर रहे हैं।" },
    from: { en: "Neelgagan Bank", hi: "नीलगगन बैंक" },
    body: { en: "Your sign-in code has arrived. Type it only in the app. Do not share it with anyone.", hi: "आपका लॉग इन कोड आ गया है। इसे सिर्फ़ ऐप में डालें। किसी को न बताएँ।" },
    clue: { en: "Do not share it with anyone", hi: "किसी को न बताएँ" },
    why: { en: "You asked for this code yourself, and you type it only in your own app. That is how a code should be used.", hi: "यह कोड आपने खुद मँगाया है, और इसे सिर्फ़ अपने ऐप में डालना है। कोड का सही इस्तेमाल यही है।" },
  },
  {
    id: "power-cut", real: false, look: "sms",
    scene: { en: "It is evening, and this message arrives.", hi: "शाम का समय है और यह मैसेज आता है।" },
    from: unknown,
    body: { en: "Dear customer, your electricity will be cut tonight at 9.30 because your last bill was not updated. Call our officer at once.", hi: "प्रिय ग्राहक, पिछला बिल अपडेट न होने से आज रात साढ़े नौ बजे आपकी बिजली काट दी जाएगी। तुरंत हमारे अधिकारी को फ़ोन करें।" },
    clue: { en: "will be cut tonight", hi: "आज रात साढ़े नौ बजे आपकी बिजली काट दी जाएगी" },
    why: { en: "They scare you so that you call their number in a hurry. On that call they ask for money or make you install an app.", hi: "वे डराते हैं ताकि आप जल्दी में उनके नंबर पर फ़ोन करें। फिर वे पैसे माँगते हैं या कोई ऐप डलवाते हैं।" },
    instead: { en: "Look at your last bill, and call the number printed on it.", hi: "अपना पिछला बिल देखिए, और उस पर छपे नंबर पर फ़ोन कीजिए।" },
  },
  {
    id: "clinic", real: true, look: "sms",
    scene: { en: "You booked a check-up last week.", hi: "आपने पिछले हफ़्ते जाँच का समय लिया था।" },
    from: { en: "Aarogya Clinic", hi: "आरोग्य क्लिनिक" },
    body: { en: "Reminder: your check-up is tomorrow at 11 in the morning. Please bring your old reports.", hi: "याद दिला दें: आपकी जाँच कल सुबह 11 बजे है। कृपया पुरानी रिपोर्ट साथ लाएँ।" },
    clue: { en: "Please bring your old reports", hi: "कृपया पुरानी रिपोर्ट साथ लाएँ" },
    why: { en: "You were expecting this, and it asks for no money, code or file. There is nothing to be afraid of.", hi: "आपको इसका इंतज़ार था, और इसमें न पैसे माँगे गए, न कोड, न कोई फ़ाइल खोलने को कहा गया। इसमें डरने की बात नहीं है।" },
  },
  {
    id: "six-digits", real: false, look: "chat",
    scene: { en: "Your friend sends a message, and a code has just come to your phone.", hi: "आपकी सहेली का मैसेज आया है, और अभी-अभी आपके फ़ोन पर एक कोड भी आया है।" },
    from: { en: "Meena", hi: "मीना" },
    body: { en: "Sorry! I sent a 6-digit code to your phone by mistake. Please send it to me quickly.", hi: "माफ़ करना! गलती से 6 अंकों का एक कोड तुम्हारे फ़ोन पर चला गया। जल्दी से मुझे भेज दो।" },
    clue: { en: "Please send it to me quickly", hi: "जल्दी से मुझे भेज दो" },
    why: { en: "That code opens your own chat account. Meena's account was stolen this way, and the thief is now after yours.", hi: "वह कोड आपका अपना चैट खाता खोलता है। मीना का खाता भी ऐसे ही चुराया गया, और अब चोर आपका चाहता है।" },
    instead: { en: "Never send it. Call Meena and tell her that her account is stolen.", hi: "कोड कभी मत भेजिए। मीना को फ़ोन करके बताइए कि उनका खाता चोरी हो गया है।" },
  },
  {
    id: "card-alert", real: true, look: "sms",
    scene: { en: "You bought groceries by card ten minutes ago.", hi: "आपने दस मिनट पहले कार्ड से राशन खरीदा था।" },
    from: { en: "Neelgagan Bank", hi: "नीलगगन बैंक" },
    body: { en: "Rs 1,200 paid by card at Annapurna Stores. Not you? Call the number printed on your card.", hi: "अन्नपूर्णा स्टोर्स पर कार्ड से 1,200 रुपये दिए गए। आपने नहीं दिए? कार्ड पर छपे नंबर पर फ़ोन करें।" },
    clue: { en: "Call the number printed on your card", hi: "कार्ड पर छपे नंबर पर फ़ोन करें" },
    why: { en: "The shop and the amount match what you bought. It sends you to the number on your own card, not to a new one.", hi: "दुकान और रकम आपकी खरीदारी से मिलती है। यह आपको आपके ही कार्ड पर छपे नंबर पर भेजता है, किसी नए नंबर पर नहीं।" },
  },
  {
    id: "new-number", real: false, look: "chat",
    scene: { en: "A new number, with your son's photo on it.", hi: "एक नया नंबर, जिस पर आपके बेटे की तस्वीर लगी है।" },
    from: unknown,
    body: { en: "Papa, my phone broke, this is my new number. I need 15,000 for the hospital, please send it now. Don't tell Mummy, she will worry.", hi: "पापा, मेरा फ़ोन टूट गया, यह नया नंबर है। अस्पताल के लिए 15,000 चाहिए, अभी भेज दीजिए। मम्मी को मत बताना, वे परेशान होंगी।" },
    clue: { en: "Don't tell Mummy", hi: "मम्मी को मत बताना" },
    why: { en: "Anyone can copy a photo, and now even a voice. A new number, money at once and a secret are the three signs together.", hi: "तस्वीर कोई भी लगा सकता है, और अब तो आवाज़ की नकल भी हो जाती है। नया नंबर, तुरंत पैसे और बात छिपाना, तीनों निशान एक साथ हैं।" },
    instead: { en: "Call your son on his old number before anything else.", hi: "सबसे पहले बेटे को उसके पुराने नंबर पर फ़ोन कीजिए।" },
  },
  {
    id: "daughter", real: true, look: "chat",
    scene: { en: "A message from your daughter's usual number.", hi: "आपकी बेटी के पुराने, जाने-पहचाने नंबर से मैसेज आया है।" },
    from: { en: "Neha (daughter)", hi: "नेहा (बेटी)" },
    body: { en: "Papa, please keep the gas book ready, I will take it on Sunday. No hurry. Call me when you are free.", hi: "पापा, गैस वाली किताब निकालकर रख देना, रविवार को ले जाऊँगी। कोई जल्दी नहीं है। जब समय मिले तो फ़ोन करना।" },
    clue: { en: "No hurry. Call me when you are free", hi: "कोई जल्दी नहीं है। जब समय मिले तो फ़ोन करना" },
    why: { en: "It is her usual number, with no money, no code and no hurry. And she is happy for you to call.", hi: "नंबर वही पुराना है, और न पैसे, न कोड, न कोई जल्दी। और वह खुद कह रही है कि फ़ोन कर लेना।" },
  },
  {
    id: "refund-qr", real: false, look: "chat",
    scene: { en: "You returned something you had bought online.", hi: "आपने ऑनलाइन मँगाई एक चीज़ वापस की थी।" },
    from: { en: "Refund help", hi: "रिफ़ंड सहायता" },
    body: { en: "Your refund of Rs 2,000 is ready. Scan this code and enter your UPI PIN to receive the money.", hi: "आपके 2,000 रुपये का रिफ़ंड तैयार है। पैसे पाने के लिए यह कोड स्कैन करें और अपना UPI पिन डालें।" },
    extra: { icon: "camera", label: { en: "QR code", hi: "क्यूआर कोड" } },
    clue: { en: "enter your UPI PIN to receive the money", hi: "पैसे पाने के लिए यह कोड स्कैन करें और अपना UPI पिन डालें" },
    why: { en: "You never need a PIN to receive money. A PIN and a scan only send money out.", hi: "पैसे पाने के लिए पिन कभी नहीं लगता। पिन डालने या स्कैन करने से पैसे सिर्फ़ जाते हैं।" },
    instead: { en: "Close it, and look at the order in the shop's own app.", hi: "इसे बंद कीजिए, और उसी दुकान के ऐप में अपना ऑर्डर देखिए।" },
  },
  {
    id: "power-bill", real: true, look: "sms",
    scene: { en: "The meter was read three days ago, as every month.", hi: "हर महीने की तरह तीन दिन पहले मीटर देखा गया था।" },
    from: { en: "Electricity office", hi: "बिजली दफ़्तर" },
    body: { en: "Your bill this month is Rs 860. The last date is the 20th. Pay at the office or however you usually pay.", hi: "इस महीने का बिल 860 रुपये है। आखिरी तारीख 20 है। दफ़्तर में या जैसे हमेशा भरते हैं, वैसे ही भरें।" },
    clue: { en: "however you usually pay", hi: "जैसे हमेशा भरते हैं, वैसे ही भरें" },
    why: { en: "It gives you time, it does not threaten you, and you pay the way you always do.", hi: "इसमें समय दिया गया है, कोई धमकी नहीं है, और बिल वैसे ही भरना है जैसे आप हमेशा भरते हैं।" },
  },
  {
    id: "profit-group", real: false, look: "group",
    scene: { en: "Someone has added you to a new group.", hi: "किसी ने आपको एक नए ग्रुप में जोड़ दिया है।" },
    from: { en: "Golden Profit Club", hi: "गोल्डन प्रॉफ़िट क्लब" },
    body: { en: "Our members earned 40 percent today! Start with only 10,000. Profit is guaranteed. Only 5 places left.", hi: "आज हमारे सदस्यों ने 40 प्रतिशत कमाया! सिर्फ़ 10,000 से शुरू करें। मुनाफ़ा पक्का है। केवल 5 जगह बची हैं।" },
    clue: { en: "Profit is guaranteed", hi: "मुनाफ़ा पक्का है" },
    why: { en: "Nobody honest can promise profit. The app will show big gains, but you will never get the money out. Indians lose more to this than to any other online scam.", hi: "कोई ईमानदार व्यक्ति मुनाफ़े का वादा नहीं कर सकता। ऐप में बड़ी कमाई दिखेगी, पर पैसे कभी नहीं निकलेंगे। भारत में ऑनलाइन ठगी से सबसे ज़्यादा पैसे इसी में जाते हैं।" },
    instead: { en: "Leave the group. Talk to your family before you invest anywhere.", hi: "ग्रुप छोड़ दीजिए। कहीं भी पैसा लगाने से पहले घर में बात कीजिए।" },
  },
  {
    id: "medicine", real: true, look: "sms",
    scene: { en: "You ordered medicines yesterday and paid for them then.", hi: "आपने कल दवाइयाँ मँगाई थीं और पैसे तभी दे दिए थे।" },
    from: { en: "Swasth Medicines", hi: "स्वस्थ मेडिसिन्स" },
    body: { en: "Your medicines will arrive today between 4 and 6. Already paid, nothing more to pay.", hi: "आपकी दवाइयाँ आज 4 से 6 बजे के बीच आएँगी। पैसे मिल चुके हैं, और कुछ नहीं देना है।" },
    clue: { en: "nothing more to pay", hi: "और कुछ नहीं देना है" },
    why: { en: "You ordered this, and it asks you for nothing.", hi: "यह आपने ही मँगाया था, और आपसे कुछ नहीं माँगा जा रहा।" },
  },
  {
    id: "star-code", real: false, look: "sms",
    scene: { en: "You are waiting for a parcel.", hi: "आप एक पार्सल का इंतज़ार कर रहे हैं।" },
    from: { en: "Parcel service", hi: "पार्सल सेवा" },
    body: { en: "We could not deliver your parcel. To speak to the driver, dial star 401 star, and then his number.", hi: "आपका पार्सल नहीं पहुँच सका। ड्राइवर से बात करने के लिए स्टार 401 स्टार और फिर उसका नंबर डायल करें।" },
    clue: { en: "dial star 401 star", hi: "स्टार 401 स्टार और फिर उसका नंबर डायल करें" },
    why: { en: "That code sends all your calls to the thief's phone, even the calls that carry your bank codes.", hi: "इस कोड से आपके सारे फ़ोन चोर के पास जाने लगते हैं, बैंक के कोड वाले फ़ोन भी।" },
    instead: { en: "Do not dial it. If you already did, dial ##002# to switch it off.", hi: "इसे डायल मत कीजिए। अगर कर दिया हो, तो इसे बंद करने के लिए ##002# डायल कीजिए।" },
  },
  {
    id: "pension-in", real: true, look: "sms",
    scene: { en: "It is the first of the month.", hi: "आज महीने की पहली तारीख है।" },
    from: { en: "Neelgagan Bank", hi: "नीलगगन बैंक" },
    body: { en: "Your pension of Rs 18,500 has come into your account.", hi: "आपकी 18,500 रुपये की पेंशन खाते में आ गई है।" },
    clue: { en: "has come into your account", hi: "खाते में आ गई है" },
    why: { en: "It comes on the usual day, and it only tells you something. It does not ask you to do anything.", hi: "यह अपने तय दिन पर आया है और सिर्फ़ एक सूचना है। आपसे कुछ करने को नहीं कहा गया।" },
  },
  {
    id: "screen-help", real: false, look: "chat",
    scene: { en: "You searched online for a helpline and sent them a message.", hi: "आपने इंटरनेट पर एक हेल्पलाइन ढूँढी और उन्हें मैसेज किया।" },
    from: { en: "Customer care", hi: "कस्टमर केयर" },
    body: { en: "We will solve it in two minutes. Install this help app and keep your screen shared while I guide you.", hi: "दो मिनट में ठीक कर देंगे। यह सहायता ऐप डालिए और जब तक मैं बताऊँ, स्क्रीन शेयर चालू रखिए।" },
    clue: { en: "keep your screen shared", hi: "स्क्रीन शेयर चालू रखिए" },
    why: { en: "With your screen shared they see everything you see: your balance, your PIN and every OTP.", hi: "स्क्रीन शेयर होने पर वे वह सब देखते हैं जो आप देखते हैं: बैलेंस, पिन और हर ओटीपी।" },
    instead: { en: "Say no. Take the helpline number from the bill, the box or the official app.", hi: "मना कर दीजिए। हेल्पलाइन नंबर बिल, डिब्बे या असली ऐप से ही लीजिए।" },
  },
  {
    id: "office-phone", real: true, look: "chat",
    scene: { en: "A number you do not know.", hi: "एक नंबर जिसे आप नहीं पहचानते।" },
    from: unknown,
    body: { en: "Papa, it's Neha, on a friend's phone. Mine is charging. I have reached safely. Call me on my own number tonight.", hi: "पापा, नेहा बोल रही हूँ, सहेली के फ़ोन से। मेरा चार्ज हो रहा है। मैं ठीक से पहुँच गई। रात को मेरे ही नंबर पर फ़ोन करना।" },
    clue: { en: "Call me on my own number tonight", hi: "रात को मेरे ही नंबर पर फ़ोन करना" },
    why: { en: "A new number alone does not make it a scam. She wants nothing, and she asks you to call the number you already have.", hi: "सिर्फ़ नया नंबर होने से ठगी नहीं हो जाती। वह कुछ नहीं माँग रही, और अपने पुराने नंबर पर ही फ़ोन करने को कह रही है।" },
  },
  {
    id: "refund-request", real: false, look: "payment",
    scene: { en: "This opens on your phone while a caller stays on the line.", hi: "फ़ोन पर कोई बात कर रहा है और तभी आपके फ़ोन पर यह खुलता है।" },
    from: { en: "Payment app", hi: "पेमेंट ऐप" },
    body: { en: "Refund Department has asked you for Rs 4,999. Enter your UPI PIN to approve.", hi: "रिफ़ंड विभाग ने आपसे 4,999 रुपये माँगे हैं। मंज़ूरी के लिए UPI पिन डालें।" },
    clue: { en: "has asked you for Rs 4,999", hi: "आपसे 4,999 रुपये माँगे हैं" },
    why: { en: "They called it a refund, but this is a request for your money. If you enter the PIN, 4,999 rupees leave your account.", hi: "नाम रिफ़ंड रखा है, पर यहाँ आपसे पैसे माँगे जा रहे हैं। पिन डालते ही 4,999 रुपये आपके खाते से चले जाएँगे।" },
    instead: { en: "Press decline, and hang up the call.", hi: "मना करें वाला बटन दबाइए, और फ़ोन काट दीजिए।" },
  },
  {
    id: "easy-job", real: false, look: "chat",
    scene: { en: "You would like to earn a little from home.", hi: "आप घर बैठे थोड़ा कमाना चाहते हैं।" },
    from: unknown,
    body: { en: "Earn 3,000 a day from home, just by liking videos! Pay a small deposit of 500 and start today.", hi: "घर बैठे सिर्फ़ वीडियो लाइक करके रोज़ 3,000 कमाएँ! 500 की छोटी सी जमा राशि दें और आज ही शुरू करें।" },
    clue: { en: "Pay a small deposit", hi: "500 की छोटी सी जमा राशि दें" },
    why: { en: "Real work pays you, you never pay for it. They return a little at first, so that you put in much more.", hi: "असली काम में पैसे मिलते हैं, देने नहीं पड़ते। शुरू में वे थोड़ा लौटाते हैं, ताकि आप बहुत ज़्यादा डाल दें।" },
    instead: { en: "Do not pay. Block the number.", hi: "पैसे मत दीजिए। नंबर ब्लॉक कर दीजिए।" },
  },
  {
    id: "lottery", real: false, look: "chat",
    scene: { en: "You have not bought any lottery ticket.", hi: "आपने कोई लॉटरी टिकट नहीं खरीदा है।" },
    from: { en: "Lucky draw office", hi: "लकी ड्रॉ कार्यालय" },
    body: { en: "Congratulations! Your number has won 25 lakh rupees. Pay Rs 8,500 tax first and the prize is yours.", hi: "बधाई हो! आपके नंबर पर 25 लाख रुपये का इनाम निकला है। पहले 8,500 रुपये टैक्स भरें और इनाम पाएँ।" },
    clue: { en: "Pay Rs 8,500 tax first", hi: "पहले 8,500 रुपये टैक्स भरें" },
    why: { en: "You cannot win a draw you never entered. A real prize never asks you to pay first.", hi: "जिस ड्रॉ में आपने हिस्सा ही नहीं लिया, उसमें इनाम नहीं निकल सकता। असली इनाम के लिए पहले पैसे नहीं देने पड़ते।" },
    instead: { en: "Do not reply. Delete it.", hi: "जवाब मत दीजिए। इसे मिटा दीजिए।" },
  },
  {
    id: "traffic-fine", real: false, look: "sms",
    scene: { en: "Your scooter has been at home all month.", hi: "आपका स्कूटर पूरे महीने घर पर ही खड़ा रहा है।" },
    from: unknown,
    body: { en: "Traffic fine of Rs 500 is pending on your vehicle. Open the file and pay today, or you will be sent to court.", hi: "आपकी गाड़ी पर 500 रुपये का चालान बाकी है। फ़ाइल खोलकर आज ही भरें, नहीं तो मामला अदालत जाएगा।" },
    extra: { icon: "clip", label: { en: "Traffic fine.apk", hi: "Traffic fine.apk" } },
    clue: { en: "Traffic fine.apk", hi: "Traffic fine.apk" },
    why: { en: "A real fine is not sent as a file to install. The small amount is bait, and the file opens your whole phone to them.", hi: "असली चालान कभी ऐसी फ़ाइल में नहीं आता जिसे डालना पड़े। छोटी रकम चारा है, और यह फ़ाइल आपका पूरा फ़ोन उनके हाथ में दे देती है।" },
    instead: { en: "Do not open it. Ask your family to check on the official website.", hi: "इसे मत खोलिए। घर में किसी से सरकारी वेबसाइट पर देखने को कहिए।" },
  },
  {
    id: "life-proof", real: false, look: "chat",
    scene: { en: "You receive a pension.", hi: "आपको पेंशन मिलती है।" },
    from: { en: "Pension office", hi: "पेंशन कार्यालय" },
    body: { en: "Your pension will stop this month. To save it, send a photo of your Aadhaar and tell us the OTP that comes.", hi: "इस महीने आपकी पेंशन बंद हो जाएगी। इसे बचाने के लिए आधार की फ़ोटो भेजें और जो ओटीपी आए वह बताएँ।" },
    clue: { en: "tell us the OTP that comes", hi: "जो ओटीपी आए वह बताएँ" },
    why: { en: "Fear for your pension is the trick, and the OTP is what they want. No office needs your OTP.", hi: "पेंशन का डर दिखाना चाल है, और उन्हें चाहिए आपका ओटीपी। किसी दफ़्तर को आपका ओटीपी नहीं चाहिए होता।" },
    instead: { en: "Ask at your own bank branch or pension office, in person.", hi: "अपनी बैंक शाखा या पेंशन दफ़्तर में खुद जाकर पूछिए।" },
  },
];
