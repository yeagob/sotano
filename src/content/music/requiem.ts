import cues from './requiem.json';

export interface SongBlock { readonly file: string; readonly seconds: number }

export const REQUIEM_BAR_S = cues.beatsPerBar * 60 / cues.bpm;
export const REQUIEM_OVERLAP_S = cues.overlap;

export const REQUIEM_BLOCKS: readonly SongBlock[] = cues.blockBars.map((bar, i) => ({
  file: `requiem-${String(i + 1).padStart(2, '0')}.mp3`,
  seconds: ((cues.blockBars[i + 1] ?? cues.loopBar) - bar) * REQUIEM_BAR_S,
}));

export const requiemFileSeconds = (index: number): number => {
  const next = cues.blockBars[index + 1];
  return next === undefined
    ? cues.duration - cues.blockBars[index] * REQUIEM_BAR_S
    : (next - cues.blockBars[index]) * REQUIEM_BAR_S + REQUIEM_OVERLAP_S;
};
