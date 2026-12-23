/**
 * Check that every phrase the pictures wait for is really said in its beat.
 *
 * A missing phrase throws at render time, on the first frame of that beat, so
 * without this it turns up twenty minutes into a render. Re-cutting the voice or
 * moving a boundary is what breaks them.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { project, readCaptions } from './shared';
import { findPhrase } from './timing';

const FPS = 30;

export const cues = (slug: string): void => {
  const { dir, doc } = project(slug);
  const captions = readCaptions(dir);
  const spoken = new Map<string, typeof captions>();
  // in whole frames, exactly as the video counts them: a word on a boundary must fall on the same side here
  let frames = 0;
  for (const b of doc.beats) {
    const [a, z] = [frames, frames + Math.round(b.duration * FPS)].map((f) => (f / FPS) * 1000) as [number, number];
    spoken.set(b.id, captions.filter((c) => c.startMs >= a - 2 && c.startMs < z - 2));
    frames += Math.round(b.duration * FPS);
  }
  // Follow the imports from Video.tsx, so scene files left over from an older cut are not checked.
  const sources = new Map<string, string>();
  const read = (file: string): void => {
    const path = [`${file}.tsx`, `${file}.ts`].map((f) => join(dir, f)).find((f) => existsSync(f));
    if (!path || sources.has(path)) return;
    const src = readFileSync(path, 'utf8');
    sources.set(path, src);
    for (const m of src.matchAll(/from '\.\/([\w.-]+)'/g)) read(m[1]!);
  };
  read('Video');
  const video = sources.get(join(dir, 'Video.tsx')) ?? '';
  const table = /SCENES[^=]*=\s*\{([\s\S]*?)\n?\};/.exec(video)?.[1] ?? '';
  const beatOf = new Map([...table.matchAll(/'?([\w-]+)'?:\s*(\w+)/g)].map((m) => [m[2]!, m[1]!]));

  const calls: { beat: string; phrase: string; nth: number }[] = [];
  const text = (m: RegExpMatchArray, i: number) => (m[i] ?? m[i + 1])!;
  const STR = `(?:'([^']+)'|"([^"]+)")`;
  for (const src of sources.values()) {
    // inside a scene component: cue('phrase', nth)
    const parts = src.split(/export const (\w+): React\.FC/);
    for (let i = 1; i < parts.length; i += 2) {
      const beat = beatOf.get(parts[i]!);
      if (beat) for (const m of parts[i + 1]!.matchAll(new RegExp(`\\bcue\\(${STR}(?:,\\s*(\\d+))?\\)`, 'g'))) calls.push({ beat, phrase: text(m, 1), nth: Number(m[3] ?? 1) });
    }
    // anywhere: cueIn('beat', 'phrase', nth) and the c('beat', 'phrase', offset, nth) shorthand
    for (const m of src.matchAll(new RegExp(`\\bcueIn\\('([\\w-]+)',\\s*${STR}(?:,\\s*(\\d+))?\\)`, 'g'))) calls.push({ beat: m[1]!, phrase: text(m, 2), nth: Number(m[4] ?? 1) });
    for (const m of src.matchAll(new RegExp(`\\bc\\('([\\w-]+)',\\s*${STR}(?:,[^,()]*(?:,\\s*(\\d+))?)?`, 'g'))) calls.push({ beat: m[1]!, phrase: text(m, 2), nth: Number(m[4] ?? 1) });
  }
  let missing = 0;
  for (const c of calls) {
    const said = spoken.get(c.beat);
    if (!said) console.log(`  ? no beat called "${c.beat}"`);
    else if (findPhrase(said, c.phrase, c.nth) >= 0) continue;
    else console.log(`  x ${c.beat}: "${c.phrase}"${c.nth > 1 ? ` (time ${c.nth})` : ''} is not said there. Heard: ${said.map((w) => w.text.trim()).join(' ').slice(0, 220)}`);
    missing += 1;
  }
  console.log(`${missing ? 'x' : '✓'} ${calls.length} cues, ${missing} missing`);
  if (missing) process.exitCode = 1;
};
