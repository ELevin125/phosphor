import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { toCaptions, transcribe } from '@remotion/install-whisper-cpp';
import { parse } from 'yaml';
import { chunkAtPauses, type PauseRule, type Span, type Word } from './timing';

export type Take = {
  /** A file in public/videos/<slug>/. */
  readonly file: string;
  /** Seconds inside that file. Leave out for the whole take. */
  readonly from?: number;
  readonly to?: number;
  /** Silence placed before this take, kept whole. Use it before the outro. */
  readonly gap?: number;
};
/** The `longform:` block of beats.yaml. */
export type Settings = {
  readonly takes?: readonly Take[];
  readonly pauses?: Partial<PauseRule>;
  /** Pauses to protect: any second inside one, on the joined takes, and the length to keep. */
  readonly holds?: readonly { readonly at: number; readonly keep: number }[];
  /** Largest speed-up for slow stretches. 1 (the default) is off. */
  readonly speedup?: number;
  /** Stretches of the joined takes that are never sped up: demos, jokes. */
  readonly keepPace?: readonly Span[];
  /** Loudness below which a window counts as silence, in dB. */
  readonly quiet?: number;
  /** Let the picture run on: seconds added to the boundary BEFORE this beat. */
  readonly extend?: Readonly<Record<string, number>>;
};
type Doc = { theme?: string; longform?: Settings; beats: { id: string; duration: number; vo: string }[] };

export const project = (slug: string) => {
  const root = process.cwd();
  const dir = join(root, 'projects', slug);
  if (!existsSync(join(dir, 'beats.yaml'))) throw new Error(`no projects/${slug}/beats.yaml`);
  const doc = parse(readFileSync(join(dir, 'beats.yaml'), 'utf8')) as Doc;
  const out = join(root, 'out', slug);
  const qa = join(out, 'qa');
  mkdirSync(qa, { recursive: true });
  return { root, dir, media: join(root, 'public', 'videos', slug), out, qa, doc, settings: doc.longform ?? {}, compId: `${slug}-${doc.theme ?? 'gizmo'}` };
};

export const readCaptions = (dir: string): Word[] => JSON.parse(readFileSync(join(dir, 'captions.json'), 'utf8')) as Word[];

export const duration = (wav: string): number =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav], { encoding: 'utf8' }));

/** Silences in a voice file. The default finds only clear pauses in vo.wav, which process-vo levels to -16 LUFS. */
export const silences = (wav: string, noise = -41, min = 0.08): Span[] => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', wav, '-af', `silencedetect=n=${noise}dB:d=${min}`, '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`ffmpeg could not read ${wav}`);
  const spans: Span[] = [];
  let start: number | null = null;
  for (const m of r.stderr.matchAll(/silence_(start|end): (-?[\d.]+)/g)) {
    if (m[1] === 'start') start = Math.max(0, Number(m[2]));
    else if (start !== null) {
      spans.push([start, Number(m[2])]);
      start = null;
    }
  }
  if (start !== null) spans.push([start, duration(wav)]);
  return spans;
};

/** Words in one short clip, with times relative to its start. */
const hearClip = async (wav: string): Promise<Word[]> => {
  const result = await transcribe({
    inputPath: wav, whisperPath: join(process.cwd(), '.tooling', 'whisper.cpp'), whisperCppVersion: '1.5.5', model: 'medium.en',
    tokenLevelTimestamps: true, printOutput: false, additionalArgs: [['-t', String(Math.max(4, availableParallelism() - 2))]],
  });
  const words: Word[] = [];
  for (const c of toCaptions({ whisperCppOutput: result }).captions) {
    const last = words[words.length - 1];
    if (last && !c.text.startsWith(' ')) {
      last.text += c.text;
      last.endMs = c.endMs;
    } else words.push({ text: c.text, startMs: c.startMs, endMs: c.endMs });
  }
  return words.filter((w) => w.text.trim() !== '');
};

/**
 * Transcribe in pieces cut at real pauses, one at a time.
 *
 * Whisper's word times drift over a long file. Each piece starts at a known
 * time, so the error cannot build up. Parallel runs fight over the same cores.
 */
export const hear = async (wav: string, qa: string, noise = -41): Promise<Word[]> => {
  const dir = join(qa, 'chunks');
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const cuts = chunkAtPauses(silences(wav, noise, 0.12), duration(wav));
  const all: Word[] = [];
  for (let i = 0; i + 1 < cuts.length; i += 1) {
    const clip = join(dir, `c${String(i).padStart(3, '0')}.wav`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', cuts[i]!.toFixed(3), '-to', cuts[i + 1]!.toFixed(3), '-i', wav, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', clip]);
    for (const w of await hearClip(clip)) all.push({ ...w, startMs: w.startMs + cuts[i]! * 1000, endMs: w.endMs + cuts[i]! * 1000 });
  }
  console.log(`  ${cuts.length - 1} pieces, ${all.length} words heard`);
  return all;
};
