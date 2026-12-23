import { loadFont as loadMono } from '@remotion/google-fonts/JetBrainsMono';
import { gizmo } from './gizmo';
import type { ThemeSpec } from './types';

const MONO = '"JetBrains Mono", ui-monospace, monospace';

/**
 * The general-programming channel. Deliberately shares no colour with `gizmo`,
 * which is the Cosmic Ostrich brand: a separate channel needs its own look.
 * Flat by default; glow is spent on a few moments per video, by hand.
 */
export const teal: ThemeSpec = {
  ...gizmo,
  name: 'teal',
  description: 'Deep teal, coral and mint. Flat diagrams, JetBrains Mono throughout.',
  colors: {
    ...gizmo.colors,
    bg: '#0B2429',
    bgAlt: '#0F2E34',
    surface: '#0E2A30',
    codeBg: '#081C20',
    border: 'rgba(243, 236, 221, 0.34)',
    text: '#F3ECDD',
    textMuted: '#92989A',
    accent: '#FF7F66',
    accentAlt: '#7FD8C4',
    positive: '#7FD8C4',
    negative: '#FF5A4D',
    diffAddBg: 'rgba(127, 216, 196, 0.15)',
    diffRemoveBg: 'rgba(255, 90, 77, 0.14)',
    highlightBg: 'rgba(255, 127, 102, 0.14)',
  },
  backdrop: {
    ...gizmo.backdrop,
    css: 'linear-gradient(180deg, #0D282E 0%, #0B2429 55%, #091F23 100%)',
    grain: 0,
  },
  decor: { ...gizmo.decor, color: '#7FD8C4', fontFamily: MONO },
  type: { ...gizmo.type, display: MONO, body: MONO, mono: MONO },
  shape: {
    ...gizmo.shape,
    radiusSm: 4,
    radiusMd: 8,
    radiusLg: 12,
    borderWidth: 3,
    glow: '0 0 32px rgba(255, 127, 102, 0.28)',
  },
  captions: {
    ...gizmo.captions,
    color: '#F3ECDD',
    bg: 'rgba(8, 28, 32, 0.94)',
    activeColor: '#FF7F66',
  },
  loadFonts: () => {
    loadMono('normal', { weights: ['400', '700'], subsets: ['latin'] });
  },
};
