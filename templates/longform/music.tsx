import React from 'react';
import { Audio, Sequence, interpolate, staticFile } from 'remotion';
import { BEATS } from './beats.generated';

/**
 * The soundtrack: one track per stretch of the video, changing on section cuts. Upbeat for the peaks, lofi under the
 * calm parts, and real silence before the biggest moment.
 *
 * `entry` is where the track starts, in seconds: take a bar line from public/music/analysis (npm run analyse-music).
 * `lufs` is the track's own loudness (ffmpeg -i track -af ebur128 -f null -). `target` is where it should sit:
 * -29 for peaks, -32 under explanations, with the voice at -16.
 */
export type Track = { readonly src: string; readonly from: number; readonly to: number; readonly entry: number; readonly lufs: number; readonly target: number; readonly fadeIn?: number; readonly fadeOut?: number };
export const start = (id: string) => BEATS.slice(0, BEATS.findIndex((b) => b.id === id)).reduce((s, b) => s + b.durationInFrames, 0);
export const END = BEATS.reduce((s, b) => s + b.durationInFrames, 0);

export const TRACKS: readonly Track[] = [
  // { src: 'synthwave/track.mp3', from: 0, to: start('explain'), entry: 13.0, lufs: -8, target: -29, fadeIn: 3 },
  // { src: 'lofi/track.mp3', from: start('explain'), to: END, entry: 20.8, lufs: -12, target: -32, fadeOut: 60 },
];

export const MusicBed: React.FC = () => (
  <>
    {TRACKS.map((m, i) => {
      const len = m.to - m.from; const fi = m.fadeIn ?? 15; const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
      return (
        <Sequence key={i} from={m.from} durationInFrames={len + (m.fadeOut ? 0 : 12)} layout="none">
          <Audio src={staticFile(`music/${m.src}`)} trimBefore={Math.round(m.entry * 30)}
            volume={(f) => 10 ** ((m.target - m.lufs) / 20) * Math.min(
              interpolate(f, [0, fi], [0, 1], clamp),
              // an explicit fade ends on the cut; otherwise a short tail runs past it, so two tracks overlap a little
              m.fadeOut ? interpolate(f, [len - m.fadeOut, len], [1, 0], clamp) : interpolate(f, [len - 6, len + 12], [1, 0], clamp),
            )} />
        </Sequence>
      );
    })}
  </>
);
