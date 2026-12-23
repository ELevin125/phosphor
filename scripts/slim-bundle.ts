/**
 * Bundle one project without copying the whole media library.
 *
 * `bundle()` copies `public/` into a fresh directory under /tmp on every call
 * and nothing deletes it. With 14 GB of footage in `public/`, five QA runs
 * filled the disk. So: stage only the media this project mentions, as hard
 * links, and always bundle to the same place.
 */
import { existsSync, linkSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { bundle } from '@remotion/bundler';
import { withAliases } from './webpack-override';

const ROOT = process.cwd();

const link = (from: string, to: string): void => {
  if (statSync(from).isDirectory()) {
    for (const f of readdirSync(from)) link(join(from, f), join(to, f));
    return;
  }
  mkdirSync(dirname(to), { recursive: true });
  if (existsSync(to)) {
    if (statSync(to).ino === statSync(from).ino) return;
    unlinkSync(to);
  }
  linkSync(from, to);
};

/** Falls back to the full `public/` when `slug` is not a project folder. */
export const bundleProject = async (slug: string): Promise<string> => {
  const dir = join(ROOT, 'projects', slug);
  const base = { entryPoint: join(ROOT, 'src', 'index.ts'), onProgress: () => undefined, webpackOverride: withAliases };
  // BUNDLE_DIR lets two tools bundle the same project at once without overwriting each other.
  const outDir = join(ROOT, 'out', slug, 'qa', process.env['BUNDLE_DIR'] ?? '.bundle');
  if (!existsSync(dir)) return bundle({ ...base, outDir });

  const staged = join(ROOT, 'out', slug, 'qa', '.public');
  mkdirSync(staged, { recursive: true });
  const source = readdirSync(dir).filter((f) => /\.(tsx?|yaml)$/.test(f)).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
  const videos = new Set([slug, ...[...source.matchAll(/videos\/([a-z0-9-]+)/g)].map((m) => m[1]!)]);
  for (const path of ['music', ...[...videos].map((v) => `videos/${v}`)]) {
    const from = join(ROOT, 'public', path);
    if (existsSync(from)) link(from, join(staged, path));
  }
  // Shared gameplay footage: only the clips this project names, because they are hundreds of MB each.
  for (const m of source.matchAll(/background\/([^'"`]+\.(?:mkv|mp4|webm|mov))/g)) {
    const from = join(ROOT, 'public', 'background', m[1]!);
    if (existsSync(from)) link(from, join(staged, 'background', m[1]!));
  }
  return bundle({ ...base, outDir, publicDir: staged });
};
