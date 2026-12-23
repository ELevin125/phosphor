/**
 * The arithmetic behind the long-form voice tools, kept free of files and
 * ffmpeg so it can be tested. Times are seconds throughout.
 */
import { align, norm } from '../align';

export type Span = readonly [number, number];
export type Word = { text: string; startMs: number; endMs: number };

/**
 * How pauses are shortened.
 *
 * The defaults are gentler than the ones `handmade-exe` shipped with. That edit
 * capped every pause near half a second, and the most-liked pacing comment on
 * the video said it never let up. A pause after a new idea is doing work.
 */
export type PauseRule = {
  /** A pause this short is left alone. */
  readonly whole: number;
  /** The share of anything beyond `whole` that survives. */
  readonly share: number;
  /** No pause ends up longer than this unless it is a hold. */
  readonly max: number;
};
export const PAUSES: PauseRule = { whole: 0.35, share: 0.4, max: 0.9 };

/** The length a pause should end up at. Never longer than it was. */
export const pauseTarget = (length: number, rule: PauseRule = PAUSES): number =>
  length <= rule.whole
    ? length
    : Math.min(length, Math.max(rule.whole, Math.min(rule.max, rule.whole + rule.share * (length - rule.whole))));

/** Merge silences separated by less than `gap`: a breath inside a pause is still the pause. */
export const mergeSpans = (spans: readonly Span[], gap: number): Span[] => {
  const out: Span[] = [];
  for (const s of spans) {
    const last = out[out.length - 1];
    if (last && s[0] - last[1] < gap) out[out.length - 1] = [last[0], Math.max(last[1], s[1])];
    else out.push(s);
  }
  return out;
};

/** Cut a recording into pieces of at least `min` seconds, always inside a silence. */
export const chunkAtPauses = (silences: readonly Span[], total: number, min = 5): number[] => {
  const cuts = [0];
  for (const [a, b] of silences) {
    const mid = (a + b) / 2;
    if (mid - cuts[cuts.length - 1]! >= min && total - mid > 3) cuts.push(mid);
  }
  return [...cuts, total];
};

/** Split `text` into words the way the captions are split. */
export const splitWords = (text: string): string[] => text.split(/\s+/).filter(Boolean);

/**
 * Give reviewed words the times of the words that were heard.
 *
 * Only exact matches take a time directly. Anything else (a fixed mishearing, a
 * word whisper dropped) is spread between its matched neighbours.
 */
export const transferTimes = <T extends Word>(reviewed: readonly T[], heard: readonly Word[]): { words: T[]; matched: number } => {
  const a = reviewed.map((w) => norm(w.text));
  const b = heard.map((w) => norm(w.text));
  const from: (Word | undefined)[] = reviewed.map(() => undefined);
  for (const s of align(a, b)) {
    if (s.a !== null && s.b !== null && a[s.a] === b[s.b]) from[s.a] = heard[s.b];
  }
  const known = from.flatMap((w, i) => (w ? [i] : []));
  const words = reviewed.map((w, i) => {
    const hit = from[i];
    if (hit) return { ...w, startMs: Math.round(hit.startMs), endMs: Math.round(hit.endMs) };
    const lo = known.filter((k) => k < i).pop();
    const hi = known.find((k) => k > i);
    if (lo === undefined || hi === undefined) return { ...w };
    const t0 = from[lo]!.endMs;
    const t1 = Math.max(t0, from[hi]!.startMs);
    const at = (n: number) => Math.round(t0 + ((n - lo - 1) / (hi - lo - 1)) * (t1 - t0));
    return { ...w, startMs: at(i), endMs: at(i + 1) };
  });
  return { words, matched: known.length };
};

/**
 * Where a beat should end: at the end of the best pause near the sentence break.
 *
 * Word times drift by up to about 0.7 s, so the break itself is only a hint. The
 * pause nearest it wins, with longer pauses favoured. Returns null when the
 * speaker ran straight through, which means the cut would land on speech.
 */
export const boundaryPause = (mid: number, silences: readonly Span[]): Span | null => {
  let best: Span | null = null;
  let score = -Infinity;
  for (const s of silences) {
    const far = Math.abs((s[0] + s[1]) / 2 - mid);
    const length = s[1] - s[0];
    if (far >= 1 || length < 0.08) continue;
    if (length - 0.3 * far > score) {
      score = length - 0.3 * far;
      best = s;
    }
  }
  return best;
};

/** Index of the nth place `phrase` is said in `words`, or -1. */
export const findPhrase = (words: readonly { readonly text: string }[], phrase: string, nth = 1): number => {
  const want = splitWords(phrase).map(norm);
  let seen = 0;
  for (let k = 0; k + want.length <= words.length; k += 1) {
    if (want.every((x, j) => norm(words[k + j]!.text) === x) && (seen += 1) === nth) return k;
  }
  return -1;
};
