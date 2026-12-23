/**
 * The workbench, for working sections and peaks: one cutting mat, one light from the top left, one camera.
 * Everything else is an object lying on it. The calm sections use calm.tsx instead.
 * Copied from templates/longform when the project was made, so change it freely here.
 */
import React from 'react';
import { AbsoluteFill, Easing, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as bricolage } from '@remotion/google-fonts/BricolageGrotesque';
import { loadFont as plex } from '@remotion/google-fonts/IBMPlexMono';
import { loadFont as marker } from '@remotion/google-fonts/PermanentMarker';
import { loadFont as kalam } from '@remotion/google-fonts/Kalam';
import { useBeat } from '@kit';
import { BEATS, CAPTIONS, FPS } from './beats.generated';

const o = { subsets: ['latin' as const] };
export const SANS = bricolage('normal', { weights: ['500', '700', '800'], ...o }).fontFamily;
export const MONO = plex('normal', { weights: ['500', '600', '700'], ...o }).fontFamily;
export const MARKER = marker('normal', { weights: ['400'], ...o }).fontFamily;
export const HANDW = kalam('normal', { weights: ['400', '700'], ...o }).fontFamily;
export const art = (f: string) => staticFile(`videos/__SLUG__/art/${f}`);

// ------------------------------------------------------------------ timing
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
/** Before the voice is recorded, spread each beat's script line evenly over the beat so scenes can be built early. */
const WORDS: readonly { readonly text: string; readonly startMs: number }[] = CAPTIONS.length > 0 ? CAPTIONS : (() => {
  let at = 0;
  return BEATS.flatMap((b) => {
    const said = b.vo.split(/\s+/); const ms = (b.durationInFrames / FPS) * 1000; const t0 = at; at += ms;
    return said.map((text, i) => ({ text, startMs: t0 + (i / said.length) * ms }));
  });
})();
/** Frame inside beat `id` at which the nth `phrase` is spoken. Throws if it is not said there: `npm run lf cues` finds those early. */
export const cueIn = (id: string, phrase: string, nth = 1): number => {
  const i = BEATS.findIndex((b) => b.id === id);
  if (i < 0) throw new Error(`no beat called ${id}`);
  const t0 = (BEATS.slice(0, i).reduce((s, b) => s + b.durationInFrames, 0) / FPS) * 1000;
  const t1 = t0 + (BEATS[i]!.durationInFrames / FPS) * 1000;
  const w = WORDS.filter((c) => c.startMs >= t0 - 2 && c.startMs < t1 - 2);
  const want = phrase.split(' ').map(norm);
  for (let k = 0, n = 0; k < w.length; k += 1) if (want.every((x, j) => norm(w[k + j]?.text ?? '') === x) && (n += 1) === nth) return Math.max(0, Math.round(((w[k]!.startMs - t0) / 1000) * FPS));
  throw new Error(`"${phrase}" #${nth} not in ${id}`);
};
export const useT = () => {
  const f = useCurrentFrame();
  const { id, durationInFrames } = useBeat();
  return { f, dur: durationInFrames, cue: (p: string, nth = 1) => cueIn(id, p, nth) };
};
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const ease = (f: number, at: number, d: number, e = Easing.bezier(0.2, 0.8, 0.2, 1)) => interpolate(f, [at, at + d], [0, 1], { ...clamp, easing: e });
/** Falls and settles: 0 to 1 with one small overshoot. */
export const drop = (f: number, at: number, stiffness = 260, damping = 17) => (f < at ? 0 : spring({ frame: f - at, fps: FPS, config: { stiffness, damping, mass: 0.8 } }));
export const rand = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

// ------------------------------------------------------------------ camera
/** [frame, x, y, zoom, tilt, turn]: the mat point in the middle of the picture. A segment shorter than 2 frames is a cut. */
export type Key = readonly [number, number, number, number, number, number];
/** Film grain that changes every frame. It is there to break up banding in the dark gradients. */
export const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ backgroundImage: `url(${art('grain.png')})`, backgroundPosition: `${Math.floor(rand(f) * 512)}px ${Math.floor(rand(f + 900) * 512)}px`, mixBlendMode: 'overlay', opacity: 0.1 }} />;
};
/** Cue-based keys can land out of order when the voice is re-cut (a cue + offset past the beat's end): keep frames strictly increasing. */
export const ordered = <K extends readonly number[]>(keys: readonly K[]): K[] => {
  const out: K[] = [];
  for (const k of keys) { const prev = out[out.length - 1]; out.push(prev && k[0]! <= prev[0]! ? ([prev[0]! + 1, ...k.slice(1)] as unknown as K) : k); }
  return out;
};
export const View: React.FC<{ readonly keys: readonly Key[]; readonly shake?: number; readonly children: React.ReactNode }> = ({ keys: raw, shake = 0, children }) => {
  const f = useCurrentFrame(); const keys = ordered(raw);
  const at = (c: number) => {
    let i = 0; while (i < keys.length - 2 && f >= keys[i + 1]![0]) i += 1;
    const a = keys[i]!; const b = keys[i + 1] ?? a;
    const p = b[0] === a[0] ? 1 : interpolate(f, [a[0], b[0]], [0, 1], { ...clamp, easing: Easing.bezier(0.6, 0.02, 0.18, 1) });
    return c === 3 ? a[3] * (b[3] / a[3]) ** p : a[c]! + (b[c]! - a[c]!) * p;
  };
  const z = at(3) * (1 + 0.004 * Math.sin(f / 47));
  const x = at(1) + (Math.sin(f / 41) * 5) / z + (Math.sin(f * 2.7) * shake) / z;
  const y = at(2) + (Math.cos(f / 53) * 4) / z + (Math.cos(f * 3.3) * shake) / z;
  return (
    <AbsoluteFill data-phosphor="decor" style={{ background: '#0A2A2F', overflow: 'hidden' }}>
      <AbsoluteFill style={{ perspective: 2400, perspectiveOrigin: '50% 42%' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformStyle: 'flat', transformOrigin: '0 0', transform: `translate(960px, 540px) rotateX(${at(4)}deg) rotateZ(${at(5)}deg) scale(${z}) translate(${-x}px, ${-y}px)` }}>{children}</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(1500px 1000px at 22% 4%, rgba(255,240,208,0.20), rgba(255,240,208,0) 70%)', mixBlendMode: 'soft-light' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(1500px 900px at 46% 44%, rgba(3,14,17,0) 48%, rgba(3,14,17,0.62) 118%)' }} />
      <Grain />
    </AbsoluteFill>
  );
};

const M = { x: -6000, y: -4500, w: 16000, h: 12000 };
export const Mat: React.FC = () => (
  <div style={{ position: 'absolute', left: M.x, top: M.y, width: M.w, height: M.h, background: '#12464D' }}>
    <div style={{ position: 'absolute', inset: 0, backgroundImage: [
      'linear-gradient(rgba(176,232,220,0.17) 2px, transparent 2px)', 'linear-gradient(90deg, rgba(176,232,220,0.17) 2px, transparent 2px)',
      'linear-gradient(rgba(176,232,220,0.07) 1px, transparent 1px)', 'linear-gradient(90deg, rgba(176,232,220,0.07) 1px, transparent 1px)'].join(','),
      backgroundSize: '250px 250px, 250px 250px, 50px 50px, 50px 50px' }} />
    <svg width={M.w} height={M.h} style={{ position: 'absolute', inset: 0 }} stroke="rgba(176,232,220,0.11)" strokeWidth={2}>
      {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${i * 2000 - 6250} 0L${i * 2000 - 2250 + M.h} ${M.h}`} />)}
    </svg>
    {Array.from({ length: 26 }, (_, i) => <span key={i} style={{ position: 'absolute', left: 8 + i * 250, top: 1004, fontFamily: MONO, fontSize: 19, color: 'rgba(176,232,220,0.3)' }}>{i}</span>)}
    <div style={{ position: 'absolute', inset: 0, backgroundImage: `url(${art('mat.png')})`, backgroundSize: '900px', mixBlendMode: 'overlay', opacity: 0.85 }} />
  </div>
);

// ------------------------------------------------------------------ bytes
export const PITCH = 100;
const CAP = 88;
export const FACES = {
  base: ['#2B666D', '#16434A', '#E9F3EF'], coral: ['#FF8067', '#B2452F', '#2B0E07'], mint: ['#8DDFCF', '#3C8C7E', '#0A2B28'], cream: ['#F5EEDF', '#B7AB92', '#1A2B2E'],
  red: ['#DD4331', '#85200F', '#FFE7DF'], gold: ['#F7C353', '#AE7A14', '#2E1F02'],
} as const;
export type Look = { readonly face?: keyof typeof FACES; readonly text?: string; readonly lift?: number; readonly dim?: number; readonly flip?: number; readonly gone?: boolean; readonly flat?: boolean };
export const colX = (c: number) => c * PITCH + (c > 7 ? 26 : 0);
export const byteAt = (i: number) => ({ x: colX(i % 16) + CAP / 2, y: Math.floor(i / 16) * PITCH + CAP / 2 });
const hx = (v: number) => v.toString(16).toUpperCase().padStart(2, '0');

/** A zero is a flat socket in the mat. Anything else is a keycap with real thickness: the data stands up. */
export const Cap: React.FC<{ readonly x: number; readonly y: number; readonly v: number; readonly look?: Look }> = ({ x, y, v, look = {} }) => {
  const { face = 'base', lift = 0, dim = 0, flip = 0, text, gone } = look;
  if (gone) return null;
  const flat = look.flat ?? (v === 0 && !look.face);
  const box: React.CSSProperties = { position: 'absolute', left: x, top: y, width: CAP, height: CAP, borderRadius: 15, display: 'grid', placeItems: 'center', fontFamily: MONO, fontWeight: 600, fontSize: 42 };
  if (flat) return <div style={{ ...box, background: 'rgba(4,26,30,0.26)', boxShadow: 'inset 0 3px 5px rgba(2,16,19,0.5), inset 0 -1px 0 rgba(190,240,228,0.10)', color: 'rgba(200,232,225,0.24)', fontWeight: 500 }}>{hx(v)}</div>;
  const [top, side, ink] = FACES[face];
  const d = 13;
  const squash = Math.abs(Math.cos(Math.PI * flip));
  return (
    <>
      <div style={{ ...box, transform: `translate(${10 + lift * 0.32}px, ${d + 8 + lift * 0.42}px)`, background: `rgba(2,15,18,${0.5 - Math.min(0.22, lift / 600)})`, filter: `blur(${7 + lift * 0.13}px)` }} />
      <div style={{ ...box, transform: `translateY(${-lift}px) scale(${1 + lift / 650}) scaleY(${Math.max(0.04, squash)})`, color: ink, filter: dim ? `brightness(${1 - 0.5 * dim}) saturate(${1 - 0.3 * dim})` : undefined,
        background: `linear-gradient(168deg, rgba(255,255,255,0.20), rgba(255,255,255,0) 42%, rgba(0,0,0,0.10)), ${top}`,
        boxShadow: `inset 0 2px 0 rgba(255,255,255,0.34), inset 0 0 0 1px rgba(0,0,0,0.08), ${Array.from({ length: d }, (_, i) => `0 ${i + 1}px 0 ${side}`).join(',')}` }}>
        <span style={{ textShadow: ink.startsWith('#0') || ink.startsWith('#1') || ink.startsWith('#2') ? '0 1px 0 rgba(255,255,255,0.28)' : '0 -1px 0 rgba(0,0,0,0.35)' }}>{text ?? hx(v)}</span>
      </div>
    </>
  );
};
export const Sheet: React.FC<{ readonly rows: number; readonly get: (i: number) => number; readonly look?: (i: number) => Look | undefined; readonly from?: number; readonly addr?: boolean }> = ({ rows, get, look, from = 0, addr = true }) => (
  <>
    {Array.from({ length: rows }, (_, r) => (
      <React.Fragment key={r}>
        {addr ? <span style={{ position: 'absolute', left: -150, top: r * PITCH + 26 - (look?.(from + r * 16)?.lift ?? 0), width: 120, textAlign: 'right', fontFamily: MONO, fontWeight: 500, fontSize: 26, color: 'rgba(188,238,227,0.42)' }}>{(from + r * 16).toString(16).toUpperCase().padStart(4, '0')}</span> : null}
        {Array.from({ length: 16 }, (_, c) => { const i = from + r * 16 + c; return <Cap key={c} x={colX(c)} y={r * PITCH} v={get(i)} look={look?.(i)} />; })}
      </React.Fragment>
    ))}
  </>
);

// ------------------------------------------------------------------ things on the mat
export const SHADOW = (h: number) => `${h * 0.35}px ${h * 0.6}px ${h * 1.1}px rgba(2,14,17,0.46), ${h * 0.08}px ${h * 0.12}px ${h * 0.16}px rgba(2,14,17,0.4)`;
/** Put down by hand: arrives large, slightly off-angle, and lands. p is drop(). */
export const Put: React.FC<{ readonly x: number; readonly y: number; readonly w: number; readonly h?: number; readonly p: number; readonly r?: number; readonly from?: readonly [number, number]; readonly z?: number; readonly style?: React.CSSProperties; readonly children?: React.ReactNode }> = ({ x, y, w, h, p, r = 0, from = [0, -60], z = 14, style, children }) =>
  p <= 0.001 ? null : (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, transform: `translate(${from[0] * (1 - p)}px, ${from[1] * (1 - p)}px) rotate(${r + 5 * (1 - p)}deg) scale(${1 + 0.34 * (1 - p)})`, opacity: Math.min(1, p * 5), boxShadow: SHADOW(z + 70 * Math.max(0, 1 - p)), ...style }}>{children}</div>
  );
export const PAPER: React.CSSProperties = { position: 'absolute', inset: 0, backgroundImage: `url(${art('paper.png')})`, backgroundSize: '620px', mixBlendMode: 'overlay', opacity: 0.6, pointerEvents: 'none' };

/** Embossed label-maker tape. It feeds out from its left end. */
export const Tape: React.FC<{ readonly x: number; readonly y: number; readonly p: number; readonly children: string; readonly color?: string; readonly r?: number; readonly size?: number }> = ({ x, y, p, children, color = '#17191B', r = -1.2, size = 40 }) =>
  p <= 0.001 ? null : (
    <div style={{ position: 'absolute', left: x, top: y, transform: `rotate(${r}deg)`, filter: 'drop-shadow(5px 8px 6px rgba(2,14,17,0.5))' }}>
      <div style={{ clipPath: `inset(-4px ${100 - 100 * Math.min(1, p)}% -4px 0)`, background: `linear-gradient(180deg, rgba(255,255,255,0.20), rgba(255,255,255,0.03) 24%, rgba(0,0,0,0.18)), ${color}`, borderRadius: 4, padding: `${size * 0.24}px ${size * 0.6}px`, fontFamily: MONO, fontWeight: 700, fontSize: size, lineHeight: 1.1, letterSpacing: '0.09em', color: '#F7F4EA', textShadow: '0 -1px 0 rgba(255,255,255,0.5), 0 2px 1px rgba(0,0,0,0.6)', whiteSpace: 'pre', textTransform: 'uppercase' }}>{children}</div>
    </div>
  );

/** Text written left to right. */
export const Written: React.FC<{ readonly p: number; readonly style: React.CSSProperties; readonly children: React.ReactNode }> = ({ p, style, children }) => (
  <div style={{ whiteSpace: 'pre', clipPath: `inset(-30% ${100 - 104 * p}% -30% -4%)`, ...style }}>{children}</div>
);
export const Stroke: React.FC<{ readonly d: string; readonly p: number; readonly color?: string; readonly w?: number }> = ({ d, p, color = '#FF7F66', w = 10 }) =>
  p <= 0.001 ? null : (
    <svg style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }} width={1} height={1}>
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - p} />
    </svg>
  );

export const Note: React.FC<{ readonly x: number; readonly y: number; readonly p: number; readonly write: (line: number) => number; readonly lines: readonly string[]; readonly r?: number }> = ({ x, y, p, write, lines, r = 3 }) => (
  <Put x={x} y={y} w={520} h={500} p={p} r={r} z={10} style={{ background: 'linear-gradient(180deg, #F0C63F, #FFD95A 16%, #FFDF6E)', borderRadius: '3px 3px 46px 5px / 3px 3px 16px 5px' }}>
    <div style={PAPER} />
    <div style={{ position: 'absolute', left: 44, top: 70 }}>
      {lines.map((l, i) => <Written key={l} p={write(i)} style={{ fontFamily: HANDW, fontWeight: 700, color: '#263034', fontSize: i === lines.length - 1 ? 150 : 62, lineHeight: 1.16 }}>{l}</Written>)}
    </div>
  </Put>
);
export const Photo: React.FC<{ readonly x: number; readonly y: number; readonly w: number; readonly p: number; readonly r?: number; readonly src: string; readonly caption: string }> = ({ x, y, w, p, r = 5, src, caption }) => (
  <Put x={x} y={y} w={w} p={p} r={r} z={12} from={[260, -120]} style={{ background: '#F6F1E6', padding: 24, borderRadius: 5 }}>
    <Img src={art(src)} style={{ width: '100%', display: 'block', filter: 'contrast(1.06) saturate(0.82) sepia(0.12)', boxShadow: 'inset 0 0 20px rgba(0,0,0,0.4)' }} />
    <div style={{ fontFamily: HANDW, fontWeight: 700, fontSize: 50, color: '#2B363A', padding: '16px 6px 0', lineHeight: 1 }}>{caption}</div>
    <div style={PAPER} />
  </Put>
);
/** A jeweller's loupe: the loader. */
export const Loupe: React.FC<{ readonly x: number; readonly y: number; readonly lift?: number; readonly o?: number; readonly children?: React.ReactNode }> = ({ x, y, lift = 0, o: op = 1, children }) => op <= 0.01 ? null : (
  <div style={{ position: 'absolute', left: x - 165, top: y - 165 - lift, width: 330, height: 330, opacity: op }}>
    <div style={{ position: 'absolute', left: 262, top: 238, width: 300, height: 58, transformOrigin: '0 50%', transform: 'rotate(42deg)', borderRadius: 29, background: 'linear-gradient(180deg, #F08A70, #D9573C 40%, #96321C)', boxShadow: `${14 + lift * 0.3}px ${26 + lift * 0.5}px ${26 + lift * 0.2}px rgba(2,14,17,0.5)` }} />
    {children ? <div style={{ position: 'absolute', inset: 10, borderRadius: '50%', overflow: 'hidden', background: '#12464D' }}><div style={{ position: 'absolute', left: 155, top: 155, transformOrigin: '0 0', transform: `scale(1.5) translate(${-x}px, ${-y}px)` }}>{children}</div></div> : null}
    <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '24px solid #E8E0CE', background: 'radial-gradient(circle at 32% 26%, rgba(255,255,255,0.34), rgba(255,255,255,0.05) 38%, rgba(255,255,255,0) 60%, rgba(160,226,214,0.16))', boxShadow: `inset 0 0 0 4px #A79D86, inset 8px 12px 22px rgba(0,0,0,0.32), 0 0 0 4px #A79D86, ${16 + lift * 0.4}px ${26 + lift * 0.7}px ${30 + lift * 0.3}px rgba(2,14,17,0.5)` }} />
  </div>
);
/** A real recording, lying on the mat as a window. `clock` maps the current frame to seconds in the recording. */
export const Screen: React.FC<{ readonly src: string; readonly x: number; readonly y: number; readonly w: number; readonly from: number; readonly rate?: number; readonly children?: React.ReactNode }> = ({ src, x, y, w, from, rate = 1, children }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, height: (w * 950) / 1726, borderRadius: 14, overflow: 'hidden', boxShadow: SHADOW(46) }}>
    <OffthreadVideo src={art(src)} trimBefore={Math.round(from * FPS)} playbackRate={rate} muted style={{ width: '100%', height: '100%', display: 'block' }} />
    <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `scale(${w / 1726})` }}>{children}</div>
  </div>
);
