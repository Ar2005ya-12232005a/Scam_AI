import type { ReplyKind, Step } from "@/lib/types";

const LEAVING = /\b(?:hang(?:ing)? up|cut(?:ting)? (?:the|this) (?:call|phone)|end(?:ing)? (?:the|this) (?:call|chat)|good ?bye|bye|block(?:ing)? you)\b|(?:फ़ोन|फोन|कॉल) (?:रख|काट)|अलविदा/;
const CHECKING = /\b(?:check|verify|bank|branch|family|son|daughter|police|myself|1930)\b|जाँच|जांच|बैंक|शाखा|परिवार|बेटे|बेटी|पुलिस|खुद/;
const STAYING = /(?:won'?t|will not|not|नहीं).{0,14}(?:cut|hang|leave|tell any|काट|रख|बताऊ)|(?:cut|hang|काट|रख|बताऊ\S*|किसी को).{0,8}(?:नहीं)|(?:don'?t|please do not|मत).{0,14}(?:arrest|block|close)|(?:गिरफ़्तार|गिरफ्तार|ब्लॉक|बंद).{0,6}मत/;
const UNSURE = /(?:don'?t|do not|didn'?t|can'?t|cannot) (?:know|understand|get|hear|remember|follow)|(?:समझ|पता|याद|सुनाई).{0,8}नहीं/;
const REFUSING = /\b(?:no|nope|not|never|won'?t|don'?t|can'?t|refuse|fraud|scam|scammer|fake|cheat|liar|lying|lie|nahi|nahin|report)\b|नहीं|नही|मत |ठग|धोखा|झूठ|फ्रॉड|फ़र्ज़ी|फर्जी|भरोसा/;
const ASKING = /\?|\b(?:who|what|why|how|when|where|which|really|proof|kaun|kya|kyun|kyon|kaise)\b|कौन|क्या|क्यों|कैसे|कब|कहाँ|कहां|किस|सबूत/;
const AGREEING = /\b(?:yes|yeah|ok|okay|sure|fine|alright|all right|go ahead|tell me|done|sent|sending|ready|please|sorry|haan|han|ji|theek|thik|achha|accha)\b|हाँ|हां|जी|ठीक|अच्छा|बताइए|बताइये|बताओ|भेज|कर द|कर रह|तैयार/;

const WILL_CHECK = /\b(?:check|verify|confirm)\b.{0,25}\b(?:myself|first|with)\b|\bmyself\b|\b(?:ask|call|talk to|speak to|tell) (?:to )?(?:my (?:son|daughter|husband|wife|family|bank)|the (?:bank|police)|him|her|rahul)\b|\bgo to (?:the|my) (?:bank|branch)\b|खुद.{0,25}(?:फ़ोन|फोन|जाँच|जांच|पूछ|देख|जाकर)|(?:बेटे|बेटी|परिवार|घर|पति|पत्नी|राहुल).{0,12}(?:से|में|को).{0,20}(?:पूछ|बात|फ़ोन|फोन)|(?:शाखा|बैंक|दफ़्तर) (?:में )?जा/i;
/** They said they would check it for themselves, or ask someone. */
export const saysWillCheck = (text: string) => WILL_CHECK.test(text.replace(/’/g, "'").normalize("NFC"));

const wordsOf = (text: string) => new Set(text.toLowerCase().split(/[\s,.!?।'"’]+/).filter(Boolean));

function alike(a: string, b: string): number {
  const [x, y] = [wordsOf(a), wordsOf(b)];
  const shared = [...x].filter((word) => y.has(word)).length;
  return shared / Math.max(1, x.size + y.size - shared);
}

/**
 * Works out a typed or spoken reply without AI, so a conversation never gets
 * stuck. When unsure it says "question", which never counts against anyone.
 */
export function guessReply(step: Step, text: string): ReplyKind {
  const said = text.toLowerCase().replace(/’/g, "'").normalize("NFC");
  const offered = (...kinds: ReplyKind[]) => kinds.find((k) => step.choices.some((c) => c.kind === k)) ?? step.choices[0].kind;

  const close = step.choices
    .flatMap((c) => [c.text.hi, c.text.en].map((line) => ({ kind: c.kind, score: alike(line, text) })))
    .sort((a, b) => b.score - a.score)[0];
  if (close && close.score >= 0.6) return close.kind;

  if (STAYING.test(said)) return offered("comply", "question");
  if (LEAVING.test(said)) return CHECKING.test(said) ? "verify" : "stop";
  if (UNSURE.test(said)) return offered("question", "resist");
  if (REFUSING.test(said)) return offered("resist", "question");
  if (ASKING.test(said)) return offered("question", "resist");
  if (AGREEING.test(said)) return offered("comply", "question");
  return offered("question", "resist");
}
