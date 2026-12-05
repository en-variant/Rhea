// Warm, human microcopy bank (Vishal's Day 1 bank, 35+ varied lines)

export const LOADING_LINES = [
  'Reading between the lines…',
  'Checking what you actually said…',
  'Sorting the sure from the maybe…',
  'Gathering receipts for every word…',
  'Making sure nothing is quietly assumed…',
  'Separating solid facts from guesswork…',
] as const;

export const STEP_INTROS = {
  paste: [
    'Paste the client message just as it arrived—typos, shorthand, and all.',
    'Drop in the raw request. Rhea will show every receipt before anyone quotes.',
    'Start with their own words. We will flag what is solid and what is still a guess.',
  ],
  review: [
    'Here is what the words actually prove—and what is still up in the air.',
    'Every green badge points to a real phrase. Everything else stays honestly open.',
    'Hover any card to trace its receipt straight back to the original message.',
  ],
  decide: [
    'A few plain choices now prevent an awkward week of rework later.',
    'Pick what fits best—each option shows what it changes for time, work, and cost.',
    'Unsure on a point? Ask for a suggestion, or leave it marked To be confirmed.',
  ],
  brief: [
    'Built strictly from confirmed facts and your own decisions—zero silent guesses.',
    'Edit anything directly in the notebook, or copy the open questions straight to your client.',
    'Every unresolved box stays loudly marked so nobody assumes it was included.',
  ],
} as const;

export const EMPTY_STATES = [
  'Nothing pasted yet—drop in an email, chat snippet, or try one of the samples below.',
  'Waiting on a real project note. Even a two-line text message works great.',
  'No open questions left! Everything on this checklist is already confirmed.',
  'No deliverables confirmed yet—answer a couple of questions or type straight into the brief.',
] as const;

export const ERROR_STATES = [
  'The wording helper took too long to reply, so we kept our plain-language question instead.',
  'Could not reach the phrasing assistant right now—no worries, everything still works offline.',
  'Please sign in with an email and a password of at least 6 characters to continue.',
  'Clipboard permission was blocked by the browser—use Download .md to save your brief instead.',
] as const;

export const SUCCESS_TOASTS = [
  'Copied! Ready to paste straight into your chat or email.',
  'Brief copied as clean Markdown with receipts intact.',
  'Questions copied—short, polite, and ranked by what blocks work first.',
  'Downloaded .md file—ready to share with your client or teammate.',
  'Decision locked in with a timestamp.',
  'Signed in—welcome back to the notebook.',
] as const;

export const AUTH_NOTES = [
  'Local-first notebook session—your pasted requests stay in your browser.',
  'Sign in to keep your workspace session clear for client and freelancer handoffs.',
  'Quick demo access is one click away if you are testing Rhea right now.',
] as const;

export function pickCopy<T extends readonly string[]>(lines: T, seed = 0): string {
  return lines[Math.abs(seed) % lines.length];
}
