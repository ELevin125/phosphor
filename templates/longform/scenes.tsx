/** One example of each style. Replace both; they are here to show how the pieces fit. */
import React from 'react';
import { Page, Arrow, Cells, HI, Hand, Label } from './calm';
import { Mat, Note, Put, SANS, Sheet, Tape, View, drop, ease, useT } from './world';

const BYTES = [0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0, 0xff, 0xff, 0, 0];

/** A peak: the workbench, a tilted camera, things that land. */
export const Hook: React.FC = () => {
  const { f, dur, cue } = useT();
  const hit = cue('first line');
  return (
    <View keys={[[0, 820, 120, 0.86, 22, -3], [hit, 820, 160, 0.94, 16, -1], [dur, 820, 190, 1.02, 10, 0]]} shake={6 * (f >= hit ? Math.exp(-(f - hit) / 4) : 0)}>
      <Mat />
      <Sheet rows={2} get={(i) => BYTES[i] ?? 0} look={(i) => (i < 2 ? { face: 'coral', lift: 30 * (1 - ease(f, 4 + i * 4, 8)) } : undefined)} />
      <Tape x={0} y={-120} p={ease(f, 6, 14)}>your first shot</Tape>
      <Put x={260} y={300} w={620} h={220} p={drop(f, hit)} r={-2} style={{ background: '#F6F1E6', borderRadius: 6, display: 'grid', placeItems: 'center', fontFamily: SANS, fontWeight: 800, fontSize: 64, color: '#1B2A2D' }}>lands on the word</Put>
      <Note x={1080} y={180} p={drop(f, hit + 8)} write={(l) => ease(f, hit + 14 + l * 10, 12)} lines={['handwriting', 'draws', 'in']} />
    </View>
  );
};

/** Calm: the slate, one thing moving at a time, no sound. */
export const Explain: React.FC = () => {
  const { f, dur, cue } = useT();
  const at = cue('one thing');
  return (
    <Page keys={[[0, 960, 540, 1], [dur, 960, 520, 1.1]]}>
      <Label x={200} y={240} p={ease(f, 0, 14)}>SECTION NAME</Label>
      <Cells x={200} y={360} bytes={BYTES} size={92} p={ease(f, 4, 20)} fill={(i) => (i < 2 ? HI.gold : undefined)} fp={() => ease(f, at, 14)} dim={(i) => BYTES[i] === 0} />
      <Arrow d="M292 640V480" head={[292, 480, -Math.PI / 2]} p={ease(f, at + 6, 14)} />
      <Hand x={200} y={660} p={ease(f, at + 14, 16)}>one label, on the word that needs it</Hand>
    </Page>
  );
};
