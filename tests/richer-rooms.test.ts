import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { FLOOR_DESIGNS, isCarved } from '../src/content/floors';
import { MAT, MATERIALS } from '../src/content/materials';
import { ATLAS_COLS, ATLAS_ROWS, tileFor } from '../src/content/tiles';
import { frameTile, FRAME_STONE, TILE_FRAME0, VARIANTS, VARIED, variantTile, wornFloor, type Wear } from '../src/content/tile-variants';
import { PROP_SIGHTS } from '../src/render/adornments';
import { AmbienceProps, planProps, PROP_TRIANGLES, planted } from '../src/render/ambience-props';
import { carve, MAX_CARVED_TRIANGLES } from '../src/render/carvings';
import { meshChunk } from '../src/world/mesher';
import { buildRun } from './helpers';

const SEEDS = [7717, 15434];
let runs: ReturnType<typeof buildRun>[];
beforeAll(() => { runs = SEEDS.map(s => buildRun(s)); }, 120000);

const SIZE = 16, P = SIZE + 2;
function slab(material: number) {
  const cells = new Uint8Array(P ** 3);
  for (let z = 0; z < P; z++) for (let y = 0; y < 8; y++) for (let x = 0; x < P; x++) cells[x + P * (y + P * z)] = material;
  return cells;
}
const onFloor = (k: number): readonly [number, number, number] => [0, 8 + (9 - k) * 16, 0];
const tilesOf = (uvs: Float32Array) => {
  const seen = new Set<number>();
  for (let i = 0; i < uvs.length; i += 8) {
    const u = (uvs[i] + uvs[i + 4]) / 2, v = (uvs[i + 1] + uvs[i + 5]) / 2;
    seen.add(Math.floor(u * ATLAS_COLS) + ATLAS_COLS * Math.floor((1 - v) * ATLAS_ROWS));
  }
  return seen;
};

describe('richer rooms (#1433)', () => {
  it('gives every variant and floor frame its own tile inside the atlas', () => {
    const tiles = [...VARIED.flatMap(k => VARIANTS.map(v => variantTile(MAT[k], v))), ...FRAME_STONE.flatMap((k, i) => k ? [TILE_FRAME0 + i] : [])];
    expect(new Set(tiles).size).toBe(tiles.length);
    for (const t of tiles) expect(t).toBeLessThan(ATLAS_COLS * ATLAS_ROWS);
    const plain = new Set(MATERIALS.flatMap((_, m) => [0, 2, 3].map(f => tileFor(m, f))));
    for (const t of tiles) expect(plain.has(t)).toBe(false);
  });

  it('varies the blocks without one more face', () => {
    const cells = slab(MAT.brick), bare = meshChunk(cells, SIZE), wear: Wear = { origin: onFloor(3) }, worn = meshChunk(cells, SIZE, undefined, wear);
    expect(worn.positions).toEqual(bare.positions);
    expect(tilesOf(bare.uvs).size).toBe(1);
    expect(tilesOf(worn.uvs).size).toBeGreaterThan(3);
    expect(meshChunk(cells, SIZE, undefined, wear)).toEqual(worn);
  });

  it('leaves floor 0 and the boxes it is told to keep plain as they were', () => {
    const cells = slab(MAT.brick), bare = meshChunk(cells, SIZE);
    expect(meshChunk(cells, SIZE, undefined, { origin: onFloor(0) })).toEqual(bare);
    const [x, y, z] = onFloor(5), plain = [{ x0: x, y0: y, z0: z, x1: x + SIZE, y1: y + SIZE, z1: z + SIZE }];
    expect(meshChunk(cells, SIZE, undefined, { origin: [x, y, z], plain })).toEqual(bare);
  });

  it('reads the floor from the height of the rooms', () => {
    for (const run of runs) for (const f of run.floors) for (const r of f.rooms) expect(wornFloor(r.y0), `floor ${f.floor}`).toBe(f.floor);
  });

  it('never grows anything on the pale stone that marks a nook', () => {
    const seen = tilesOf(meshChunk(slab(MAT.palestone), SIZE, undefined, { origin: onFloor(5) }).uvs);
    expect(seen.has(variantTile(MAT.palestone, 'growth'))).toBe(false);
  });

  it('colours the plain door frames by floor and leaves the brass and obsidian ones', () => {
    expect(new Set([2, 3, 4, 5, 6, 7, 8, 9].map(k => frameTile(MAT.frame, k))).size).toBe(8);
    expect(frameTile(MAT.frame, 1)).toBe(-1);
    for (const m of [MAT.goldframe, MAT.bossframe]) expect(frameTile(m, 5)).toBe(-1);
  });

  it('keeps leafy growth above floor 6 and every room inside the triangle budget', () => {
    for (const d of FLOOR_DESIGNS) for (const p of d.ambiences.flatMap(a => a.props ?? [])) {
      if (d.floor >= 6) expect(p.kind).not.toBe('vine');
      if (d.floor >= 6 && p.kind === 'grass') expect(p.tones?.some(t => /moss|leaf/.test(t)), `floor ${d.floor}`).toBe(false);
    }
    for (const run of runs) for (const f of run.floors) for (const r of f.rooms) {
      const { geometry } = planted(planProps({ ...r, open: new Uint8Array(r.w * r.d).fill(1) }, run.w));
      expect(geometry.getAttribute('position').count / 3, r.template).toBeLessThanOrEqual(PROP_TRIANGLES);
    }
  });

  it('carves only rooms that exist, on solid blocks and inside the budget', () => {
    for (const d of FLOOR_DESIGNS) for (const id of d.carved ?? []) expect(d.rooms.some(r => r.id === id), id).toBe(true);
    let carved = 0;
    for (const run of runs) for (const f of run.floors) for (const r of f.rooms) {
      if (!isCarved(f.floor, r.template)) continue;
      const c = carve({ ...r, open: new Uint8Array(r.w * r.d).fill(1) }, f.doors, run.w);
      if (c.parts.length) carved++;
      expect(c.pos.length / 9, r.template).toBeLessThanOrEqual(MAX_CARVED_TRIANGLES);
      for (const p of c.parts) for (const s of p.supports) expect(run.w.solid(...s), r.template).toBe(true);
      expect(c.pos.every(Number.isFinite) && c.uv.every(v => v >= 0 && v <= 1)).toBe(true);
      for (let i = 0; i < c.pos.length; i += 9) {
        const [a, b, q] = [0, 3, 6].map(o => new THREE.Vector3(...c.pos.slice(i + o, i + o + 3) as [number, number, number]));
        expect(b.sub(a).cross(q.sub(a)).length()).toBeGreaterThan(0);
      }
    }
    expect(carved).toBeGreaterThan(4);
  });

  it('draws the details of near rooms only, and drops one with the block that holds it', () => {
    let held = true;
    const world = { solid: () => held, elemAt: () => 0 }, room = { x0: 0, y0: 0, z0: 0, w: 10, d: 10, height: 5 };
    const { geometry, parts } = planted([{ kind: 'rubble', x: 5, y: 0, z: 5, drop: 0.2, tones: ['mat.stone.dark', 'mat.stone.base', 'mat.stone.hi'], supports: [[5, -1, 5]] }]);
    const props = new AmbienceProps(room, geometry, parts, world, new THREE.MeshBasicMaterial());
    props.update(1, { x: 10 + PROP_SIGHTS[0] + 1, y: 1, z: 5 });
    expect(props.mesh.visible).toBe(false);
    held = false;
    props.update(1, { x: 20, y: 1, z: 5 });
    expect(props.mesh.visible).toBe(true);
    const pos = [...geometry.getAttribute('position').array as Float32Array];
    expect(new Set(pos.filter((_, i) => i % 3 === 0))).toEqual(new Set([5]));
  });
});
