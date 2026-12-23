/** Stills, a whole-video error scan, and numbered renders, all from one small reused bundle. */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { openBrowser, renderFrames, renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { bundleProject } from '../slim-bundle';
import { project } from './shared';

/** ANGLE runs Chrome on the GPU: about 37% faster than the default here, with the same picture. */
const chromiumOptions = { gl: 'angle' } as const;
const FPS = 30;

/** `beat:0.5` is halfway through a beat, `83.2` is a time in seconds. No arguments: the middle of every beat. */
export const stills = async (slug: string, args: readonly string[]): Promise<void> => {
  const { qa, doc, compId } = project(slug);
  const dir = join(qa, 'stills');
  mkdirSync(dir, { recursive: true });
  const serveUrl = await bundleProject(slug);
  const puppeteerInstance = await openBrowser('chrome', { chromiumOptions });
  const composition = await selectComposition({ serveUrl, id: compId, puppeteerInstance });
  const jobs = (args.length ? args : doc.beats.map((b) => `${b.id}:0.5`)).map((label) => {
    const [id, part] = label.split(':');
    const i = doc.beats.findIndex((b) => b.id === id);
    if (i < 0 && !(Number(label) >= 0)) throw new Error(`"${label}" is neither beat:fraction nor a time in seconds`);
    const t = i < 0 ? Number(label) : doc.beats.slice(0, i).reduce((s, b) => s + b.duration, 0) + Number(part ?? 0.5) * doc.beats[i]!.duration;
    return { label, frame: Math.max(0, Math.min(composition.durationInFrames - 1, Math.round(t * composition.fps))), file: join(dir, `${label.replace(':', '-')}.png`) };
  });
  const queue = [...jobs];
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (let j = queue.shift(); j; j = queue.shift()) {
      await renderStill({ composition, serveUrl, output: j.file, frame: j.frame, puppeteerInstance, scale: 0.5, onBrowserLog: (l) => l.type === 'error' && console.log(l.text) });
    }
  }));
  await puppeteerInstance.close({ silent: true });
  const sheet = join(qa, 'stills.png');
  execFileSync('montage', ['-font', 'DejaVu-Sans', '-pointsize', '17', '-fill', 'white', ...jobs.flatMap((j) => ['-label', j.label, j.file]), '-tile', '3x', '-geometry', '640x360+4+4', '-background', '#333', sheet]);
  console.log(`✓ ${jobs.length} stills: ${sheet}`);
};

/** Render every Nth frame tiny. A frame that throws is found in a minute or two instead of late in the real render. */
export const scan = async (slug: string, args: readonly string[]): Promise<void> => {
  const { qa, compId } = project(slug);
  const outputDir = join(qa, 'scan');
  mkdirSync(outputDir, { recursive: true });
  const serveUrl = await bundleProject(slug);
  const composition = await selectComposition({ serveUrl, id: compId, chromiumOptions });
  await renderFrames({
    composition, serveUrl, outputDir, imageFormat: 'jpeg', jpegQuality: 40, scale: 0.2, everyNthFrame: Number(args[0] ?? 5), concurrency: 6,
    chromiumOptions, inputProps: {}, onStart: () => undefined, onFrameUpdate: () => undefined,
  });
  console.log('✓ no frame throws');
};

/** 720p unless told otherwise: `1080`, or `4k` for the upload. `deliver` copies it to deliver/. */
export const render = async (slug: string, args: readonly string[]): Promise<void> => {
  const { out, compId } = project(slug);
  const dir = join(out, 'renders');
  mkdirSync(dir, { recursive: true });
  const uhd = args.includes('4k');
  const full = args.includes('1080');
  const n = Math.max(0, ...readdirSync(dir).map((f) => Number(/-(\d{3})(?:-[\w-]+)?\.mp4$/.exec(f)?.[1] ?? 0))) + 1;
  const outputLocation = join(dir, `${compId}-${String(n).padStart(3, '0')}${uhd ? '-4k' : full ? '' : '-720p'}.mp4`);
  const serveUrl = await bundleProject(slug);
  const composition = await selectComposition({ serveUrl, id: compId, chromiumOptions });
  if (composition.fps !== FPS) console.warn(`  ! ${composition.fps} fps; the long-form timing code assumes ${FPS}`);
  let said = -1;
  await renderMedia({
    composition, serveUrl, outputLocation, scale: uhd ? 2 : full ? 1 : 2 / 3, codec: 'h264', crf: uhd ? 16 : 18, x264Preset: uhd ? 'slow' : 'medium',
    imageFormat: 'png', pixelFormat: 'yuv420p', colorSpace: 'bt709', audioBitrate: '320k', concurrency: 6, chromiumOptions,
    onProgress: ({ progress }) => {
      const p = Math.floor(progress * 10);
      if (p > said) {
        said = p;
        console.log(`  ${p * 10}%`);
      }
    },
  });
  console.log(`✓ ${outputLocation}`);
  if (args.includes('deliver')) {
    mkdirSync(join(out, 'deliver'), { recursive: true });
    copyFileSync(outputLocation, join(out, 'deliver', `${slug}.mp4`));
    console.log(`✓ copied to out/${slug}/deliver/${slug}.mp4`);
  }
};
