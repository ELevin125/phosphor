/**
 * Join the takes, shorten dead air, and optionally even out slow delivery.
 *
 *   takes in public/videos/<slug>/  ->  vo.raw.wav, which `npm run build` picks up
 *
 * Pitch is never touched. Speed changes use ffmpeg `atempo`: `rubberband` with
 * formant preservation made the voice tinny, measurably so even at 1.005x.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { hear, project, type Take } from './shared';
import { PAUSES, pauseTarget, type Span } from './timing';

const SR = 48000;
const HOP = 960; // 20 ms
const FADE = Math.round(0.008 * SR);

/** Stereo float samples, interleaved. */
const decode = (file: string, filter?: string): Float32Array => {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', file, ...(filter ? ['-af', filter] : []), '-ar', String(SR), '-ac', '2', '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const encode = (x: Float32Array, file: string): void => {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s24le', file], { input: Buffer.from(x.buffer, x.byteOffset, x.byteLength) });
};
const at = (t: number): number => Math.round(t * SR) * 2;
/** A copy with short fades, so no join clicks. */
const faded = (x: Float32Array): Float32Array => {
  const y = x.slice();
  const n = y.length / 2;
  if (n <= 2 * FADE) return y;
  for (let i = 0; i < FADE; i += 1) {
    for (const ch of [0, 1]) {
      y[i * 2 + ch]! *= i / FADE;
      y[(n - 1 - i) * 2 + ch]! *= i / FADE;
    }
  }
  return y;
};
const concat = (parts: readonly Float32Array[]): Float32Array => {
  const out = new Float32Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
};
const stamp = (t: number): string => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

export const pace = async (slug: string): Promise<void> => {
  const { media, qa, settings } = project(slug);
  const takes: readonly Take[] = settings.takes ?? [{ file: 'raw.wav' }];
  for (const t of takes) {
    if (t.file === 'vo.raw.wav' || t.file === 'vo.wav') throw new Error(`${t.file} is written by the pipeline. Keep your recording under another name, such as raw.wav`);
    if (!existsSync(join(media, t.file))) throw new Error(`no public/videos/${slug}/${t.file}`);
  }

  // 1. join the takes
  const holds = [...(settings.holds ?? [])];
  const cache = new Map<string, Float32Array>();
  const joined: Float32Array[] = [];
  let length = 0;
  const push = (p: Float32Array) => {
    joined.push(p);
    length += p.length / 2 / SR;
  };
  for (const t of takes) {
    const src = cache.get(t.file) ?? decode(join(media, t.file));
    cache.set(t.file, src);
    if (t.gap) {
      holds.push({ at: length + t.gap / 2, keep: t.gap });
      push(new Float32Array(at(t.gap)));
    }
    push(faded(src.subarray(at(t.from ?? 0), t.to === undefined ? src.length : at(t.to))));
  }
  const x = concat(joined);
  const total = x.length / 2 / SR;

  // 2. loudness every 20 ms, across both channels
  const db: number[] = [];
  for (let i = 0; i + HOP * 2 <= x.length; i += HOP * 2) {
    let e = 0;
    for (let j = i; j < i + HOP * 2; j += 1) e += x[j]! * x[j]!;
    db.push(10 * Math.log10(e / (HOP * 2) + 1e-12));
  }
  const sorted = [...db].sort((a, b) => a - b);
  const quiet = settings.quiet ?? -48;
  const floor = sorted[Math.floor(sorted.length * 0.05)]!;
  const loud = sorted[Math.floor(sorted.length * 0.9)]!;
  console.log(`  room ${floor.toFixed(0)} dB, speech ${loud.toFixed(0)} dB, silence below ${quiet} dB`);
  if (floor > quiet || loud < quiet + 12) console.warn('  ! the silence level does not fit this recording: set longform.quiet in beats.yaml between those two');

  // 3. shorten pauses, cutting from the middle of each
  const rule = { ...PAUSES, ...settings.pauses };
  const usedHolds = new Set<unknown>();
  const kept: Float32Array[] = [];
  const map: { old: number; now: number }[] = [];
  const breaks: number[] = [];
  let pos = 0;
  let now = 0;
  const keep = (to: number) => {
    map.push({ old: pos, now });
    kept.push(faded(x.subarray(at(pos), at(to))));
    now += to - pos;
  };
  for (let i = 0; i < db.length; i += 1) {
    if (db[i]! >= quiet) continue;
    let j = i;
    while (j < db.length && db[j]! < quiet) j += 1;
    const [a, b] = [i * 0.02, j * 0.02];
    i = j;
    const hold = holds.find((h) => h.at >= a - 0.05 && h.at <= b + 0.05);
    if (hold) usedHolds.add(hold);
    const want = hold ? Math.min(b - a, hold.keep) : pauseTarget(b - a, rule);
    if (b - a >= 0.2) breaks.push((a + b) / 2);
    if (want > b - a - 0.01) continue;
    keep(a + want / 2);
    pos = b - want / 2;
  }
  keep(total);
  for (const h of holds) if (!usedHolds.has(h)) console.warn(`  ! nothing silent at ${stamp(h.at)}, so that hold did nothing`);
  let y = concat(kept);
  const toNew = (t: number): number => {
    const m = map.filter((k) => k.old <= t).pop() ?? map[0]!;
    return m.now + Math.max(0, t - m.old);
  };
  console.log(`  ${stamp(total)} -> ${stamp(y.length / 2 / SR)}, ${kept.length - 1} pauses shortened`);

  // 4. speed up slow stretches, only when asked
  const max = settings.speedup ?? 1;
  if (max > 1) {
    const tmp = join(qa, 'pace.wav');
    encode(y, tmp);
    const mids = (await hear(tmp, qa, quiet)).map((w) => (w.startMs + w.endMs) / 2000);
    const end = y.length / 2 / SR;
    const bounds = [0];
    for (const b of breaks.map(toNew)) if (b - bounds[bounds.length - 1]! >= 5 && end - b >= 2) bounds.push(b);
    bounds.push(end);
    const rate = bounds.slice(1).map((b, k) => mids.filter((m) => m >= bounds[k]! && m < b).length / (b - bounds[k]!));
    const median = [...rate].sort((a, b) => a - b)[Math.floor(rate.length / 2)]!;
    const guarded: Span[] = [...(settings.keepPace ?? []), ...holds.map((h): Span => [h.at, h.at])].map(([a, b]) => [toNew(a), toNew(b)]);
    console.log(`  usual pace ${median.toFixed(2)} words/s`);
    y = concat(rate.map((r, k) => {
      const [a, b] = [bounds[k]!, bounds[k + 1]!];
      const piece = y.subarray(at(a), at(b));
      const f = r > 0 ? Math.min(max, (0.97 * median) / r) : 1;
      if (f < 1.005 || guarded.some((g) => g[0] < b && g[1] >= a)) return faded(piece);
      encode(piece, tmp);
      console.log(`    ${stamp(a)}-${stamp(b)}  ${r.toFixed(2)} words/s  x${f.toFixed(2)}`);
      return faded(decode(tmp, `atempo=${f.toFixed(4)}`));
    }));
  }
  encode(y, join(media, 'vo.raw.wav'));
  console.log(`✓ vo.raw.wav ${stamp(y.length / 2 / SR)}\n  next: npm run build ${slug}`);
};
