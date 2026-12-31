import { doorApproach, centreOf, flipped } from '../../../src/content/rooms';
import type { Likeness } from './likeness';
import { built, planBuild, supply, type Goal } from './builder';
import type { RoomBox } from './box';
import { Explorer, spotKey, type Spot } from './explorer';
import { MAX_PROPS, type RoomSample } from './sample';

export const FACES = 1800, FACES_LARGE = 2700, ALIKE = 0.85, AKIN = 0.7;

export interface RoomReport {
  id: string; floor: number; seed: number; room: number; size: string;
  crossing: string; blocks: number; nooks: string[]; highest: number; reached: number; places: number;
  water: number; lava: number; fire: number; faces: number; props: number; like: string; share: number;
  fails: string[]; notes: string[];
}

interface Way { ok: boolean; blocks: number; dug: number; reason: string }

const TRIES = 6;
const at = (key: string) => { const [x, y, z] = key.split(',').map(Number); return { x, y, z }; };

function way(box: RoomBox, walk: Explorer, reached: ReadonlySet<string>, goal: Goal, shell: boolean): Way {
  let blocks = 0, dug = 0, now = box, explorer = walk, seen = reached;
  for (let i = 0; i < TRIES; i++) {
    const plan = planBuild(now, [...seen].map(k => ({ ...at(k), swim: false })), goal, (n, x, y, z) => {
      const a = explorer.spots.get(spotKey(n)), b = explorer.spots.get(`${x},${y},${z}`);
      return !a || !b || explorer.can(a, b);
    });
    if (!plan) return { ok: false, blocks, dug, reason: 'no way even building' };
    blocks += plan.blocks; dug += plan.dug;
    const have = supply(box, reached, shell);
    if (have < blocks) return { ok: false, blocks, dug, reason: `needs ${blocks} blocks and only ${have} are at hand` };
    now = built(now, plan);
    explorer = new Explorer(now);
    const before = seen;
    const onto = new Set(plan.at.map(([x, y, z]) => `${x},${y},${z}`));
    seen = explorer.reach([...seen].map(k => { const c = at(k); while (onto.has(spotKey(c))) c.y++; return explorer.spots.get(spotKey(c)); }).filter((s): s is Spot => !!s));
    if ([...seen].some(k => { const c = at(k); return goal(c.x, c.y, c.z); })) return { ok: true, blocks, dug, reason: '' };
    if (seen.size <= before.size && !plan.blocks && !plan.dug) break;
  }
  return { ok: false, blocks, dug, reason: `the player does not make it with ${blocks} blocks placed` };
}

function wayOut(box: RoomBox, walk: Explorer, reached: ReadonlySet<string>, goal: Goal): Way {
  const own = way(box, walk, reached, goal, false);
  if (own.ok) return own;
  const dug = way(box, walk, reached, goal, true);
  return dug.ok ? { ...dug, reason: `${own.reason}` } : dug;
}

function place(key: string): string { const [x, y, z] = key.split(','); return `${x},${z} h${y}`; }

export function checkRoom(sample: RoomSample, likeness: Likeness, fought = false): RoomReport {
  const { template, room, carved, settled } = sample;
  const fails: string[] = [], notes: string[] = [];
  const t = flipped(template, room.flipX, room.flipZ);
  const walk = new Explorer(settled);
  const doors = Object.entries(doorApproach(t)).map(([side, tiles]) => {
    const [x, z] = tiles![1], spot = walk.spots.get(`${x},0,${z}`);
    return { side, spot: spot ?? (fought ? walk.column(x, z)[0] : undefined) };
  });
  for (const d of doors) if (!d.spot) (fought ? notes : fails).push(`door ${d.side}: nobody can stand in front of it`);
  const real = doors.filter((d): d is { side: string; spot: Spot } => !!d.spot);

  const settledBy = settled.changes(carved);
  if (settledBy.elems || settledBy.blocks) fails.push(`left alone, ${settledBy.elems} liquid or fire cells and ${settledBy.blocks} blocks change (first at ${settledBy.first})`);

  const from = new Map(real.map(d => [d.side, walk.reach([d.spot])]));
  const crossings: string[] = [];
  let most = 0;
  const short: Record<string, string[]> = {}, hard: Record<string, string[]> = {};
  const opened = fought ? null : settled.opened(), openWalk = opened && new Explorer(opened);
  const all = new Set<string>();
  for (const seen of from.values()) for (const k of seen) all.add(k);
  for (const a of real) for (const b of real) {
    if (a === b || from.get(a.side)!.has(spotKey(b.spot))) continue;
    const w = wayOut(settled, walk, from.get(a.side)!, (x, y, z) => x === b.spot.x && y === b.spot.y && z === b.spot.z);
    if (!w.ok) fails.push(`${a.side} to ${b.side}: ${w.reason}`);
    else if (w.reason) (short[a.side] ??= []).push(`${b.side} ${w.reason}`);
    const start = openWalk?.spots.get(spotKey(a.spot));
    if (!start || !openWalk!.reach([start]).has(spotKey(b.spot))) (hard[a.side] ??= []).push(b.side);
    crossings.push(`${a.side}>${b.side}:${w.ok ? w.blocks || 'dig' : '-'}`);
    most = Math.max(most, w.blocks);
  }

  for (const [side, ways] of Object.entries(short)) notes.push(`from ${side} the room has too little to build with: ${ways.join(', ')}`);

  if (!fought) for (const [side, to] of Object.entries(hard)) notes.push(`no peaceful way from ${side} to ${to.join(', ')}`);

  const [cx, cz] = centreOf(t), centre = walk.column(cx, cz)[0];
  if (centre) for (const k of walk.reach([centre])) all.add(k);
  const home = new Set(real.map(d => spotKey(d.spot)));
  const free = new Set<string>(home);
  const stuck: string[][] = [];
  const pending = new Set([...all].filter(k => !free.has(k)));
  while (pending.size) {
    const first = pending.values().next().value as string, s = walk.spots.get(first)!;
    const seen = walk.reach([s], q => free.has(spotKey(q)));
    const out = [...seen].some(k => free.has(k));
    if (out) { free.add(first); pending.delete(first); continue; }
    const group = [...seen];
    stuck.push(group);
    for (const k of group) pending.delete(k);
    pending.delete(first);
  }
  for (const group of stuck) {
    const w = way(settled, walk, new Set(group), (x, y, z) => free.has(`${x},${y},${z}`), true);
    if (!w.ok) fails.push(`no way out of ${place(group[0])} (${group.length} places): ${w.reason}`);
    else notes.push(`out of ${place(group[0])} only with ${w.blocks ? `${w.blocks} blocks` : 'digging'}`);
  }

  const nooks: string[] = [];
  for (const [c, r, h] of fought ? [] : template.nooks ?? []) {
    const x = room.flipX ? room.w - 1 - c : c, z = room.flipZ ? room.d - 1 - r : r;
    const taken = settled.solid(x, h, z);
    const there: Goal = (a, b, e) => taken ? Math.abs(a - x) + Math.abs(e - z) <= 1 && Math.abs(b - h) <= 1 : a === x && b === h && e === z;
    if ([...all].some(k => { const q = at(k); return there(q.x, q.y, q.z); })) { nooks.push(`${c},${r} h${h}: on foot`); continue; }
    const w = wayOut(settled, walk, all, there);
    if (w.ok && w.reason) notes.push(`nook ${c},${r} h${h}: ${w.reason}`);
    if (w.ok) nooks.push(`${c},${r} h${h}: ${w.blocks} blocks, ${w.dug} dug`);
    else { nooks.push(`${c},${r} h${h}: out of reach`); fails.push(`nook ${c},${r} h${h}: ${w.reason}`); }
  }

  const limit = room.w * room.d > 208 ? FACES_LARGE : FACES;
  if (sample.faces > limit) fails.push(`${sample.faces} faces, over the limit of ${limit}`);
  if (sample.props > MAX_PROPS) fails.push(`${sample.props} details, over the limit of ${MAX_PROPS}`);
  const like = likeness.closest(template);
  if (like.share >= ALIKE) fails.push(`${Math.round(like.share * 100)} % the same as ${like.id}`);
  else if (like.share >= AKIN) notes.push(`${Math.round(like.share * 100)} % the same as ${like.id}`);

  let water = 0, lava = 0, fire = 0, highest = 0;
  for (let z = 0; z < room.d; z++) for (let x = 0; x < room.w; x++) for (let y = -4; y < room.height; y++) {
    const k = settled.elem(x, y, z) >> 6;
    if (k === 1) water++; else if (k === 2) lava++; else if (k === 3) fire++;
  }
  for (const k of all) highest = Math.max(highest, Number(k.split(',')[1]));
  const direct = crossings.length ? crossings.join(' ') : 'on foot';
  return {
    id: template.id, floor: sample.floor, seed: sample.seed, room: room.id, size: `${room.w}x${room.d}x${room.height}`,
    crossing: direct, blocks: most, nooks, highest, reached: all.size, places: walk.spots.size,
    water, lava, fire, faces: sample.faces, props: sample.props, like: like.id, share: like.share, fails, notes,
  };
}
