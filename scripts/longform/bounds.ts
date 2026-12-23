/**
 * Put every beat boundary inside a pause, so no picture cuts mid-sentence.
 * Rewrites the `duration` lines in beats.yaml.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { duration, project, readCaptions, silences } from './shared';
import { boundaryPause, mergeSpans, splitWords } from './timing';

/** Extra picture after the last word. */
const END = 0.4;
/** Measured on handmade-exe: at -41 dB a third of the real pauses are missed and five cuts landed on speech. */
const QUIET = -36;

export const bounds = (slug: string): void => {
  const { dir, media, doc, settings } = project(slug);
  const captions = readCaptions(dir);
  const review = join(dir, 'transcript.md');
  if (!existsSync(review)) throw new Error('no transcript.md: run npm run build first');
  const text = readFileSync(review, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const sections = [...text.matchAll(/^## (\S+)\s*\n([\s\S]*?)(?=^## |(?![\s\S]))/gm)].map((m) => ({ id: m[1]!, count: splitWords(m[2]!).length }));
  const ids = doc.beats.map((b) => b.id);
  if (sections.map((s) => s.id).join() !== ids.join()) throw new Error(`transcript.md and beats.yaml list different beats:\n  ${sections.map((s) => s.id).join(' ')}\n  ${ids.join(' ')}`);
  const counted = sections.reduce((s, x) => s + x.count, 0);
  if (counted !== captions.length) throw new Error(`transcript.md has ${counted} words and captions.json has ${captions.length}: run npm run build ${slug}`);

  const vo = join(media, 'vo.wav');
  const quiet = mergeSpans(silences(vo, QUIET), 0.25);
  const starts = [0];
  let k = 0;
  let straight = 0;
  for (const [i, s] of sections.slice(0, -1).entries()) {
    k += s.count;
    const last = captions[k - 1]!;
    const next = captions[k]!;
    const pause = boundaryPause((last.endMs + next.startMs) / 2000, quiet);
    const extra = settings.extend?.[ids[i + 1]!] ?? 0;
    const t = (pause ? pause[1] - 0.06 : next.startMs / 1000 - 0.1) + extra;
    if (!pause) straight += 1;
    if (t <= starts[starts.length - 1]!) throw new Error(`"${ids[i + 1]}" would start before "${s.id}" does: check the word times (npm run lf words ${slug})`);
    starts.push(t);
    console.log(`  ${ids[i + 1]!.padEnd(12)} ${t.toFixed(2).padStart(7)}  ${pause ? `${(pause[1] - pause[0]).toFixed(2)}s pause` : 'NO PAUSE   '}${extra ? ` +${extra}s` : ''}  ...${last.text.trim()} | ${next.text.trim()}`);
  }
  if (straight > 0) console.warn(`  ! ${straight} boundar${straight === 1 ? 'y lands' : 'ies land'} on speech: move the section break, or check those cuts by ear`);

  const ends = [...starts.slice(1), duration(vo) + END];
  const path = join(dir, 'beats.yaml');
  const yaml = readFileSync(path, 'utf8');
  const from = yaml.search(/^beats:/m);
  let n = 0;
  const body = yaml.slice(from).replace(/^(\s+(?:- )?)duration: [\d.]+/gm, (_, pad: string) => {
    const d = ends[n]! - starts[n]!;
    n += 1;
    return `${pad}duration: ${d.toFixed(3)}`;
  });
  if (n !== ids.length) throw new Error(`found ${n} durations for ${ids.length} beats; beats.yaml was not changed`);
  writeFileSync(path, yaml.slice(0, from) + body);
  execFileSync('npx', ['tsx', 'scripts/build-beats.ts', slug], { stdio: 'inherit' });
  console.log(`✓ ${ids.length} beats timed\n  next: npm run lf cues ${slug}`);
};
