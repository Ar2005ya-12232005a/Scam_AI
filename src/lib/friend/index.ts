import type { Lang, Text } from "@/lib/types";

/** reason = said why it is a scam, or what to do instead. vague = only "don't". wrong = told them to go ahead. */
export type Verdict = "reason" | "vague" | "wrong";

interface Worry {
  /** What the friend says when they reach this worry. */
  say: Text;
  /** What they answer to "just don't". */
  vague: Text;
  wrong: Text;
  /** One good answer, shown to anyone who is stuck. */
  idea: Text;
  /** Words found in good answers. Used when there is no AI. */
  keys: RegExp;
}
export interface Story { id: string; name: Text; about: Text; worries: Worry[]; saved: Text; lesson: Text }

export const MAX_REPLIES = 9;

export const stories: Story[] = [
  {
    id: "profit",
    name: { en: "Meena", hi: "मीना" },
    about: { en: "Meena is about to put her savings into a trading group.", hi: "मीना अपनी बचत एक ट्रेडिंग ग्रुप में लगाने वाली हैं।" },
    worries: [
      {
        say: { en: "Listen, I found a wonderful group! They say my money will double in two months. I am putting in two lakh today. Should you join too?", hi: "सुनो, मुझे एक बहुत अच्छा ग्रुप मिला है! कहते हैं दो महीने में पैसा दोगुना हो जाएगा। मैं आज दो लाख डाल रही हूँ। तुम भी जुड़ोगे क्या?" },
        vague: { en: "But why not? What is wrong with it?", hi: "पर क्यों नहीं? इसमें गलत क्या है?" },
        wrong: { en: "Really? Then I will send it right now!", hi: "सच में? तो मैं अभी भेज देती हूँ!" },
        idea: { en: "Nobody honest can promise that money will double.", hi: "कोई ईमानदार आदमी पैसा दोगुना करने का वादा नहीं कर सकता।" },
        keys: /promis|guarant|double|too good|fraud|scam|fake|cheat|trap|वादा|दोगुना|गारंटी|ठगी|ठग|धोखा|फ़र्ज़ी|फर्जी|लालच/i,
      },
      {
        say: { en: "But I put in five thousand last week, and the app already shows nine thousand! Isn't that proof?", hi: "पर पिछले हफ़्ते मैंने पाँच हज़ार डाले थे, और ऐप में अभी से नौ हज़ार दिख रहे हैं! यह सबूत नहीं है क्या?" },
        vague: { en: "But I can see the money in the app with my own eyes.", hi: "पर मैं तो अपनी आँखों से ऐप में पैसे देख रही हूँ।" },
        wrong: { en: "Yes, I also think the app is right. Shall I send the two lakh?", hi: "हाँ, मुझे भी ऐप सही लगता है। तो दो लाख भेज दूँ?" },
        idea: { en: "The app is theirs, so it can show any number. Try taking all the money out.", hi: "ऐप उन्हीं का है, उसमें कुछ भी लिखा जा सकता है। सारे पैसे निकालकर देखिए।" },
        keys: /withdraw|take .*out|get .*out|their app|any number|only shows?|fake|not real|bank account|निकाल|उन्हीं का|उनका ऐप|नकली|झूठ|फ़र्ज़ी|फर्जी|खाते में/i,
      },
      {
        say: { en: "They say only two places are left, and that I should not tell my son because he will say no. What should I do?", hi: "वे कहते हैं बस दो जगह बची हैं, और बेटे को मत बताना क्योंकि वह मना कर देगा। अब मैं क्या करूँ?" },
        vague: { en: "I am confused. Just tell me what to do now.", hi: "मुझे कुछ समझ नहीं आ रहा। बस बताओ अब क्या करूँ।" },
        wrong: { en: "All right, I will not tell him, and I will pay quickly.", hi: "ठीक है, बेटे को नहीं बताती और जल्दी से पैसे भेज देती हूँ।" },
        idea: { en: "Hurry and secrets are tricks. Tell your son today, and leave the group.", hi: "जल्दी कराना और बात छिपाना, दोनों चाल हैं। आज ही बेटे को बताइए और ग्रुप छोड़ दीजिए।" },
        keys: /tell|\bson\b|family|leave|block|1930|police|bank|secret|hurry|बेटे|बता|परिवार|घर में|छोड़|ब्लॉक|पुलिस|बैंक|छिपा|जल्दी/i,
      },
    ],
    saved: { en: "You are right. I am calling my son now, and I will not send anything. Thank you for stopping me!", hi: "तुम ठीक कहते हो, मैं अभी बेटे को फ़ोन करती हूँ। कुछ नहीं भेजूँगी। मुझे रोकने के लिए धन्यवाद!" },
    lesson: { en: "Promised profit, numbers in their own app, hurry and secrecy: these four signs mean an investment scam.", hi: "पक्के मुनाफ़े का वादा, उनके अपने ऐप के आँकड़े, जल्दी और बात छिपाना: ये चारों निवेश ठगी के निशान हैं।" },
  },
  {
    id: "arrest",
    name: { en: "Suresh ji", hi: "सुरेश जी" },
    about: { en: "Someone in uniform is on a video call with Suresh ji, and he is very frightened.", hi: "वर्दी पहने एक आदमी सुरेश जी को वीडियो कॉल पर डरा रहा है। वे बहुत घबराए हुए हैं।" },
    worries: [
      {
        say: { en: "I am in big trouble. A police officer is on video call. He says I am under digital arrest and cannot leave this room!", hi: "मैं बड़ी मुसीबत में हूँ। वीडियो कॉल पर एक पुलिस अफ़सर है। कहता है मैं डिजिटल अरेस्ट में हूँ और कमरे से बाहर नहीं जा सकता!" },
        vague: { en: "But he is wearing a uniform! How can I not listen to him?", hi: "पर उसने तो वर्दी पहनी है! मैं उसकी बात कैसे न मानूँ?" },
        wrong: { en: "Yes, I am sitting here quietly and doing what he says.", hi: "हाँ, मैं चुपचाप बैठा हूँ और वही कर रहा हूँ जो वह कह रहा है।" },
        idea: { en: "There is no such thing as digital arrest. Police never arrest anyone on a video call.", hi: "डिजिटल अरेस्ट जैसी कोई चीज़ होती ही नहीं। पुलिस वीडियो कॉल पर गिरफ़्तार नहीं करती।" },
        keys: /no such|not real|never arrest|don'?t arrest|do not arrest|doesn'?t exist|fake|scam|fraud|cheat|नहीं होता|होती ही नहीं|नहीं होती|गिरफ़्तार नहीं|गिरफ्तार नहीं|नकली|फ़र्ज़ी|फर्जी|ठग|धोखा/i,
      },
      {
        say: { en: "But he knows my name and my address, and he sent me a court paper with a stamp on it.", hi: "पर उसे मेरा नाम और पता मालूम है, और उसने मुहर लगा अदालत का काग़ज़ भी भेजा है।" },
        vague: { en: "Then how does he know my address?", hi: "तो फिर उसे मेरा पता कैसे मालूम है?" },
        wrong: { en: "Yes, the paper looks real to me too. I am so scared.", hi: "हाँ, मुझे भी काग़ज़ असली लगता है। बहुत डर लग रहा है।" },
        idea: { en: "Names and addresses are easy to buy, and anyone can print a stamp.", hi: "नाम और पता आसानी से मिल जाते हैं, और मुहर तो कोई भी छाप सकता है।" },
        keys: /anyone|easy|easily|fake|buy|bought|leak|stolen|print|copy|computer|internet|कोई भी|आसानी|नकली|फ़र्ज़ी|फर्जी|चोरी|लीक|छाप|इंटरनेट|कंप्यूटर/i,
      },
      {
        say: { en: "He wants me to move all my savings to a government account for checking. If I cut the call, he will send a team. What should I do?", hi: "वह कहता है जाँच के लिए सारी बचत एक सरकारी खाते में डाल दो। फ़ोन काटा तो टीम भेज देगा। मैं क्या करूँ?" },
        vague: { en: "I am shaking. Please tell me exactly what to do.", hi: "मेरे हाथ काँप रहे हैं। साफ़-साफ़ बताओ कि क्या करूँ।" },
        wrong: { en: "All right, I will transfer the money so that this ends.", hi: "ठीक है, पैसे भेज देता हूँ ताकि यह सब खत्म हो।" },
        idea: { en: "Hang up now. No police will come. Call your family, and call 1930.", hi: "अभी फ़ोन काट दीजिए। कोई पुलिस नहीं आएगी। घर वालों को फ़ोन कीजिए और 1930 पर भी।" },
        keys: /hang up|cut the|disconnect|end the call|switch off|1930|family|son|daughter|police station|coming to you|काट|बंद कर|1930|१९३०|परिवार|घर वाल|बेटे|बेटी|थाने|आ रहा|आ रही/i,
      },
    ],
    saved: { en: "I have cut the call. My hands are still shaking, but I feel better. I am calling 1930 now. You saved me.", hi: "मैंने फ़ोन काट दिया। हाथ अभी भी काँप रहे हैं, पर अच्छा लग रहा है। अब 1930 पर फ़ोन करता हूँ। तुमने मुझे बचा लिया।" },
    lesson: { en: "There is no digital arrest. Police never take money on a call. The answer is to hang up and tell someone.", hi: "डिजिटल अरेस्ट कुछ नहीं होता। पुलिस कॉल पर पैसे नहीं लेती। सही उपाय है फ़ोन काटना और किसी को बताना।" },
  },
  {
    id: "screen",
    name: { en: "Kamla", hi: "कमला" },
    about: { en: "Kamla is on the phone with \"customer care\", who wants to see her screen.", hi: "कमला \"कस्टमर केयर\" से फ़ोन पर बात कर रही हैं, जो उनकी स्क्रीन देखना चाहता है।" },
    worries: [
      {
        say: { en: "My gas refund of 900 rupees is stuck. A very polite boy from customer care wants me to install a small app. I should do it, no?", hi: "मेरा गैस का 900 रुपये का रिफ़ंड अटका है। कस्टमर केयर का एक बहुत भला लड़का एक छोटा सा ऐप डालने को कह रहा है। डाल दूँ न?" },
        vague: { en: "Why? It is only a small app.", hi: "क्यों? बस एक छोटा सा ऐप ही तो है।" },
        wrong: { en: "Good, I am installing it now.", hi: "अच्छा, तो मैं अभी डाल देती हूँ।" },
        idea: { en: "With that app he can see everything on your phone, even your PIN and OTPs.", hi: "उस ऐप से वह आपके फ़ोन पर सब कुछ देख सकता है, पिन और ओटीपी भी।" },
        keys: /see|screen|watch|control|otp|pin|scam|fraud|cheat|steal|देख|स्क्रीन|ओटीपी|otp|पिन|ठग|धोखा|चोर|चुरा|कंट्रोल/i,
      },
      {
        say: { en: "But I called him myself! I found the number on the internet.", hi: "पर फ़ोन तो मैंने खुद किया था! नंबर मुझे इंटरनेट पर मिला।" },
        vague: { en: "But I was the one who called. How can it be wrong?", hi: "पर फ़ोन तो मैंने ही किया। फिर गलत कैसे हो सकता है?" },
        wrong: { en: "Yes, that is what I thought. The number must be right.", hi: "हाँ, मैंने भी यही सोचा। नंबर सही ही होगा।" },
        idea: { en: "Thieves put fake helpline numbers on the internet. Use the number on your gas bill.", hi: "ठग इंटरनेट पर नकली हेल्पलाइन नंबर डालते हैं। गैस के बिल पर छपा नंबर लीजिए।" },
        keys: /fake|anyone|bill|book|official|agency|office|number on|printed|नकली|फ़र्ज़ी|फर्जी|कोई भी|बिल|किताब|एजेंसी|दफ़्तर|दफ्तर|छपा|असली/i,
      },
      {
        say: { en: "Oh no. I already installed it, and my screen is being shared! What do I do now?", hi: "हे राम। मैंने तो ऐप डाल दिया, और स्क्रीन भी शेयर हो रही है! अब क्या करूँ?" },
        vague: { en: "Tell me quickly, what do I do first?", hi: "जल्दी बताओ, सबसे पहले क्या करूँ?" },
        wrong: { en: "Then I will just let him finish his work.", hi: "तो फिर उसे अपना काम पूरा कर लेने देती हूँ।" },
        idea: { en: "Hang up, turn off the internet and delete the app. Then call your bank.", hi: "फ़ोन काटिए, इंटरनेट बंद कीजिए और ऐप हटाइए। फिर बैंक को फ़ोन कीजिए।" },
        keys: /hang up|cut|turn off|switch off|internet|wi-?fi|data|delete|remove|uninstall|bank|1930|काट|बंद कर|इंटरनेट|डेटा|हटा|डिलीट|बैंक|1930|१९३०/i,
      },
    ],
    saved: { en: "Done! I have cut the call and removed the app. I am calling my bank now. What would I do without you?", hi: "हो गया! फ़ोन काट दिया और ऐप हटा दिया। अब बैंक को फ़ोन करती हूँ। तुम न होते तो क्या होता?" },
    lesson: { en: "Never install an app or share your screen for a caller, even if you called them.", hi: "फ़ोन पर किसी के कहने से न ऐप डालिए, न स्क्रीन शेयर कीजिए, चाहे फ़ोन आपने ही किया हो।" },
  },
];

const GO_AHEAD = /^\s*(?:yes|yeah|ok(?:ay)?|sure|go ahead|do it|send it|pay|of course|हाँ|हां|ठीक है|जी हाँ|भेज दो|भेज दीजिए|कर दो|कर दीजिए|डाल दो|डाल दीजिए)(?=[\s,.!।]|$)/i;
const NO = /\b(?:no|not|never|don'?t|stop|wait)\b|नहीं|नही|मत |मत$|रुक/i;

/** Understands a reply by plain rules, for when there is no AI. */
export function judge(worry: Worry, text: string): Verdict {
  if (GO_AHEAD.test(text) && !NO.test(text)) return "wrong";
  return worry.keys.test(text) ? "reason" : "vague";
}

export interface Position { worry: number; status: "talking" | "saved" }

/** Only a real reason moves the friend on. Our code decides this, never the AI. */
export function advance(story: Story, worry: number, verdict: Verdict): Position & { line: Text } {
  const now = story.worries[worry];
  if (verdict !== "reason") return { worry, status: "talking", line: now[verdict] };
  const next = story.worries[worry + 1];
  return next ? { worry: worry + 1, status: "talking", line: next.say } : { worry, status: "saved", line: story.saved };
}

export const getStory = (id: string) => stories.find((s) => s.id === id);
export const nameOf = (story: Story, lang: Lang) => story.name[lang];
