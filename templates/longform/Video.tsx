import React from 'react';
import { Audio, Sequence } from 'remotion';
import { Beat, Stage } from '@kit';
import type { ThemeName } from '@theme';
import { AUDIO_SRC, BEATS, PROFILE } from './beats.generated';
import { MusicBed } from './music';
import { Outro } from './outro';
import { Explain, Hook } from './scenes';
import { art, cueIn } from './world';

/** One component per beat id. `npm run lf cues` reads this table, so keep it a plain object. */
const SCENES: Readonly<Record<string, React.FC>> = {
  hook: Hook,
  explain: Explain,
  outro: Outro,
};
export const start = (id: string) => BEATS.slice(0, BEATS.findIndex((b) => b.id === id)).reduce((s, b) => s + b.durationInFrames, 0);
/** Frame in the whole video where `phrase` is said, plus an offset. */
const c = (id: string, phrase: string, d = 0, nth = 1) => start(id) + Math.max(0, cueIn(id, phrase, nth) + d);
/** A run of key presses. */
export const keys = (from: number, n: number, every: number, vol: number): [number, string, number][] => Array.from({ length: n }, (_, i) => [Math.round(from + i * every), `key${(i * 7) % 4}.wav`, vol * (0.75 + 0.25 * Math.sin(i * 2.3))]);
/** [frame, sound, volume]. Only at peaks and physical moments. Calm sections get none, which is what makes the rest land. */
const SOUNDS: readonly (readonly [number, string, number])[] = [
  [c('hook', 'first line'), 'thud.wav', 0.34],
];

export const Video: React.FC<{ readonly theme: ThemeName; readonly debug?: boolean }> = ({ theme, debug }) => (
  <>
    <Stage beats={BEATS} theme={theme} debug={debug} profile={PROFILE} audioSrc={AUDIO_SRC} captions={null}>
      {BEATS.map((b) => { const S = SCENES[b.id]; return <Beat key={b.id} id={b.id}>{S ? <Full><S /></Full> : null}</Beat>; })}
    </Stage>
    {SOUNDS.map(([at, src, v], i) => <Sequence key={i} from={at} durationInFrames={24} layout="none"><Audio src={art(src)} volume={v} /></Sequence>)}
    <MusicBed />
  </>
);
/** Beats sit inside the landscape safe area; this steps back out to the full frame. */
const Full: React.FC<{ readonly children: React.ReactNode }> = ({ children }) => <div style={{ position: 'absolute', left: -96, top: -48, width: 1920, height: 1080 }}>{children}</div>;
