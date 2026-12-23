/**
 * The calm register: a flat page. No tilt, no keycaps, no shadows, no sound. Lines draw themselves and the camera barely moves.
 * `slate` (flat dark panel) is the look that was picked; `notebook` and `schematic` are the two that were not.
 * Text here snaps to whole pixels, so a creep slower than about 0.1 px a frame crawls in visible steps: move faster or hold still.
 * Peaks stay on the dark teal workbench (world.tsx); cutting between the two is the contrast.
 */
import React from 'react';
import { AbsoluteFill, Easing, getInputProps, interpolate, useCurrentFrame } from 'remotion';
import { Grain, HANDW, MARKER, MONO, SANS, art, ease, ordered, useT } from './world';

/** Which calm look: 'notebook' (hand-drawn), 'schematic' (crisp light vector), 'slate' (flat dark panel). Input prop `calm`. */
type Theme = { readonly ink: string; readonly accent: string; readonly muted: string; readonly faint: string; readonly bg: string; readonly card: string; readonly hand: boolean; readonly dark: boolean; readonly hi: { readonly gold: string; readonly coral: string; readonly teal: string; readonly blue: string; readonly grey: string } };
const THEMES: Record<string, Theme> = {
  notebook: { ink: '#22324A', accent: '#C9362B', muted: 'rgba(34,50,74,0.62)', faint: 'rgba(34,50,74,0.4)', bg: '#F7F4EC', card: '#FFE27A', hand: true, dark: false, hi: { gold: 'rgba(255,196,61,0.55)', coral: 'rgba(255,120,96,0.45)', teal: 'rgba(64,190,170,0.42)', blue: 'rgba(90,150,235,0.35)', grey: 'rgba(120,130,140,0.18)' } },
  schematic: { ink: '#1B2330', accent: '#E4572E', muted: 'rgba(27,35,48,0.6)', faint: 'rgba(27,35,48,0.28)', bg: '#FAFAF7', card: '#FFFFFF', hand: false, dark: false, hi: { gold: '#FFD66B', coral: '#FFAE9C', teal: '#9EE0D2', blue: '#B9D3FA', grey: '#E7E9EC' } },
  slate: { ink: '#DCEBE6', accent: '#FF8A70', muted: 'rgba(220,235,230,0.6)', faint: 'rgba(220,235,230,0.25)', bg: '#0E2125', card: '#15343A', hand: false, dark: true, hi: { gold: 'rgba(247,195,83,0.38)', coral: 'rgba(255,127,102,0.38)', teal: 'rgba(80,200,180,0.32)', blue: 'rgba(110,160,240,0.3)', grey: 'rgba(220,235,230,0.08)' } },
};
export const STYLE = String((getInputProps() as { calm?: string }).calm ?? 'slate');
export const T: Theme = THEMES[STYLE] ?? THEMES.notebook!;
export const INK = T.ink;
export const RED = T.accent;
export const HI = T.hi;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Camera keys: [frame, x, y, zoom]. Flat: translate and scale only, slow ease. */
export type PanKey = readonly [number, number, number, number];
export const Page: React.FC<{ readonly keys?: readonly PanKey[]; readonly children: React.ReactNode }> = ({ keys: raw = [[0, 960, 540, 1]], children }) => {
  const f = useCurrentFrame(); const keys = ordered(raw);
  let i = 0; while (i < keys.length - 2 && f >= keys[i + 1]![0]) i += 1;
  const a = keys[i]!; const b = keys[i + 1] ?? a;
  const p = b[0] === a[0] ? 1 : interpolate(f, [a[0], b[0]], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const x = a[1] + (b[1] - a[1]) * p; const y = a[2] + (b[2] - a[2]) * p; const z = a[3] * (b[3] / a[3]) ** p;
  return (
    <AbsoluteFill data-phosphor="decor" style={{ background: T.bg, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transformOrigin: '0 0', transform: `translate(${960 - x * z}px, ${540 - y * z}px) scale(${z})` }}>
        <div style={{ position: 'absolute', left: -2000, top: -2000, width: 6000, height: 5000, ...(STYLE === 'schematic'
          ? { backgroundImage: 'radial-gradient(rgba(27,35,48,0.16) 1.6px, transparent 1.8px)', backgroundSize: '40px 40px' }
          : STYLE === 'slate'
            ? { backgroundImage: 'linear-gradient(rgba(160,220,210,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(160,220,210,0.06) 1px, transparent 1px)', backgroundSize: '40px 40px' }
            : { backgroundImage: [
              'linear-gradient(rgba(70,120,170,0.16) 1.5px, transparent 1.5px)', 'linear-gradient(90deg, rgba(70,120,170,0.16) 1.5px, transparent 1.5px)',
              'linear-gradient(rgba(70,120,170,0.07) 1px, transparent 1px)', 'linear-gradient(90deg, rgba(70,120,170,0.07) 1px, transparent 1px)'].join(','),
            backgroundSize: '200px 200px, 200px 200px, 40px 40px, 40px 40px' }) }} />
        {children}
      </div>
      {STYLE === 'notebook' ? <AbsoluteFill style={{ backgroundImage: `url(${art('paper.png')})`, backgroundSize: '700px', mixBlendMode: 'multiply', opacity: 0.09 }} /> : null}
      <AbsoluteFill style={{ background: T.dark ? 'radial-gradient(1500px 950px at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.35) 125%)' : 'radial-gradient(1400px 900px at 50% 45%, rgba(0,0,0,0) 60%, rgba(60,45,20,0.06) 125%)' }} />
      <Grain />
    </AbsoluteFill>
  );
};

/** An ink line that draws itself. */
export const Ink: React.FC<{ readonly d: string; readonly p: number; readonly color?: string; readonly w?: number; readonly dash?: boolean }> = ({ d, p, color = INK, w: w0 = 5, dash }) => {
  const w = T.hand ? w0 : Math.max(2, w0 * 0.65);
  return p <= 0.001 ? null : (
    <svg style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }} width={1} height={1}>
      {dash ? <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray="14 12" opacity={Math.min(1, p * 2)} /> : <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - p} />}
    </svg>
  );
};
/** An arrow: the line draws, the head appears at the end. Head drawn from the last two points given. */
export const Arrow: React.FC<{ readonly d: string; readonly head: readonly [number, number, number]; readonly p: number; readonly color?: string; readonly w?: number }> = ({ d, head: [hx, hy, ang], p, color = INK, w = 5 }) => (
  <>
    <Ink d={d} p={p} color={color} w={w} />
    {p > 0.92 ? <Ink d={`M${hx + 26 * Math.cos(ang + 2.6)} ${hy + 26 * Math.sin(ang + 2.6)}L${hx} ${hy}L${hx + 26 * Math.cos(ang - 2.6)} ${hy + 26 * Math.sin(ang - 2.6)}`} p={1} color={color} w={w} /> : null}
  </>
);
/** Highlighter: a sweep from left to right with ragged ends. */
export const Hi: React.FC<{ readonly x: number; readonly y: number; readonly w: number; readonly h: number; readonly p: number; readonly color?: string; readonly r?: number }> = ({ x, y, w, h, p, color = HI.gold, r = -0.6 }) =>
  p <= 0.001 ? null : (
    <div style={{ position: 'absolute', left: x, top: y, width: T.hand ? w * p : w, height: h, background: color, opacity: T.hand ? 1 : Math.min(1, p * 1.4), mixBlendMode: T.hand ? 'multiply' : 'normal', borderRadius: T.hand ? '6px 14px 8px 12px / 12px 6px 14px 8px' : 4, transform: T.hand ? `rotate(${r}deg)` : undefined }} />
  );
/** Handwriting that writes itself left to right. */
export const Hand: React.FC<{ readonly x: number; readonly y: number; readonly p: number; readonly size?: number; readonly color?: string; readonly r?: number; readonly bold?: boolean; readonly children: React.ReactNode }> = ({ x, y, p, size = 44, color = INK, r = 0, bold, children }) =>
  p <= 0.001 ? null : T.hand ? (
    <div style={{ position: 'absolute', left: x, top: y, fontFamily: HANDW, fontWeight: bold ? 700 : 400, fontSize: size, lineHeight: 1.15, color, whiteSpace: 'pre', transform: `rotate(${r}deg)`, clipPath: `inset(-30% ${100 - 104 * p}% -30% -4%)` }}>{children}</div>
  ) : (
    <div style={{ position: 'absolute', left: x, top: y + 4, fontFamily: SANS, fontWeight: bold ? 800 : 600, fontSize: size * 0.82, lineHeight: 1.25, letterSpacing: '0.005em', color: color === RED ? RED : color, whiteSpace: 'pre', opacity: Math.min(1, p * 1.8), transform: `translateY(${(1 - Math.min(1, p * 1.8)) * 10}px)` }}>{children}</div>
  );
/** A row of byte cells in ink. `fill(i)` is a highlighter colour or undefined. */
export const Cells: React.FC<{ readonly x: number; readonly y: number; readonly bytes: readonly (string | number)[]; readonly size?: number; readonly p?: number; readonly fill?: (i: number) => string | undefined; readonly fp?: (i: number) => number; readonly dim?: (i: number) => boolean }> = ({ x, y, bytes, size = 64, p = 1, fill, fp = () => 1, dim }) => (
  <>
    {bytes.map((b, i) => {
      const t = typeof b === 'number' ? b.toString(16).toUpperCase().padStart(2, '0') : b;
      const c = fill?.(i);
      return (
        <div key={i} style={{ position: 'absolute', left: x + i * size, top: y, width: size, height: size, opacity: Math.min(1, Math.max(0, p * bytes.length - i)) }}>
          {c ? <Hi x={2} y={2} w={size - 4} h={size - 4} p={fp(i)} color={c} r={0} /> : null}
          <div style={{ position: 'absolute', inset: 0, border: `3px solid ${INK}`, marginLeft: i ? -3 : 0, borderRadius: 2 }} />
          <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: MONO, fontWeight: 600, fontSize: size * 0.44, color: dim?.(i) ? T.faint : INK }}>{t}</div>
        </div>
      );
    })}
  </>
);
/** A flat sticky note, drawn rather than photographed. */
export const PadNote: React.FC<{ readonly x: number; readonly y: number; readonly p: number; readonly w?: number; readonly r?: number; readonly children?: React.ReactNode }> = ({ x, y, p, w = 300, r = -3, children }) =>
  p <= 0.001 ? null : (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: w, background: T.card, transform: `translate(0, ${(1 - p) * 24}px) rotate(${T.hand ? r : 0}deg)`, opacity: Math.min(1, p * 1.6), boxShadow: T.hand ? '0 2px 0 rgba(120,90,10,0.25), 4px 10px 16px rgba(60,45,10,0.12)' : 'none', border: T.hand ? 'none' : `3px solid ${T.ink}`, borderRadius: T.hand ? 0 : 12, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: T.hand ? 34 : 12, background: T.hand ? 'rgba(200,150,20,0.18)' : T.hi.gold }} />
      {children}
    </div>
  );
/** A real, physical sticky note: yellow paper, a slight curl, marker writing. Drops in and settles. */
export const Sticky: React.FC<{ readonly x: number; readonly y: number; readonly p: number; readonly write: number; readonly w?: number; readonly r?: number; readonly children: string }> = ({ x, y, p, write, w = 250, r = -4, children }) =>
  p <= 0.001 ? null : (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: w, opacity: Math.min(1, p * 3), transformOrigin: '50% 0', transform: `translateY(${(1 - p) * -40}px) rotate(${r + (1 - p) * 6}deg) scale(${1 + (1 - p) * 0.12})`,
      background: 'linear-gradient(170deg, #FBE27A 0%, #F6D457 62%, #EDC646 100%)', boxShadow: `0 ${4 + 18 * p}px ${10 + 22 * p}px rgba(0,0,0,${0.25 + 0.2 * p}), inset 0 -14px 18px rgba(150,110,10,0.16)`, borderRadius: '2px 2px 4px 14px / 2px 2px 4px 10px' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 44, background: 'linear-gradient(180deg, rgba(160,120,10,0.16), rgba(160,120,10,0))' }} />
      <div style={{ position: 'absolute', left: 22, top: 54, fontFamily: MARKER, fontSize: 30, lineHeight: 1.3, color: '#23292E', whiteSpace: 'pre', clipPath: `inset(-10% ${100 - 104 * write}% -10% -4%)` }}>{children}</div>
    </div>
  );
/** Small printed label, for section titles in the margin. */
export const Label: React.FC<{ readonly x: number; readonly y: number; readonly p: number; readonly children: string }> = ({ x, y, p, children }) => (
  <div style={{ position: 'absolute', left: x, top: y, fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: '0.14em', color: T.muted, opacity: p }}>{children}</div>
);
