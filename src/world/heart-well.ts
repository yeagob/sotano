// The heart well's mouth (issue #900): where the ascent from the Roots comes up inside the giant tree. The well itself is
// carved by staircase.ts (`heartRoute`); this module only names the open air over its mouth, at the centre of the roots
// hall, so that the tree, which grows later and on approach, leaves it open. It has no imports, so tree.ts can read it.
//
// The mouth is the disc of radius MOUTH_R round the tree's centre, three rows high above the grass (the hall's floor).
// The mound of grass the hall keeps at its centre lies inside that disc: with the heart well on, the well's mouth takes
// its place and the hall's floor stays flat round it.

/** The radius of the open disc over the well's mouth, round the tree's centre (the 5 × 5 well and a ring of floor round it). */
export const MOUTH_R = 4.5;

const reserved = new Map<string, Set<string>>();

/** The air cells over the heart well's mouth (`x,y,z` keys): the giant tree must not fill them when the heart well is on. */
export function heartMouthAir(cx: number, cz: number, surfaceY: number): Set<string> {
  const id = `${cx},${cz},${surfaceY}`;
  let set = reserved.get(id);
  if (!set) {
    set = new Set();
    const r = Math.ceil(MOUTH_R);
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.hypot(dx, dz) > MOUTH_R) continue;
      for (let dy = 1; dy <= 3; dy++) set.add(`${cx + dx},${surfaceY + dy},${cz + dz}`);
    }
    reserved.set(id, set);
  }
  return set;
}
