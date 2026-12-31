import { beforeAll, describe, expect, it } from 'vitest';
import { FLOOR_DESIGNS, ambienceOf, ambiencesOf, onFloor, versionsOf } from '../src/content/floors';
import { AIR, MAT, MATERIALS } from '../src/content/materials';
import { ROOM_TEMPLATES, familyOf, spawnPockets, validateTemplate, walkReach, type RoomTemplate } from '../src/content/rooms';
import { elemKind, EL_LAVA, EL_WATER } from '../src/content/elements';
import { ENEMY_BUDGET } from '../src/content/enemies';
import { RunRandom } from '../src/core/rng';
import { MAX_PROPS, planProps } from '../src/render/ambience-props';
import { ElementSim } from '../src/world/elements';
import { carveFloor, createDungeonWorld, planDungeon } from '../src/world/floor';
import { buildRun } from './helpers';

const FACE_BUDGET: Record<number, number> = { 1: 20200, 2: 20800, 3: 21200, 4: 21400, 5: 21900, 6: 16600, 7: 23200, 8: 28000, 9: 44200 };
const ROOM_FACES = 1800;
const LARGE_ROOM_FACES = 2700;
const SEEDS = [7717, 15434, 23151, 30868];

type Run = ReturnType<typeof buildRun>;
let runs: Run[];
beforeAll(() => { runs = SEEDS.map(s => buildRun(s)); }, 120000);

function facesOf(run: Run, r: Run['floors'][number]['rooms'][number]) {
  let faces = 0;
  for (let z = r.z0 - 1; z <= r.z0 + r.d; z++) for (let y = r.y0 - 4; y <= r.y0 + r.height + 1; y++) for (let x = r.x0 - 1; x <= r.x0 + r.w; x++) {
    if (run.w.genGet(x, y, z) !== AIR) continue;
    for (const [i, j, k] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (run.w.genGet(x + i, y + j, z + k) !== AIR) faces++;
  }
  return faces;
}

describe('the character of each floor (#1383)', () => {
  it('names real, non-flammable materials in every ambience', () => {
    for (const d of FLOOR_DESIGNS) {
      expect(d.ambiences.length).toBeGreaterThanOrEqual(3);
      for (const a of d.ambiences) for (const m of [a.wall, a.floor, a.trim, a.base, a.ceiling, a.pillar, a.post?.material, a.patch?.material]) if (m) {
        expect(MAT[m], `${d.floor} ${a.key} ${m}`).toBeDefined();
        expect(MATERIALS[MAT[m]].flammable ?? 0, `${d.floor} ${a.key} ${m}`).toBeFalsy();
      }
    }
  });

  it('gives each floor its own set of wall materials', () => {
    const walls = FLOOR_DESIGNS.map(d => d.ambiences.map(a => a.wall).join());
    for (let i = 1; i < walls.length; i++) expect(walls[i]).not.toBe(walls[i - 1]);
  });

  it('keeps every room of a floor valid, on that floor and in ambiences that exist', () => {
    for (const d of FLOOR_DESIGNS) for (const t of d.rooms.flatMap(versionsOf)) {
      expect(validateTemplate(t), t.id).toEqual([]);
      expect(spawnPockets(t), t.id).toEqual([]);
      expect(t.floors, t.id).toEqual([d.floor, d.floor]);
      for (const key of t.ambiences ?? []) expect(ambienceOf(d.floor, key), `${t.id} ${key}`).toBeDefined();
      expect(onFloor(t, d.floor)).toBe(true);
    }
  });

  it('leaves floor 0 without ambiences and shows every ambience on the others', () => {
    expect(ambiencesOf(0)).toEqual([]);
    for (const run of runs) for (const f of run.floors) {
      const seen = new Set(f.rooms.map(r => r.ambience));
      if (f.floor === 0) expect([...seen]).toEqual([undefined]);
      else for (const a of ambiencesOf(f.floor)) expect(seen, `floor ${f.floor}`).toContain(a.key);
    }
  });

  it('shares each floor evenly between its ambiences', () => {
    for (let k = 1; k <= 9; k++) {
      const seen = new Map<string, number>();
      for (const run of runs) for (const r of run.floors[k].rooms) if (r.ambience) seen.set(r.ambience, (seen.get(r.ambience) ?? 0) + 1);
      const total = [...seen.values()].reduce((a, b) => a + b, 0);
      for (const [key, n] of seen) expect(n / total, `floor ${k} ${key}`).toBeLessThanOrEqual(0.55);
    }
  });

  it('brings out nearly every room before one comes back, and none a fourth time', () => {
    for (let k = 1; k <= 9; k++) {
      let rooms = 0, layouts = 0;
      for (const run of runs) {
        const times = new Map<string, number>();
        for (const r of run.floors[k].rooms) if (r.type === 'normal' || r.type === 'path') {
          const family = familyOf(ROOM_TEMPLATES.find(t => t.id === r.template)!);
          times.set(family, (times.get(family) ?? 0) + 1);
          rooms++;
        }
        layouts += times.size;
        expect(Math.max(...times.values()), `floor ${k}`).toBeLessThanOrEqual(3);
      }
      expect(layouts / rooms, `floor ${k}`).toBeGreaterThanOrEqual(0.78);
    }
  });

  it('offers each version of a room as one family with the room\'s own chance', () => {
    const room = FLOOR_DESIGNS[0].rooms[0], versions = versionsOf({ ...room, variants: [{ height: 7 }, { height: 8 }] });
    expect(versions.map(t => t.id)).toEqual([room.id, `${room.id}~2`, `${room.id}~3`]);
    expect(new Set(versions.map(familyOf))).toEqual(new Set([room.id]));
    expect(versions.reduce((sum, t) => sum + t.weight!, 0)).toBeCloseTo(room.weight ?? 1);
  });

  it('marks every nook with a pale stone and leaves room to stand', () => {
    let nooks = 0;
    for (const run of runs) for (const f of run.floors) for (const r of f.rooms) {
      const t = ROOM_TEMPLATES.find(q => q.id === r.template)!;
      for (const [c, row, h] of t.nooks ?? []) {
        nooks++;
        const x = r.x0 + (r.flipX ? r.w - 1 - c : c), z = r.z0 + (r.flipZ ? r.d - 1 - row : row), y = r.y0 + h;
        expect(run.w.genGet(x, y - 1, z), t.id).toBe(MAT.palestone);
        expect(run.w.genGet(x, y + 1, z), t.id).toBe(AIR);
      }
    }
    expect(nooks).toBeGreaterThan(0);
  });

  it('lets the roots reach deeper and show less on each floor, and none from floor 6 (owner, 2026-12-31)', () => {
    const bark: number[] = [], hanging: number[] = [];
    for (let k = 1; k <= 9; k++) {
      let rooms = 0, blocks = 0, props = 0;
      for (const run of runs) for (const r of run.floors[k].rooms) {
        rooms++;
        for (let z = r.z0; z < r.z0 + r.d; z++) for (let y = r.y0 - 1; y <= r.y0 + r.height; y++) for (let x = r.x0; x < r.x0 + r.w; x++) if (run.w.genGet(x, y, z) === MAT.rootbark) blocks++;
        props += planProps({ ...r, open: new Uint8Array(r.w * r.d).fill(1) }, run.w).filter(p => p.kind === 'root').length;
      }
      bark.push(blocks / rooms);
      hanging.push(props / rooms);
    }
    for (const seen of [bark, hanging]) for (let i = 1; i < seen.length; i++) {
      if (i < 5) expect(seen[i], `floor ${i + 1}`).toBeLessThan(seen[i - 1]);
      else expect(seen[i], `floor ${i + 1}`).toBe(0);
    }
    expect(bark[4]).toBeGreaterThan(0);
  });

  it('stays inside the face and prop budget', () => {
    const faces = new Map<number, number>();
    for (const run of runs) for (const f of run.floors) for (const r of f.rooms) {
      if (f.floor === 0) continue;
      const n = facesOf(run, r);
      faces.set(f.floor, (faces.get(f.floor) ?? 0) + n / runs.length);
      if (r.template !== 'central-temple') expect(n, r.template).toBeLessThanOrEqual(r.w * r.d > 208 ? LARGE_ROOM_FACES : ROOM_FACES);
      const open = new Uint8Array(r.w * r.d).fill(1);
      expect(planProps({ ...r, open }, run.w).length).toBeLessThanOrEqual(MAX_PROPS);
    }
    for (const [k, n] of faces) expect(n, `floor ${k}`).toBeLessThanOrEqual(FACE_BUDGET[k]);
  });
});

describe('the root character (#1383)', () => {
  const rows = ['.............', '.............', '..t.......t..', '.............', '..t.......t..', '.............', '.............'];
  const room = (over: object) => validateTemplate({ id: 'roots', types: ['normal'], rows, ...over } as never).join();

  it('stands on the floor and spans a layer', () => {
    const layer = Array(7).fill('.............');
    layer[2] = '..ttttttttt..';
    expect(room({})).toBe('');
    expect(room({ height: 6, layers: [{ y: 3, rows: layer }] })).toBe('');
  });

  it('never touches a flame', () => {
    const burnt = [...rows];
    burnt[2] = '..tf......t..';
    expect(room({ rows: burnt })).toMatch(/flame next to something that burns/);
  });
});

describe('water above the floor (#1383)', () => {
  const EMPTY = '.............';
  const baths: RoomTemplate = {
    id: 'baths', types: ['normal', 'path'], height: 7, mirror: false,
    rows: ['4224.....2112', '4444.....2222', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY],
    layers: [
      { y: 1, rows: ['..........ww.', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY] },
      { y: 2, rows: ['.ww..........', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY] },
      { y: 3, rows: ['.ww..........', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY] },
    ],
  };
  const errors = (t: RoomTemplate) => validateTemplate(t).join();

  it('is accepted when blocks hold it and refused when it would spill or float', () => {
    expect(errors(baths)).toBe('');
    expect(errors({ ...baths, rows: ['4224.....2112', '4444.....2122', ...baths.rows.slice(2)] })).toMatch(/would spill/);
    expect(errors({ ...baths, layers: baths.layers!.slice(1).concat({ y: 4, rows: ['.....w.......', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY] }) })).toMatch(/would spill/);
  });

  it('can be waded and climbed out of', () => {
    expect(walkReach(baths, false, false, [10, 0]).has('6,3')).toBe(true);
    expect(walkReach(baths, false, false, [1, 0]).has('6,3')).toBe(true);
  });

  it('stays still once carved, and is ice on the frozen floor', () => {
    for (const k of [3, 9]) {
      const rr = new RunRandom(7), dungeon = planDungeon(rr), w = createDungeonWorld(rr, dungeon);
      const templates = [baths, ...ROOM_TEMPLATES.filter(t => !t.types.includes('normal') && !t.types.includes('path'))];
      const f = carveFloor(w, rr, k, dungeon.plans[k], { templates, pedestalItem: () => null, enemies: ENEMY_BUDGET });
      const pools = f.rooms.filter(r => r.template === 'baths' && !r.presence);
      expect(pools.length).toBeGreaterThan(0);
      const count = () => pools.reduce((n, r) => {
        for (let z = r.z0; z < r.z0 + r.d; z++) for (let y = r.y0; y < r.y0 + r.height; y++) for (let x = r.x0; x < r.x0 + r.w; x++) if (elemKind(w.elemAt(x, y, z)) === EL_WATER) n++;
        return n;
      }, 0);
      const carved = count();
      expect(carved).toBe(k === 9 ? 0 : pools.length * 6);
      for (const r of pools) expect(w.get(r.x0 + 1, r.y0 + 3, r.z0)).toBe(k === 9 ? MAT.ice : AIR);
      const sim = new ElementSim(w, { seed: 1, blocked: (x, y, z) => w.solid(x, y, z), ignite: () => false, burnOut: () => true, react: (_a, _b, _c, _r, m) => m, fx: () => {} });
      for (const r of pools) sim.wakeBox(r.x0 - 1, r.y0 - 3, r.z0 - 1, r.x0 + r.w, r.y0 + r.height, r.z0 + r.d);
      for (let i = 0; i < 80; i++) sim.step();
      expect(count()).toBe(carved);
    }
  });
});

it('walls a three-deep pit off from the lava sea under floor 9 (#1383)', () => {
  const EMPTY = '.............';
  const pit: RoomTemplate = { id: 'deep', types: ['normal', 'path'], rows: ['vvvv.....VVVV', 'vvvv.....VVVV', EMPTY, EMPTY, EMPTY, EMPTY, EMPTY] };
  const rr = new RunRandom(7), dungeon = planDungeon(rr), w = createDungeonWorld(rr, dungeon);
  const templates = [pit, ...ROOM_TEMPLATES.filter(t => !t.types.includes('normal') && !t.types.includes('path'))];
  const f = carveFloor(w, rr, 9, dungeon.plans[9], { templates, pedestalItem: () => null, enemies: ENEMY_BUDGET });
  let open = 0;
  for (const r of f.rooms) if (r.template === 'deep') for (let z = r.z0; z < r.z0 + r.d; z++) for (let x = r.x0; x < r.x0 + r.w; x++) {
    const y = r.y0 - 3;
    if (w.get(x, y, z) !== AIR || elemKind(w.elemAt(x, y, z)) === EL_LAVA) continue;
    open++;
    for (const [i, j, k] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]) expect(elemKind(w.elemAt(x + i, y + j, z + k))).not.toBe(EL_LAVA);
  }
  expect(open).toBeGreaterThan(0);
});
