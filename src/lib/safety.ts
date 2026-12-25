/**
 * Spotting messages from someone who may be in danger.
 *
 * This never blocks or hides anything. It only decides whether to show the sender crisis lines
 * straight away, and whether the AI companion should stop chatting and point to real help. It is a
 * short list of phrases, not a diagnosis: it will miss things, so help is always one tap away anyway.
 */
const DISTRESS = [
  /\b(kill|killing|hurt|hurting|harm|harming|cut|cutting)\s+my\s?self\b/,
  /\b(end|ending|take|taking)\s+(my|my own)\s+life\b/,
  /\bend(ing)?\s+it\s+all\b/,
  /\bsuicid(e|al)\b/,
  /\bself[\s-]?harm/,
  /\b(want|wanna|going|ready|wish)\s+(to\s+)?(die|be dead)\b/,
  /\bwish\s+i\s+(was|were)\s+(dead|never born)\b/,
  /\b(don'?t|do not|no longer)\s+want\s+to\s+(live|be alive|be here|exist|wake up)\b/,
  /\bno\s+(reason|point)\s+(to|in)\s+(live|living|going on)\b/,
  /\bbetter\s+off\s+(dead|without\s+me)\b/,
  /\bcan'?t\s+go\s+on(\s+(any\s?more|any longer|like this|living)|\s*[.!]*$)/,
  /\b(overdos(e|ed|ing)|took\s+too\s+many\s+pills)\b/,
  /\bkms\b/,
];

export function mayBeInDanger(text: string): boolean {
  const normalized = text.toLowerCase().replace(/[\u2018\u2019\u02bc]/g, "'").replace(/\s+/g, ' ');
  return DISTRESS.some((pattern) => pattern.test(normalized));
}

export const SAFETY_REPLY =
  "I'm an AI, so I can't give you the help you deserve right now, but a person can. If you might be in danger, " +
  'please call your local emergency number or a crisis line now. You can find one for your country on the Crisis page. ' +
  'If there is someone nearby you trust, tell them you need company. You matter, and you do not have to handle this alone.';
