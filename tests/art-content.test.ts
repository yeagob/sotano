import { DETAILED_ITEM_ICON_SIZE } from "../src/items/types";
// Art rules on content (docs/art/DECISIONS.md §12.6): materials, item icons and projections.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ENEMIES } from '../src/content/enemies';
import { ITEMS } from '../src/content/items';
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
const LIGHT_CONCEPT = new Set(['satori', 'occamsrazor', 'kiai']);
/** Items whose concept is repair (the kintsugi seam) may use `light.gold`, and only it: gold's other reserved use (DECISIONS.md §14.4). */
const REPAIR_CONCEPT = new Set(['menders-thread']);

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
  it('uses palette tokens and the approved colour budgets, never life/cold (light only for light itself)', () => {
    for (const d of ITEMS) {
      const cols = new Set(Object.values(d.icon.palette));
      // Exact author-approved multi-ramp sprites only (§10.1); the normal cap remains four.
      const cap = d.id === 'kindling' || d.id === 'lionsmane' ? 7 : d.id === 'like-water' ? 6 : 4;
      expect(cols.size, `${d.id}: colours`).toBeLessThanOrEqual(d.id === 'luciddream' ? 5 : cap);
      for (const c of cols) {
        const t = tokenOf.get(c);
        expect(t, `${d.id}: colour ${c.toString(16)} is not a palette token`).toBeDefined();
        expect(t!.startsWith('life.') || t!.startsWith('cold.'), `${d.id}: ${t}`).toBe(false);
        if (REPAIR_CONCEPT.has(d.id) && t!.startsWith('light.')) expect(t, `${d.id}: repair is gold only`).toBe('light.gold');
        else if (!LIGHT_CONCEPT.has(d.id)) expect(t!.startsWith('light.'), `${d.id}: ${t}`).toBe(false);
      }
    }
  });

  it('keeps the approved Controlled Fury heart and zigzag ray sprite exact', () => {
    const { rows, palette } = ITEMS.find(d => d.id === 'kindling')!.icon;
    expect(rows).toEqual([
      '.....a......', '....g.......', '.....r......', '...oo.oo....',
      '..ohhofho.g.', '..ohffffor.a', 'a.rfffddo...', '.g.offdo....',
      '....odo.....', '.....r......', '......g.....', '.....a......',
    ]);
    expect(palette).toEqual({
      a: 0xffe19a, d: 0xb73546, h: 0xff9b80, o: 0x582730,
      r: 0xf29a50, f: 0xe85255, g: 0xffc571,
    });
  });

  it("the item's colour is its primary path's glow", () => {
    for (const d of ITEMS) {
      const path = d.tags?.find(t => (PATHS as readonly string[]).includes(t));
      expect(tokenOf.get(d.color), d.id).toBe(path ? `path.${path}.glow` : 'bone.paper');
    }
  });

  it('no two icons share a silhouette (alpha-mask IoU < 0.8)', () => {
    // Compare on one common grid, nearest-neighbour, so we never compare 12² pixels
    // against only a corner of a 48² icon. Legacy-vs-legacy IoU is unchanged.
    const side = DETAILED_ITEM_ICON_SIZE;
    const mask = (rows: string[]) => Array.from({ length: side * side }, (_, i) =>
      rows[Math.floor(Math.floor(i / side) * rows.length / side)][Math.floor((i % side) * rows.length / side)] !== '.');
    const masks = ITEMS.map(d => [d.id, mask(d.icon.rows)] as const);
    for (let i = 0; i < masks.length; i++) for (let j = i + 1; j < masks.length; j++) {
      const [a, ma] = masks[i], [b, mb] = masks[j];
      let and = 0, or = 0;
      for (let k = 0; k < ma.length; k++) { if (ma[k] && mb[k]) and++; if (ma[k] || mb[k]) or++; }
      expect(and / or, `${a} vs ${b}`).toBeLessThan(0.8);
    }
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
