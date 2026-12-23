/**
 * Tools for long landscape videos. The guide is
 * .claude/skills/phosphor/references/long-form.md
 *
 * Options are plain words because npm swallows anything starting with `--`.
 */
import { bounds } from './longform/bounds';
import { cues } from './longform/cues';
import { pace } from './longform/pace';
import { render, scan, stills } from './longform/shots';
import { words } from './longform/words';

const USAGE = `usage: npm run lf <command> <slug> [options]

  voice, in this order
    pace     join the takes and shorten dead air      -> vo.raw.wav
             (then npm run build <slug>, and review transcript.md)
    words    measure exact word times                 -> captions.json
    bounds   put every section cut in a pause         -> beats.yaml

  picture
    cues     check every phrase a scene waits for
    stills   [beat:0.5 | seconds ...]  one sheet      -> out/<slug>/qa/stills.png
    scan     [every Nth frame]  find frames that throw
    render   [1080 | 4k] [deliver]  720p by default   -> out/<slug>/renders/`;

const [command, slug, ...rest] = process.argv.slice(2);
const args = rest.map((a) => a.replace(/^--/, ''));
const COMMANDS: Record<string, (slug: string, args: readonly string[]) => void | Promise<void>> = { pace, words, bounds, cues, stills, scan, render };
const run = COMMANDS[command ?? ''];
if (!run || !slug) {
  console.error(USAGE);
  process.exit(1);
}
try {
  await run(slug, args);
} catch (e) {
  console.error(`x ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
}
