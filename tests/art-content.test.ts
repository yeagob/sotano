import { createHash } from "node:crypto";
// Art rules on content (docs/art/DECISIONS.md §12.6): materials, item icons and projections.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ENEMIES } from '../src/content/enemies';
import { ITEMS, RETIRED_ITEM_BY_ID } from '../src/content/items';
import { MATERIALS } from '../src/content/materials';
import { PALETTE, PATHS, pal } from '../src/content/palette';
import { TX } from '../src/enemies/types';

const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
/** CIE L* of a colour given as a number. */
function L(n: number) {
  const Y = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y;
}
const tokenOf = new Map<number, string>(Object.entries(PALETTE).map(([t, h]) => [parseInt(h.slice(1), 16), t]));
/** Items whose concept is light itself may use the light ramp in their icon (§10.1). */

/** Items whose concept is repair (the kintsugi seam) may use `light.gold`, and only it: gold's other reserved use (DECISIONS.md §14.4). */


describe('materials', () => {
  it('every ramp goes dark to light: outline < dark < base < hi (L*)', () => {
    for (const m of MATERIALS) {
      if (m.key === 'air') continue;
      const ls = m.ramp.map(t => L(pal(t)));
      for (let i = 1; i < 4; i++) expect(ls[i], `${m.key} ${m.ramp[i - 1]} → ${m.ramp[i]}`).toBeGreaterThan(ls[i - 1]);
    }
  });

  it('every breakable material says what it stands for; bedrock never glows', () => {
    for (const m of MATERIALS) if (m.key !== 'air') expect(m.concept, m.key).toBeTruthy();
    const bedrock = MATERIALS.find(m => m.key === 'bedrock')!;
    expect(bedrock.accent).toBeUndefined();
  });

  it('the zones\' ores are one family told apart by shape and colour (§6.7)', () => {
    const ores = ['ore', 'copperore', 'tinore', 'quicksilverore', 'leadore'].map(k => MATERIALS.find(m => m.key === k)!);
    const iron = ores[0];
    // iron ore stays exactly as it was: copper nuggets, no vein of its own
    expect([iron.vein, iron.veinShape, iron.accent]).toEqual([undefined, undefined, 'copper.base']);
    for (const m of ores) {
      expect([m.pattern, m.ramp.join()], m.key).toEqual(['nuggets', iron.ramp.join()]);
      for (const t of m.vein ?? []) expect(t.startsWith('ore.'), `${m.key}: ${t}`).toBe(true);
    }
    const shapes = ores.map(m => m.veinShape ?? 'nuggets');
    expect(new Set(shapes).size).toBe(ores.length);
    // every vein hue keeps ΔL* ≥ 8 from the stone's base, so the vein reads in greyscale
    const stone = L(pal(iron.ramp[2]));
    for (const m of ores.slice(1)) {
      const [, base, hi] = m.vein!;
      expect(Math.max(Math.abs(L(pal(base)) - stone), Math.abs(L(pal(hi)) - stone)), m.key).toBeGreaterThanOrEqual(8);
    }
  });
});

describe('item icons (§10.1)', () => {
  it('exactly preserves the approved 108 native 48×48 practice sprites', () => {
    const manifest = JSON.parse(readFileSync(join(__dirname, '../docs/art/practice-icons-48.json'), 'utf8'));
    const byId = new Map<string, { rgba_sha256: string }>(manifest.icons.map((m: { id: string; rgba_sha256: string }) => [m.id, m]));
    const practices = [...ITEMS, RETIRED_ITEM_BY_ID.get('kairos')!];
    expect(manifest.grid).toBe(48);
    expect(byId.size).toBe(practices.length);
    for (const d of practices) {
      expect(d.icon.rows, d.id).toHaveLength(48);
      const rgba = Buffer.alloc(48 * 48 * 4);
      for (let y = 0; y < 48; y++) {
        expect(d.icon.rows[y], d.id).toHaveLength(48);
        for (let x = 0; x < 48; x++) {
          const key = d.icon.rows[y][x];
          if (key === '.') continue;
          const c = d.icon.palette[key];
          expect(Number.isInteger(c), d.id).toBe(true);
          rgba.writeUInt32BE((c * 256 + 255) >>> 0, (y * 48 + x) * 4);
        }
      }
      expect(createHash('sha256').update(rgba).digest('hex'), d.id).toBe(byId.get(d.id)?.rgba_sha256);
    }
  });

  it("the item's colour is its primary path's glow", () => {
    for (const d of ITEMS) {
      const path = d.tags?.find(t => (PATHS as readonly string[]).includes(t));
      expect(tokenOf.get(d.color), d.id).toBe(path ? `path.${path}.glow` : 'bone.paper');
    }
  });

  it('has a distinct authored raster for every practice', () => {
    const art = ITEMS.map(d => JSON.stringify(d.icon));
    expect(new Set(art).size).toBe(ITEMS.length);
  });

});

describe('projections (§8.2–8.4)', () => {
  it('are made of whole texels, at most 24 parts, with a cold tell of at least 2 × 2 texels', () => {
    for (const e of ENEMIES) {
      expect(e.model.length, e.id).toBeLessThanOrEqual(24);
      for (const p of e.model) {
        // boxes are whole texels; face decals are half-texel plates resting on a face (quarter-texel centres)
        const decal = Math.min(...p.size) <= TX / 2 + 1e-9;
        for (const v of [...p.size, ...p.pos]) {
          const steps = v / TX * (decal ? 4 : 2);
          expect(Math.abs(steps - Math.round(steps)), `${e.id}: ${v} is off the texel grid`).toBeLessThan(1e-6);
        }
      }
      const tells = e.model.filter(p => p.glow && p.size[0] >= 2 * TX - 1e-9 && p.size[1] >= TX - 1e-9);
      expect(tells.length, `${e.id}: no emissive tell`).toBeGreaterThan(0);
    }
  });

  it('never use warm light, life, skin or the true path hues (warm is the player\'s)', () => {
    const src = readdirSync(join(__dirname, '../src/content/enemies')).map(f => readFileSync(join(__dirname, '../src/content/enemies', f), 'utf8')).join('\n');
    expect(src).not.toMatch(/pal\('(light\.|life\.|skin\.|path\.\w+\.(base|glow))/);
  });

  it('keep their value class against every floor: dark husks below L* 15, pale husks above 55', () => {
    const body = (id: string) => L(ENEMIES.find(e => e.id === id)!.model[0].color);
    expect(body('doubt')).toBeLessThan(15);
    expect(body('panic')).toBeLessThan(15);
    const lectern = ENEMIES.find(e => e.id === 'critic')!.model.filter(p => p.size[1] === 3 * TX);
    for (const p of lectern) expect(L(p.color)).toBeGreaterThan(55);
  });
});
