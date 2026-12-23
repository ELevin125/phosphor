/** Replace drifting word times with ones measured in short pieces. The reviewed words themselves stay as they are. */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hear, project, readCaptions } from './shared';
import { transferTimes } from './timing';

export const words = async (slug: string): Promise<void> => {
  const { dir, media, qa } = project(slug);
  const before = readCaptions(dir);
  const { words: after, matched } = transferTimes(before, await hear(join(media, 'vo.wav'), qa));
  const moved = after.map((w, i) => Math.abs(w.startMs - before[i]!.startMs) / 1000).sort((a, b) => a - b);
  const pick = (q: number) => moved[Math.floor((moved.length - 1) * q)]!.toFixed(2);
  console.log(`  matched ${matched}/${before.length}; moved by ${pick(0.5)}s typically, ${pick(1)}s at most`);
  if (matched < before.length * 0.85) throw new Error('too few words matched: is captions.json from this recording? Nothing was written');
  // timestampMs is the caption library's own copy of the time; a stale one would undo this
  writeFileSync(join(dir, 'captions.json'), JSON.stringify(after.map((w) => ('timestampMs' in w ? { ...w, timestampMs: w.startMs } : w)), null, 1));
  console.log(`✓ captions.json\n  next: npm run lf bounds ${slug}`);
};
