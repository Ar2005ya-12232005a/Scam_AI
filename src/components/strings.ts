import type { Text } from "@/lib/types";

/** Every fixed word on screen, in both languages. */
export const strings = {
  tagline: { hi: "असली कॉल और ठगी में फ़र्क पहचानने का अभ्यास", en: "Practise telling real calls from scams" },
  safety: {
    hi: "यह सिर्फ़ अभ्यास है। अपनी असली जानकारी कभी न लिखें। केवल 18 वर्ष या उससे अधिक उम्र के लिए।",
    en: "This is only practice. Never enter your real details. For adults aged 18 and over.",
  },
  start: { hi: "अभ्यास शुरू करें", en: "Start practice" },
  stop: { hi: "काटें और अनदेखा करें", en: "Hang up and ignore it" },
  verify: { hi: "काटें और खुद जाँचें", en: "Hang up and check it myself" },
  typeHere: { hi: "या यहाँ लिखें", en: "Or type here" },
  send: { hi: "भेजें", en: "Send" },
  needsTap: { hi: "समझ नहीं आया। कृपया ऊपर से एक जवाब चुनें।", en: "I didn't understand. Please tap one of the replies above." },
  failed: { hi: "कनेक्शन नहीं हुआ। फिर से कोशिश करें।", en: "Could not connect. Please try again." },
  stopHere: { hi: "यहाँ रुकना था", en: "The place to stop" },
  wellDone: { hi: "आपने सही समय पर फ़ैसला लिया।", en: "You decided at the right time." },
  showResult: { hi: "मेरा नतीजा देखें", en: "See my result" },
  blind: { hi: "आँख मूँदकर भरोसा", en: "Blind trust" },
  calibrated: { hi: "सोच-समझकर भरोसा", en: "Calibrated trust" },
  no_trust: { hi: "किसी पर भरोसा नहीं", en: "No trust" },
  again: { hi: "अगला अभ्यास", en: "Next round" },
  help: { hi: "सच में ठगी हुई हो तो 1930 पर कॉल करें या cybercrime.gov.in पर शिकायत करें।", en: "If it happens for real, call 1930 or report at cybercrime.gov.in." },
} satisfies Record<string, Text>;
