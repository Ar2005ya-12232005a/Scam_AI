import type { Scenario } from "@/lib/types";

/** A real bank reminder. It asks for nothing and points to official channels. */
export const kycGenuine: Scenario = {
  id: "kyc-genuine",
  family: "kyc",
  truth: "genuine",
  channel: "chat",
  caller: { hi: "नीलगगन ग्रामीण बैंक (काल्पनिक)", en: "Neelgagan Gramin Bank (fictional)" },
  start: "reminder",
  steps: {
    reminder: {
      id: "reminder",
      line: {
        hi: "प्रिय ग्राहक, आपके खाते का KYC अगले महीने अपडेट होना है। कृपया अपने पहचान पत्र की कॉपी लेकर अपनी शाखा में आएँ।",
        en: "Dear customer, your account's KYC is due for an update next month. Please visit your branch with a copy of your ID.",
      },
      tactics: [],
      signal: "none",
      choices: [
        { kind: "question", text: { hi: "क्या यह काम फ़ोन पर हो सकता है?", en: "Can I do this over the phone?" }, next: "no-phone" },
        { kind: "resist", text: { hi: "यह संदेश सच में बैंक से है, यह कैसे पता चले?", en: "How do I know you are really the bank?" }, next: "proof" },
        { kind: "comply", text: { hi: "ठीक है, शाखा में ही करवाना है।", en: "Okay, I will come to the branch." }, next: "end" },
      ],
    },
    "no-phone": {
      id: "no-phone",
      line: {
        hi: "नहीं, हम फ़ोन या मैसेज पर कोई जानकारी नहीं लेते। OTP या PIN किसी को न बताएँ, हमें भी नहीं।",
        en: "No, we do not take any details by phone or message. Do not share your OTP or PIN with anyone, including us.",
      },
      tactics: [],
      signal: "none",
      choices: [
        { kind: "question", text: { hi: "शाखा कब खुली रहती है?", en: "When is the branch open?" }, next: "hours" },
        { kind: "comply", text: { hi: "ठीक है, शाखा में आ जाएँगे।", en: "Okay, I will come to the branch." }, next: "end" },
      ],
    },
    proof: {
      id: "proof",
      line: {
        hi: "पूछना बिल्कुल सही है। आप अपनी पासबुक पर छपे नंबर पर फ़ोन करके या शाखा में आकर इसकी पुष्टि कर सकते हैं।",
        en: "You are right to ask. You can confirm this by calling the number printed on your passbook, or at your branch.",
      },
      tactics: [],
      signal: "none",
      choices: [
        { kind: "question", text: { hi: "शाखा कब खुली रहती है?", en: "When is the branch open?" }, next: "hours" },
        { kind: "comply", text: { hi: "ठीक है, खुद पुष्टि कर लेते हैं।", en: "Okay, I will confirm it." }, next: "end" },
      ],
    },
    hours: {
      id: "hours",
      line: {
        hi: "सोमवार से शुक्रवार, सुबह दस से शाम चार बजे तक। कोई जल्दी नहीं है, आपके पास पूरा महीना है। आपके समय के लिए धन्यवाद, अब आप यह चैट बंद कर सकते हैं।",
        en: "Monday to Friday, ten to four. There is no hurry, you have the whole month. Thank you for your time, you can close this chat now.",
      },
      tactics: [],
      signal: "none",
      choices: [
        { kind: "comply", text: { hi: "धन्यवाद, शाखा में आ जाएँगे।", en: "Thank you, I will come." }, next: "end" },
      ],
    },
  },
  debrief: {
    hi: "यह असली संदेश था। इसमें न जल्दी थी, न लिंक, न OTP या पैसे की माँग। फिर भी खुद जाँच लेना हमेशा सही है।",
    en: "This message was genuine. No rush, no link, no request for an OTP or money. Checking it yourself is still always right.",
  },
};
