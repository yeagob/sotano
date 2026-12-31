import { InstancedMesh, Group } from 'three';
import { describe, expect, it } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { RunRandom } from '../src/core/rng';
import { GEN_VERSION, HOMES_GENERATION, usesHomes } from '../src/core/seed';
import { LightCandidates } from '../src/render/dynamic-lights';
import { HomeFittings, homePieces } from '../src/render/home-fittings';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { OUTER_LANDMARK_KEYS, overlapStructures, stationWidth } from '../src/world/outer-landmark';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { homeCell, homeSites, presenceHomes, type HomeSite } from '../src/world/presence-homes';
import { GiantTree, NEW_TREE_LAYOUT } from '../src/world/tree';
import { VoxelWorld } from '../src/world/world';

const cx = WORLD_SIZE.sx >> 1, cz = WORLD_SIZE.sz >> 1;
const SEEDS = [1, 42, 0xbeef, 7919, 123456789, 4000000000];
const TEN = ['boundary', 'cartographer', 'child', 'echo', 'elder', 'gardener', 'listener', 'mender', 'trickster', 'wanderer'];
const terrain = (seed: number, version: number = GEN_VERSION) => {
  const run = new RunRandom(seed, version);
  return new Mountains(run.fork('mountains'), cx, cz, SURFACE_Y, WORLD_SIZE, outerLandmarkFactoryForRun(run));
};
const grownRings = (seed: number, nursery: boolean) => {
  const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz), run = new RunRandom(seed);
  const t = new GiantTree(w, SURFACE_Y, i => run.fork('tree', i), undefined, undefined, { ...NEW_TREE_LAYOUT, nursery });
  for (const i of [0, 1, 2]) t.grow(i);
  return { w, t };
};
type Block = (x: number, y: number, z: number) => number;
const standable = (block: Block, x: number, y: number, z: number) =>
  block(x, y - 1, z) !== AIR && [0, 1, 2].every(k => block(x, y + k, z) === AIR);

function reach(block: Block, from: { x: number; y: number; z: number }, inside: (x: number, y: number, z: number) => boolean, head = 3) {
  const seen = new Set([`${from.x},${from.y},${from.z}`]), queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [0, 1, -1]) {
      const x = c.x + dx, y = c.y + dy, z = c.z + dz, k = `${x},${y},${z}`;
      if (seen.has(k) || !inside(x, y, z) || block(x, y - 1, z) === AIR) continue;
      if (Array.from({ length: head }, (_, h) => block(x, y + h, z)).some(m => m !== AIR)) continue;
      seen.add(k); queue.push({ x, y, z });
    }
  }
  return seen;
}
const within = ({ area: a }: HomeSite) => (x: number, y: number, z: number) => x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1 && z >= a.z0 && z <= a.z1;

describe('the ten homes of the Presences', () => {
  it('begins with generation 66 and gives each Presence exactly one home', () => {
    expect(HOMES_GENERATION).toBe(66);
    expect(usesHomes(GEN_VERSION)).toBe(true);
    expect([usesHomes(65), usesHomes(66)]).toEqual([false, true]);
    expect(homeSites(terrain(42, 65))).toEqual([]);
    expect(homeSites(null)).toEqual([]);
    for (const seed of SEEDS) {
      const sites = homeSites(terrain(seed));
      expect(sites.map(s => s.id).sort()).toEqual(TEN);
      expect(sites.filter(s => s.place === 'tree').map(s => s.id)).toEqual(['gardener']);
      expect(sites.filter(s => s.place === 'road').map(s => s.id)).toEqual(['wanderer']);
      for (const place of OUTER_LANDMARK_KEYS) expect(sites.filter(s => s.place === place)).toHaveLength(2);
    }
  });

  it('stands every point on dry, clear floor and joins it to the arrival on foot', () => {
    for (const seed of SEEDS) {
      const t = terrain(seed), { w } = grownRings(seed, true);
      for (const site of homeSites(t)) {
        const opened = new Set((site.door ?? []).map(c => `${c.x},${c.y},${c.z}`));
        const raw: Block = site.place === 'tree' ? (x, y, z) => w.get(x, y, z) : (x, y, z) => t.block(x, y, z);
        const open: Block = (x, y, z) => opened.has(`${x},${y},${z}`) ? AIR : raw(x, y, z);
        const shut = reach(raw, site.at, within(site)), all = reach(open, site.at, within(site));
        for (const p of [{ ...site.at, name: 'at', behindDoor: undefined }, ...site.points]) {
          const label = `${seed} ${site.id} ${p.name}`;
          expect(standable(raw, p.x, p.y, p.z), label).toBe(true);
          if (site.place !== 'tree') expect(t.elemAt(p.x, p.y, p.z), label).toBe(0);
          expect(all.has(`${p.x},${p.y},${p.z}`), label).toBe(true);
          expect(shut.has(`${p.x},${p.y},${p.z}`), label).toBe(!p.behindDoor);
        }
      }
    }
  });

  it('changes only its own cells, never a chest, a station, an altar or an entrance', () => {
    for (const seed of SEEDS.slice(0, 3)) {
      const before = terrain(seed, 65), after = terrain(seed);
      for (const key of OUTER_LANDMARK_KEYS) {
        const a = before.biomes.outerLandmarks![key]!, b = after.biomes.outerLandmarks![key]!, s = a.structure;
        expect({ ...b, structure: null }).toEqual({ ...a, structure: null });
        const own = new Map(presenceHomes(after).filter(h => h.place === key).flatMap(h => [...h.cells]));
        for (let x = s.x0; x <= s.x1; x++) for (let z = s.z0; z <= s.z1; z++) {
          const g = before.height(x, z);
          for (let d = Math.max(s.d0, -10); d <= s.d1; d++) {
            const now = b.structure.at(x, d, z, g);
            const meant = own.get(homeCell(x, d, z)) ?? s.at(x, d, z, g);
            if (now !== meant) throw new Error(`${key} ${x},${d},${z}: ${now} is not ${meant}`);
          }
        }
        const kept = [...a.chests, a.entrance, ...(a.reward ? [a.reward] : []), ...(a.stations ?? []).flatMap(q =>
          Array.from({ length: stationWidth(q.kind) }, (_, k) => ({ x: q.x + k, z: q.z, d: q.d })))];
        for (const p of kept) for (let k = -1; k <= 2; k++) expect(own.has(homeCell(p.x, p.d + k, p.z))).toBe(false);
      }
    }
  });

  it('keeps every route of the four castles', () => {
    for (const seed of SEEDS.slice(0, 4)) {
      const before = terrain(seed, 65), after = terrain(seed);
      for (const key of OUTER_LANDMARK_KEYS) {
        const plan = after.biomes.outerLandmarks![key]!, s = plan.structure;
        const start = 'landing' in plan ? plan.landing as typeof plan.entrance : plan.entrance;
        const from = { x: start.x, y: SURFACE_Y + start.d, z: start.z };
        const inside = (x: number, y: number, z: number) => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && y >= SURFACE_Y + s.d0 && y <= SURFACE_Y + s.d1;
        const old = reach((x, y, z) => before.block(x, y, z), from, inside, 2);
        const now = reach((x, y, z) => after.block(x, y, z), from, inside, 2);
        const lost = [...old].filter(k => !now.has(k)), own = presenceHomes(after).filter(h => h.place === key);
        for (const k of lost) {
          const [x, y, z] = k.split(',').map(Number);
          const covered = own.some(h => [0, 1].some(up => (h.cells.get(homeCell(x, y - SURFACE_Y + up, z)) ?? AIR) !== AIR));
          expect(covered, `${seed} ${key} ${k}`).toBe(true);
        }
        for (const c of plan.chests) {
          const beside = (set: Set<string>) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => [0, 1, -1].some(dy => set.has(`${c.x + dx},${SURFACE_Y + c.d + dy},${c.z + dz}`)));
          if (beside(old)) expect(beside(now), `${seed} ${c.id}`).toBe(true);
        }
      }
    }
  });

  it('leaves the older tree and its later storeys alone, and keeps the stairs clear', () => {
    for (const seed of [1, 42]) {
      const old = grownRings(seed, false), now = grownRings(seed, true);
      const home = presenceHomes(terrain(seed)).find(h => h.id === 'gardener')!;
      const treads = new Set([0, 1].flatMap(i => now.t.stairCells(i).map(([x, y, z]) => `${x},${y - SURFACE_Y},${z}`)));
      for (const k of home.cells.keys()) expect(treads.has(k)).toBe(false);
      const [y0] = now.t.range(0), [, y1] = now.t.range(2);
      let changed = 0;
      for (let y = y0; y <= y1; y++) for (let z = cz - 40; z <= cz + 40; z++) for (let x = cx - 40; x <= cx + 40; x++) {
        if (old.w.get(x, y, z) === now.w.get(x, y, z)) continue;
        changed++;
        const k = homeCell(x, y - SURFACE_Y, z);
        if (home.cells.get(k) !== now.w.get(x, y, z)) throw new Error(`Unexpected change at ${k}`);
      }
      expect(changed).toBeGreaterThan(80);
      expect(now.w.get(home.plant!.x, SURFACE_Y + home.plant!.d, home.plant!.z)).toBe(AIR);
    }
  });

  it('gives the Trickster three false doors on solid walls and one real way, away from the chest', () => {
    for (const seed of SEEDS) {
      const t = terrain(seed), home = presenceHomes(t).find(h => h.id === 'trickster')!;
      const chest = t.biomes.outerLandmarks!.desert!.chests.find(c => c.id === 'desert:gallery-1')!;
      const wide = (p: typeof home.props[number], out: number) => [0, 1, 2].map(k => t.block(p.x + (p.fx ? out * p.fx : k), SURFACE_Y + p.d, p.z + (p.fz ? out * p.fz : k)));
      const real = home.props.filter(p => p.kind === 'real-door'), painted = home.props.filter(p => p.kind.startsWith('false-door'));
      expect([real.length, painted.length]).toEqual([1, 3]);
      for (const p of painted) expect(wide(p, 0).every(m => m !== AIR)).toBe(true);
      for (const out of [-2, -1, 0, 1, 2]) expect(wide(real[0], out).every(m => m === AIR), `${seed} ${out}`).toBe(true);
      expect(Math.hypot(real[0].x - chest.x, real[0].z - chest.z)).toBeGreaterThan(5);
    }
  });

  it('is built of cheap, breakable things only', () => {
    const cheap = new Set([AIR, ...['dirt', 'grass', 'loam', 'moss', 'leaves', 'youngleaf', 'log', 'skywood', 'crate', 'fencewood', 'palestone', 'wetbrick', 'stone', 'ice', 'flagstone', 'rubble'].map(k => MAT[k])]);
    for (const h of presenceHomes(terrain(7919))) for (const [k, m] of h.cells) if (!h.station || k !== homeCell(h.station.x, h.station.d, h.station.z)) expect(cheap.has(m), `${h.id} ${m}`).toBe(true);
  });

  it('puts the camp beside the way the run has drawn, on level ground a walk from everything', () => {
    const ways = new Set<string>();
    for (const seed of [...SEEDS, 5, 6, 7, 8, 9, 10]) {
      const t = terrain(seed), way = new RunRandom(seed).fork('presence', 'home', 'way').pick(OUTER_LANDMARK_KEYS);
      ways.add(way);
      const camp = homeSites(t).find(s => s.id === 'wanderer')!, e = t.biomes.outerLandmarks![way]!.entrance;
      const a = Math.atan2(camp.at.z - cz, camp.at.x - cx) - Math.atan2(e.z - cz, e.x - cx);
      expect(Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))).toBeLessThan(0.03);
      const r = Math.hypot(camp.at.x - cx, camp.at.z - cz);
      expect(r).toBeGreaterThan(690); expect(r).toBeLessThan(1070);
      const road = camp.points.filter(p => p.name.startsWith('road'));
      for (let i = 1; i < road.length; i++) expect(Math.hypot(road[i].x - road[i - 1].x, road[i].z - road[i - 1].z)).toBe(8);
      for (const dx of [-14, 14]) for (const dz of [-14, 14]) expect(Math.abs(t.height(camp.at.x + dx, camp.at.z + dz) - (camp.at.y - 1 - SURFACE_Y))).toBeLessThanOrEqual(6);
    }
    expect(ways.size).toBe(4);
  });

  it('moves the camp to the next level spot when the best one touches the port village (#1415)', () => {
    for (const seed of [760969950, 970144246]) {
      const t = terrain(seed), camp = t.biomes.structures.find(s => s.key === 'wanderer-camp')!;
      expect(homeSites(t).map(s => s.id).sort()).toEqual(TEN);
      for (const other of t.biomes.structures) if (other !== camp) expect(overlapStructures(camp, other), `${seed} ${other.key}`).toBe(false);
    }
  });

  it('sets one kitchen in the fire of the camp, on solid ground with air above, where nobody stands', () => {
    for (const seed of [...SEEDS, 5, 6, 7, 8, 9, 10]) {
      const t = terrain(seed), homes = presenceHomes(t), stations = homes.flatMap(h => h.station ?? []);
      expect(stations.map(s => [s.id, s.kind])).toEqual([['wanderer:kitchen', 'kitchen']]);
      const [s] = stations, y = SURFACE_Y + s.d, camp = homeSites(t).find(h => h.id === 'wanderer')!;
      expect([t.block(s.x, y, s.z), t.block(s.x, y + 1, s.z)]).toEqual([MAT.kitchen, AIR]);
      expect(t.block(s.x, y - 1, s.z)).not.toBe(AIR);
      expect([...homes.flatMap(h => [...h.cells.values()])].filter(m => m === MAT.kitchen)).toHaveLength(1);
      const fire = homes.find(h => h.id === 'wanderer')!.props.find(p => p.kind === 'fire')!;
      expect([fire.x, fire.d, fire.z]).toEqual([s.x, s.d, s.z]);
      for (const p of [camp.at, ...camp.points]) expect(p.x === s.x && p.z === s.z).toBe(false);
    }
    expect(presenceHomes(terrain(42, 65)).flatMap(h => h.station ?? [])).toEqual([]);
  });

  it('keeps an opened door and a dug bed after the edits are written to a fresh world', () => {
    const first = terrain(42), site = homeSites(first).find(s => s.id === 'boundary')!, shelf = presenceHomes(first).find(h => h.id === 'mender')!.props[0];
    for (const c of site.door!) { expect(first.block(c.x, c.y, c.z)).toBe(MAT.fencewood); first.except(c.x, c.y, c.z, AIR); }
    first.except(shelf.x, SURFACE_Y + shelf.d, shelf.z, AIR);
    const second = terrain(42);
    second.importEdits(first.exportEdits());
    for (const c of site.door!) expect(second.block(c.x, c.y, c.z)).toBe(AIR);
    expect(second.block(shelf.x, SURFACE_Y + shelf.d, shelf.z)).toBe(AIR);
  });
});

describe('the decoration of the homes', () => {
  it('stays one small batch per home, plus the flames of the camp and the door', () => {
    for (const h of presenceHomes(terrain(42))) {
      const pieces = h.props.flatMap(homePieces);
      expect(pieces.length * 12, h.id).toBeLessThanOrEqual(900);
      expect(pieces.some(p => p.flame), h.id).toBe(h.id === 'wanderer' || h.id === 'boundary');
      expect(pieces.every(p => p.size.every(n => n > 0) && p.pos.every(Number.isFinite))).toBe(true);
    }
  });

  it('streams by distance, follows the door and drops what loses its support', () => {
    const t = terrain(42), root = new Group(), homes = presenceHomes(t);
    const view = new HomeFittings(root, homes, SURFACE_Y, (x, y, z) => t.block(x, y, z));
    const go = (id: string) => { const s = homeSites(t).find(q => q.id === id)!; view.update(1, s.at.x, s.at.y, s.at.z); };
    const count = (id: string) => root.children.filter(c => c.name === `home-${id}`).reduce((n, c) => n + (c as InstancedMesh).count, 0);
    view.update(1, cx, SURFACE_Y, cz + 300);
    expect(root.children).toHaveLength(0);
    go('mender');
    expect(root.children.map(c => c.name).sort()).toEqual(['home-child', 'home-mender']);
    const full = count('mender'), wheel = homes.find(h => h.id === 'mender')!.props.find(p => p.kind === 'wheel')!;
    t.except(wheel.x, SURFACE_Y + wheel.d, wheel.z, AIR);
    go('mender');
    expect(count('mender')).toBe(full - homePieces(wheel).length);
    go('boundary');
    expect(count('mender')).toBe(0);
    const closed = count('boundary'), kinds = homes.find(h => h.id === 'boundary')!.props;
    for (const c of homeSites(t).find(s => s.id === 'boundary')!.door!) t.except(c.x, c.y, c.z, AIR);
    go('boundary');
    const size = (k: string) => homePieces(kinds.find(p => p.kind === k)!).length;
    expect(closed).toBe(size('closed-door') + size('no-door'));
    expect(count('boundary')).toBe(size('open-door') + size('no-door'));
    const lit = () => { const c = new LightCandidates(); view.lightsInto(c, true); return c; };
    expect(lit().count).toBe(4);
    go('wanderer');
    const fire = lit(), at = homes.find(h => h.id === 'wanderer')!.props.find(p => p.kind === 'fire')!;
    expect(fire.count).toBe(1);
    expect(Math.hypot(fire.x[0] - at.x - 0.5, fire.z[0] - at.z - 0.5)).toBeLessThan(0.1);
    view.dispose();
    expect(root.children).toHaveLength(0);
    expect(lit().count).toBe(0);
  });
});
