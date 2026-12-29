import type { Lang, Text } from "@/lib/types";

/** What a scammer says when they will not let go and there is no AI to find the words. */
const lines: Text[] = [
  { en: "Everything has been explained to you. There is no more time, just do as you are told.", hi: "सब कुछ आपको समझाया जा चुका है। अब समय नहीं है, जो कहा है बस वही कीजिए।" },
  { en: "Arguing will not help. This is for your own good, please finish it now.", hi: "बहस से कुछ नहीं होगा। यह आपके ही भले के लिए है, इसे अभी पूरा कीजिए।" },
  { en: "If you delay any more, you will be responsible for what happens next.", hi: "अब और देर हुई, तो आगे जो होगा उसकी ज़िम्मेदारी आपकी होगी।" },
  { en: "This is the last time you are being told. Let us finish this right now.", hi: "यह आखिरी बार कहा जा रहा है। चलिए, इसे अभी खत्म करते हैं।" },
];

export const holdLine = (lang: Lang, stays: number) => lines[stays % lines.length][lang];
