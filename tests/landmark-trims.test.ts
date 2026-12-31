import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { SWATCHES, THEME_KEYS, THEMES } from '../src/content/landmark-trims';
import { MAT, MATERIALS } from '../src/content/materials';
import { ATLAS_COLS, ATLAS_ROWS } from '../src/content/tiles';
import { FRAME_STONE, OUTER, outerTile, SWATCH_TILES, TILE_FRAME0, TILE_SWATCH0, twined, VARIANTS, VARIED, variantTile, type TrimZone, type Wear } from '../src/content/tile-variants';
import { ChunkRenderer, TRIM_SIGHT } from '../src/render/chunks';
import { SURFACE_Y } from '../src/world/floor';
import { meshChunk } from '../src/world/mesher';
import type { VoxelSpace } from '../src/world/space';
import { trimZones } from '../src/world/trim-zones';
import { buildRun } from './helpers';

const SIZE = 16, P = SIZE + 2;
const box = { x0: 0, y0: 200, z0: 0, x1: 64, y1: 264, z1: 64 };
const wearOf = (theme: TrimZone['theme'], more: Partial<Wear> = {}): Wear => ({ origin: [16, 216, 16], zones: [{ theme, ...box }], ...more });
const cellsOf = (solid: (x: number, y: number, z: number) => number) => {
  const cells = new Uint8Array(P ** 3);
  for (let z = 0; z < P; z++) for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) cells[x + P * (y + P * z)] = solid(x, y, z);
  return cells;
};
const tower = (m: number) => cellsOf((x, y, z) => y < 3 || (y > 13 && x > 4) || (x > 5 && x < 13 && z > 5 && z < 13 && y < 12) ? m : 0);
const materialsOf = (theme: TrimZone['theme']) => [...new Set(Object.values(THEMES[theme]).flatMap(v => typeof v === 'object' && 'on' in v ? [...v.on] : []))];

describe('decorated tree and castles (#1439)', () => {
  it('gives every outer variant and swatch its own tile inside the atlas', () => {
    const tiles = [
      ...VARIED.flatMap(k => VARIANTS.map(v => variantTile(MAT[k], v))), ...FRAME_STONE.map((_, i) => TILE_FRAME0 + i),
      ...OUTER.flatMap(k => VARIANTS.map(v => outerTile(k, v))), ...Array.from({ length: SWATCH_TILES }, (_, i) => TILE_SWATCH0 + i),
    ];
    expect(new Set(tiles).size).toBe(tiles.length);
    for (const t of tiles) expect(t).toBeLessThan(ATLAS_COLS * ATLAS_ROWS);
    expect(SWATCHES.some(t => /light|gold|red|blood/.test(t))).toBe(false);
  });

  it('names only materials that exist', () => {
    const known = new Set<string | undefined>([...MATERIALS.map(m => m?.key), ...OUTER]);
    for (const key of THEME_KEYS) for (const m of [...materialsOf(key), ...THEMES[key].grows]) expect(known.has(m), `${key} ${m}`).toBe(true);
  });

  it('adds details after the blocks, whole, near them and the same each time', () => {
    for (const key of THEME_KEYS) for (const name of materialsOf(key)) {
      const cells = tower(MAT[name as keyof typeof MAT]), plain = meshChunk(cells, SIZE), dressed = meshChunk(cells, SIZE, undefined, wearOf(key));
      const bare = dressed.bare ?? dressed.indices.length, corners = plain.positions.length;
      expect(bare).toBe(plain.indices.length);
      expect(dressed.positions.slice(0, corners)).toEqual(plain.positions);
      expect(dressed.positions.every(v => v > -2.5 && v < SIZE + 2.5), `${key} ${name}`).toBe(true);
      expect(dressed.uvs.every(v => v >= 0 && v <= 1)).toBe(true);
      expect(dressed.colors.every(v => v >= 0 && v <= 1.2)).toBe(true);
      expect(dressed.indices.every(i => i < dressed.positions.length / 3)).toBe(true);
      expect(meshChunk(cells, SIZE, undefined, wearOf(key))).toEqual(dressed);
      expect(dressed.indices.length / 3, `${key} ${name}`).toBeLessThan(plain.indices.length / 3 * 9);
    }
  });

  it('draws no detail outside its zone or in the homes of the Presences', () => {
    for (const key of THEME_KEYS) {
      const cells = tower(MAT[materialsOf(key)[0] as keyof typeof MAT]);
      expect(meshChunk(cells, SIZE, undefined, wearOf(key, { origin: [16, 400, 16] })).bare).toBeUndefined();
      expect(meshChunk(cells, SIZE, undefined, wearOf(key, { bare: [box] })).bare).toBeUndefined();
    }
  });

  it('keeps the dungeon rooms and the house below every zone', () => {
    const run = buildRun(7717), { zones } = trimZones({ tree: { cx: 97, cz: 97, base: SURFACE_Y }, size: { sx: 194, sz: 194 }, surfaceY: SURFACE_Y });
    const roof = Math.max(...run.floors.flatMap(f => f.rooms.map(r => r.y0 + r.height)));
    for (const z of zones) expect(z.y0).toBeGreaterThan(roof);
  });

  it('winds the ivy round the trunk without covering it', () => {
    const zone: TrimZone = { theme: 'trunk', ...box };
    let on = 0, all = 0;
    for (let y = 200; y < 264; y++) for (let i = 0; i < 120; i++) {
      const a = i / 120 * Math.PI * 2;
      all++;
      if (twined(zone, 32 + Math.cos(a) * 20, y, 32 + Math.sin(a) * 20)) on++;
    }
    expect(on / all).toBeGreaterThan(0.08);
    expect(on / all).toBeLessThan(0.45);
    expect(twined({ ...zone, theme: 'desert' }, 40, 220, 40)).toBe(0);
  });

  it('shows the details within sight only', () => {
    vi.stubGlobal('Worker', class { postMessage() {} terminate() {} });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {} }) }) });
    const cells = tower(MAT.log), scene = new THREE.Group(), texture = new THREE.Texture(), dirty = new Set(['0,13,0']);
    const world = { dirty, elemDirty: new Set<string>(), ncx: 4, ncy: 20, ncz: 4, paddedChunk: (_x: number, _y: number, _z: number, elem = false) => elem ? new Uint8Array(P ** 3) : cells } as unknown as VoxelSpace;
    const chunks = new ChunkRenderer(world, scene, texture);
    chunks.weather();
    chunks.adorn([{ theme: 'trunk', ...box }], []);
    chunks.trimAround({ x: 8, y: 210, z: 8 });
    chunks.remeshNow(['0,13,0']);
    const { geometry } = scene.children.find(o => o instanceof THREE.Mesh) as THREE.Mesh, blocks = meshChunk(cells, SIZE).indices.length;
    expect(geometry.index!.count).toBeGreaterThan(blocks);
    expect(geometry.drawRange.count).toBe(Infinity);
    chunks.trimAround({ x: SIZE + TRIM_SIGHT + 1, y: 210, z: 8 });
    expect(geometry.drawRange.count).toBe(blocks);
    chunks.trimAround({ x: 8, y: 210, z: 8 });
    expect(geometry.drawRange.count).toBe(Infinity);
    chunks.dispose(); texture.dispose();
    vi.unstubAllGlobals();
  });
});
