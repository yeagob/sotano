// The presences' materials (docs/design/not-built/presences/README.md D13, owner ruling 2026-11-19): a living root and a
// tuft of cave moss for the Gardener, and the Cartographer's mind part (CARTOGRAPHER.md).

import { describe, expect, it } from 'vitest';
import { GARDEN_MATERIALS, MAT, MATERIALS, ORES, mat } from '../src/content/materials';
import { LAST_FLOOR, LEVELS, ZONES, oreOf, zoneOf } from '../src/content/levels';
import { MATERIAL_TILES, tileFor } from '../src/content/tiles';
import { RECIPES } from '../src/content/recipes';
import { LISTENER_GIFT_TABLE } from '../src/content/tables/heart-gifts';
import {
  findPresenceOffer, gardenerAsks, unlocksPresence, PRESENCE_KEY, PRESENCE_PARTS, PARTIAL_OFFERS,
} from '../src/content/presences';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { PARTS } from '../src/content/parts';
import { bandOf, floorY, zoned } from '../src/world/floor';
import { buildRun } from './helpers';

const NEW = ['root', 'cavemoss', 'copperore', 'tinore', 'quicksilverore', 'leadore'];

describe('the presences\' materials exist and are registered', () => {
  it('each one has an id, a tile in the atlas and a breakable block', () => {
    for (const key of NEW) {
      const id = MAT[key];
      expect(id, key).toBeGreaterThan(0);
      expect(mat(id).key).toBe(key);
      expect(MATERIALS[id]).toBe(mat(id));
      expect(id).toBeLessThan(MATERIAL_TILES);
      for (let face = 0; face < 6; face++) expect(tileFor(id, face)).toBe(id);
      expect(Number.isFinite(mat(id).hp), key).toBe(true);
      expect(mat(id).concept, key).toBeTruthy();
    }
  });

  it('each one has its English name in its definition and its Spanish name in the catalog', () => {
    expect(NEW.map(k => mat(MAT[k]).name)).toEqual(['Living root', 'Cave moss', 'Copper ore', 'Tin ore', 'Quicksilver ore', 'Lead ore']);
    for (const key of NEW) {
      expect(ES.content.materials[key], key).toBeTruthy();
      expect(ES.content.materials[key]).not.toBe(mat(MAT[key]).name);
    }
  });

  it('the five zones each have their own ore, iron on the roots and Zone I', () => {
    expect(ZONES.map(z => z.ore)).toEqual(['ore', 'copperore', 'tinore', 'quicksilverore', 'leadore']);
    expect(ORES).toEqual(ZONES.map(z => MAT[z.ore]));
    expect(oreOf(0)).toBe('ore');
    expect(zoneOf(0)).toBe(0);
    for (let k = 1; k <= LAST_FLOOR; k++) expect(MAT[LEVELS[k].ore]).toBe(MAT[ZONES[zoneOf(k) - 1].ore]);
    expect([3, 5, 7, 9].map(oreOf)).toEqual(['copperore', 'tinore', 'quicksilverore', 'leadore']);
    // an ore block of a room template takes its floor's ore; nothing else changes
    expect(zoned(MAT.ore, 4)).toBe(MAT.copperore);
    expect(zoned(MAT.stone, 9)).toBe(MAT.stone);
  });

  it('every ore counts where an ore is asked for: the questioning tincture takes any of them', () => {
    const tincture = RECIPES.find(r => r.potion === 'questioning-tincture')!;
    const slot = tincture.slots.find(s => 'materials' in s) as { materials: readonly number[] };
    expect([...slot.materials].sort()).toEqual([...ORES].sort());
  });

  it('they stay out of the Listener\'s reward table (15/75/10)', () => {
    expect(LISTENER_GIFT_TABLE.entries.map(e => [e.value, e.weight])).toEqual([['practice', 15], ['special', 75], ['red', 10]]);
  });
});

describe('the rock of every floor holds the Gardener\'s root and moss and its zone\'s ore', () => {
  it('a seeded world: every band has root and moss, and its ore is the ore of its zone (no other ore)', () => {
    const run = buildRun(0xBEEF);
    const w = run.w;
    for (let k = 0; k <= LAST_FLOOR; k++) {
      const seen = new Set<number>();
      for (let y = floorY(k) - 6; y < floorY(k) + 4; y++) {
        if (bandOf(y) !== k) continue;
        for (let z = 1; z < w.sz - 1; z += 1) for (let x = 1; x < w.sx - 1; x++) seen.add(w.data[w.idx(x, y, z)]);
      }
      expect(seen.has(MAT.root), `floor ${k} root`).toBe(true);
      expect(seen.has(MAT.cavemoss), `floor ${k} moss`).toBe(true);
      expect(seen.has(MAT[oreOf(k)]), `floor ${k} ore`).toBe(true);
      for (const ore of ORES) if (ore !== MAT[oreOf(k)]) expect(seen.has(ore), `floor ${k} has ${mat(ore).key}`).toBe(false);
    }
  });
});

describe('the Gardener asks for three living things, one card for what the hand holds (GARDENER.md)', () => {
  it('asks for leaves, living wood and grass, and for no other material', () => {
    expect(PRESENCE_KEY.gardener).toBe('garden');
    expect(GARDEN_MATERIALS).toEqual([MAT.leaves, MAT.log, MAT.grass]);
    for (const m of GARDEN_MATERIALS) expect(unlocksPresence('gardener', m)).toBe(true);
    for (const m of [MAT.root, MAT.cavemoss, MAT.stone, MAT.ore]) expect(unlocksPresence('gardener', m), mat(m).key).toBe(false);
    expect(unlocksPresence('gardener', PARTS[0])).toBe(false);
    expect(PRESENCE_PARTS.gardener).toBe(3);
    expect(PARTIAL_OFFERS.has('gardener')).toBe(true);
  });

  it('its card names what the hand holds of the three: one, two or all three', () => {
    expect(findPresenceOffer('gardener', [MAT.stone, MAT.grass])).toEqual({ index: 1, carried: MAT.grass });
    expect(findPresenceOffer('gardener', [MAT.leaves, MAT.stone, MAT.log])).toEqual({
      index: 2, carried: MAT.log, rest: [{ index: 0, carried: MAT.leaves }],
    });
    expect(findPresenceOffer('gardener', [MAT.leaves, MAT.stone, MAT.log, MAT.grass])).toEqual({
      index: 3, carried: MAT.grass,
      rest: [{ index: 2, carried: MAT.log }, { index: 0, carried: MAT.leaves }],
    });
    expect(findPresenceOffer('gardener', [MAT.stone, MAT.root, MAT.cavemoss])).toBeUndefined();
    expect(findPresenceOffer('gardener', [])).toBeUndefined();
  });

  it('one kind counts once: a second leaf does not stand for living wood or grass', () => {
    const offer = findPresenceOffer('gardener', [MAT.grass, MAT.leaves, MAT.leaves, MAT.log]);
    expect(offer).toEqual({
      index: 3, carried: MAT.log,
      rest: [{ index: 2, carried: MAT.leaves }, { index: 0, carried: MAT.grass }],
    });
    expect(findPresenceOffer('gardener', [MAT.leaves, MAT.leaves])).toEqual({ index: 1, carried: MAT.leaves });
  });

  it('what it has taken is never asked again: the rest is asked on a later visit', () => {
    expect(gardenerAsks([])).toEqual([MAT.leaves, MAT.log, MAT.grass]);
    expect(gardenerAsks([MAT.leaves, MAT.log])).toEqual([MAT.grass]);
    expect(gardenerAsks(GARDEN_MATERIALS)).toEqual([]);
    // a second leaf after the first was given is not the Gardener's business any more
    expect(findPresenceOffer('gardener', [MAT.leaves, MAT.log], [MAT.leaves])).toEqual({ index: 1, carried: MAT.log });
    expect(findPresenceOffer('gardener', [MAT.leaves, MAT.grass], [MAT.leaves, MAT.log])).toEqual({ index: 1, carried: MAT.grass });
    expect(findPresenceOffer('gardener', [MAT.leaves], [MAT.leaves, MAT.log, MAT.grass])).toBeUndefined();
  });

  it('its lines name the items in both languages, and the question names the items', () => {
    for (const cat of [EN, ES]) {
      expect(cat.messages['presence.offer.gardener.question']).toContain('{item}');
      expect(cat.messages['presence.gardener.more']).toContain('{item}');
      expect(cat.messages['presence.gardener.hint']).toBeTruthy();
    }
  });
});

describe('the Cartographer charts the whole floor with a part of the mind (CARTOGRAPHER.md)', () => {
  it('asks for a part of kind mind, of any source, and for nothing else', () => {
    expect(PRESENCE_KEY.cartographer).toBe('mind');
    const mind = PARTS.find(p => p.kind === 'mind')!;
    const flesh = PARTS.find(p => p.kind === 'flesh')!;
    expect(findPresenceOffer('cartographer', [MAT.stone, flesh, mind])).toEqual({ index: 2, carried: mind });
    for (const p of PARTS) expect(unlocksPresence('cartographer', p), p.id).toBe(p.kind === 'mind');
    expect(unlocksPresence('cartographer', MAT.stone)).toBe(false);
    expect(findPresenceOffer('cartographer', [MAT.stone])).toBeUndefined();
  });

  it('every source has a mind part, so any monster can give it', () => {
    const sources = new Set(PARTS.map(p => p.source));
    for (const source of sources) expect(PARTS.some(p => p.source === source && p.kind === 'mind'), source).toBe(true);
  });

  it('its chart line exists in both languages', () => {
    for (const cat of [EN, ES]) {
      expect(cat.messages['presence.offer.cartographer.mind']).toContain('{item}');
      expect(cat.messages['presence.cartographer.chart.whole']).toBeTruthy();
    }
  });
});
