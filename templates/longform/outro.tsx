/**
 * The outro: your own voice over muted gameplay. It is an ordinary last beat, because `takes:` in beats.yaml adds
 * outro.wav to the end of the voice, with a gap of silence before it.
 */
import React from 'react';
import { AbsoluteFill, OffthreadVideo, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useT } from './world';

/** A clip in public/background/, named in full so the render bundles only that file: 'background/clip.mkv'. */
const CLIP: string = '';
const CLIP_START = 0; // seconds
const FADE = 30;

export const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { dur } = useT();
  const opacity = interpolate(f, [0, FADE, dur - FADE, dur - 1], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill data-phosphor="decor" style={{ background: '#000' }}>
      {CLIP ? <OffthreadVideo src={staticFile(CLIP)} muted trimBefore={Math.round(CLIP_START * fps)} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity }} /> : null}
    </AbsoluteFill>
  );
};
