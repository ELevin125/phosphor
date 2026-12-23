import { describe, expect, it } from 'vitest';
import { boundaryPause, chunkAtPauses, findPhrase, mergeSpans, pauseTarget, transferTimes } from './timing';

const words = (text: string, step = 500) =>
  text.split(' ').map((t, i) => ({ text: t, startMs: i * step, endMs: i * step + step - 100 }));

describe('pauseTarget', () => {
  it('leaves short pauses alone and never lengthens one', () => {
    for (const l of [0.05, 0.2, 0.35]) expect(pauseTarget(l)).toBe(l);
    for (let l = 0; l < 6; l += 0.05) expect(pauseTarget(l)).toBeLessThanOrEqual(l + 1e-9);
  });
  it('caps long ones', () => expect(pauseTarget(8)).toBe(0.9));
});

it('mergeSpans joins a pause broken by a breath', () => {
  expect(mergeSpans([[1, 2], [2.1, 3], [5, 6]], 0.25)).toEqual([[1, 3], [5, 6]]);
});

it('chunkAtPauses only cuts inside silences and keeps the ends', () => {
  expect(chunkAtPauses([[2, 2.4], [6, 6.4], [9, 9.2], [19, 19.4]], 20)).toEqual([0, 6.2, 20]);
});

describe('transferTimes', () => {
  it('moves exact matches and spreads corrected words between them', () => {
    const r = transferTimes(words('hello Mark Zbikowski again'), words('hello Mark zagroski again', 1000));
    expect(r.matched).toBe(3);
    expect(r.words.map((w) => w.text)).toEqual(['hello', 'Mark', 'Zbikowski', 'again']);
    expect(r.words[2]!.startMs).toBe(1900);
    expect(r.words[2]!.endMs).toBe(3000);
    expect(r.words[3]!.startMs).toBe(3000);
  });
});

describe('boundaryPause', () => {
  it('prefers a real pause over a nearer blip', () => {
    expect(boundaryPause(10, [[9.95, 10.05], [10.3, 11]])).toEqual([10.3, 11]);
  });
  it('reports running straight through as null', () => expect(boundaryPause(10, [[4, 5]])).toBeNull());
});

it('findPhrase ignores punctuation and counts repeats', () => {
  const w = words('So, run it. Then run it again');
  expect(findPhrase(w, 'run it')).toBe(1);
  expect(findPhrase(w, 'run it', 2)).toBe(4);
  expect(findPhrase(w, 'nope')).toBe(-1);
});
