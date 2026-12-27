export interface ShadowTell {
  ready: number;
  shots: number;
  strokes: number;
  lead: number;
  rings: number;
  bombs: number;
  missiles: number;
}

const tells = new Map<number, ShadowTell>();

export function shadowTell(id: number): ShadowTell {
  let t = tells.get(id);
  if (!t) tells.set(id, t = { ready: 9, shots: 0, strokes: 0, lead: 0, rings: 0, bombs: 0, missiles: 0 });
  return t;
}
