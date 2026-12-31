import { AIR, MAT } from '../../../src/content/materials';
import type { RoomBox } from './box';
import type { Spot } from './explorer';

export interface BuildPlan { blocks: number; dug: number; at: [number, number, number][]; holes: [number, number, number][] }

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const DIG = 0.01, STEP = 0.0001;

export interface Cell { x: number; y: number; z: number }
export type Goal = (x: number, y: number, z: number) => boolean;

interface Node { x: number; y: number; z: number; cost: number; prev: Node | null; put: [number, number, number][]; dig: [number, number, number][] }

export function planBuild(box: RoomBox, from: readonly Spot[], goal: Goal, walks: (n: Cell, x: number, y: number, z: number) => boolean, max = 40): BuildPlan | null {
  const buckets = new Map<number, Node[]>(), best = new Map<string, number>(), done = new Set<string>();
  const costs: number[] = [];
  const push = (n: Node) => {
    const key = `${n.x},${n.y},${n.z}`;
    if (n.cost > max || done.has(key) || (best.get(key) ?? Infinity) <= n.cost) return;
    best.set(key, n.cost);
    const c = Math.round(n.cost * 10000);
    if (!buckets.has(c)) {
      buckets.set(c, []);
      let i = costs.length;
      while (i > 0 && costs[i - 1] < c) i--;
      costs.splice(i, 0, c);
    }
    buckets.get(c)!.push(n);
  };
  for (const s of from) push({ x: s.x, y: s.y, z: s.z, cost: 0, prev: null, put: [], dig: [] });
  while (costs.length) {
    const c = costs[costs.length - 1], list = buckets.get(c)!;
    const n = list.pop();
    if (!n) { buckets.delete(c); costs.pop(); continue; }
    const key = `${n.x},${n.y},${n.z}`;
    if (done.has(key)) continue;
    done.add(key);
    if (goal(n.x, n.y, n.z)) return trace(n);
    const visit = (x: number, y: number, z: number) => {
      if (!box.inRoom(x, z) || y < -4 || y > box.height - 2) return;
      const dig: [number, number, number][] = [], put: [number, number, number][] = [];
      const room = y > n.y ? [[n.x, y + 1, n.z], [x, y, z], [x, y + 1, z]] : [[x, y, z], [x, n.y, z], [x, n.y + 1, z], [x, y + 1, z]];
      for (const [a, b, e] of room) {
        if (box.burns(a, b, e)) return;
        if (!box.solid(a, b, e)) continue;
        if (!box.diggable(a, b, e) || box.shell(a, b, e)) return;
        dig.push([a, b, e]);
      }
      const beside = x !== n.x || z !== n.z;
      if (beside && y < n.y) for (let h = y + 1; h < n.y; h++) if (box.solid(x, h, z) || box.burns(x, h, z)) return;
      if (!box.solid(x, y - 1, z) && !box.water(x, y, z)) {
        if (!beside || y === n.y) put.push([x, y - 1, z]);
        else if (y > n.y) {
          put.push([x, y - 1, z]);
          if (!box.solid(x, y - 2, z)) put.push([x, y - 2, z]);
        } else return;
      }
      if (!put.length && !dig.length && !walks(n, x, y, z)) return;
      push({ x, y, z, cost: n.cost + put.length + dig.length * DIG + STEP, prev: n, put, dig });
    };
    for (const [dx, dz] of SIDES) for (let y = n.y + 1; y >= n.y - 6; y--) visit(n.x + dx, y, n.z + dz);
    visit(n.x, n.y + 1, n.z);
  }
  return null;
}

function trace(n: Node): BuildPlan {
  const at = new Map<string, [number, number, number]>(), holes = new Map<string, [number, number, number]>();
  for (let q: Node | null = n; q; q = q.prev) {
    for (const p of q.put) at.set(p.join(), p);
    for (const p of q.dig) holes.set(p.join(), p);
  }
  return { blocks: at.size, dug: holes.size, at: [...at.values()], holes: [...holes.values()] };
}

export function built(box: RoomBox, plan: BuildPlan): RoomBox {
  const next = box.clone();
  for (const [x, y, z] of plan.holes) next.put(x, y, z, AIR);
  for (const [x, y, z] of plan.at) next.put(x, y, z, MAT.stone);
  return next;
}

export function supply(box: RoomBox, reached: Iterable<string>, shell: boolean): number {
  const cells = [...reached].map(k => k.split(',').map(Number)), near = new Set<string>(), R = 3;
  for (const [x, y, z] of cells) for (let dz = -R; dz <= R; dz++) for (let dy = -2; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) near.add(`${x + dx},${y + dy},${z + dz}`);
  const seen = new Set(cells.map(c => c.join())), queue = [...cells];
  let found = 0;
  while (queue.length) {
    const [x, y, z] = queue.pop()!;
    for (const [dx, dy, dz] of FACES) {
      const a = x + dx, b = y + dy, c = z + dz, key = `${a},${b},${c}`;
      if (seen.has(key) || !near.has(key)) continue;
      const full = box.solid(a, b, c);
      if (full && (!box.diggable(a, b, c) || (!shell && box.shell(a, b, c)))) continue;
      seen.add(key);
      if (full && box.get(a, b, c) !== MAT.crate) found++;
      queue.push([a, b, c]);
    }
  }
  return found;
}
