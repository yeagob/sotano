/** Authored marine territory IDs are stable even where individual actors stream in and out. */
export const RAY_REEFS = [
  { offshore: 45, along: [-15, 15] },
  { offshore: 45, along: [-10, 10] },
  { offshore: 35, along: [-7, 24] },
  { offshore: 55, along: [8, -8] },
  { offshore: 43, along: [32, -34] },
  { offshore: 61, along: [-29, 30] },
] as const;
export const RAY_SLOTS = RAY_REEFS.length * 2;
/** Relative to the original 5-block shark's own patrol rectangle (not the village centre). */
export const SHARK_LANES = [[0,0],[0,25],[0,-25],[14,-6],[18,26]] as const;
export const isMarine = (id: string) => id === 'harbour-ray' || id === 'harbour-shark';
export const marineSlot = (tags: ReadonlySet<string>) => {
  for (const tag of tags) if (tag.startsWith('reef:') || tag.startsWith('shark:')) return tag;
  return undefined;
};
export function validMarineSlot(slot: string) {
  const match = /^(reef|shark):(0|[1-9]\d*)$/.exec(slot);
  return !!match && Number(match[2]) < (match[1] === 'reef' ? RAY_SLOTS : SHARK_LANES.length);
}
