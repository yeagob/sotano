import { describe, expect, it } from 'vitest';
import { GARDEN_MATERIALS, MAT } from '../src/content/materials';
import type { EchoKept } from '../src/content/presences/echo';
import { elderPageOf } from '../src/content/presences/elder-story';
import { echoAtHome, HOME_CALM_SECONDS, homeElderPage, homeGardenAsks, homeGift, homeGreeting, homeStory } from '../src/content/presences/homes';
import { RunRandom } from '../src/core/rng';
import { codexHtml } from '../src/game/codex';
import { castleEntered, followedWay, guidePlaces, nextWay, placeName, type GuidePlace } from '../src/game/guides';
import { HOME_IDS, HomeMeetings, type PlaceId } from '../src/game/home-meetings';
import { OUTER_MAP_RADIUS, outerMapMarks } from '../src/game/outer-local-map';
import { legendRows, starMapSvg } from '../src/game/star-map';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import { isPromised } from '../src/items/pool';
import { SURFACE_Y as Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { outerLandmarkFactoryForRun } from '../src/world/outer-landmark-content';
import { homeSites } from '../src/world/presence-homes';

const run = (seed: number) => new RunRandom(seed);
const none = () => false;

describe('the exchange at home (#1283)', () => {
  it('has every line in both languages', () => {
    for (const id of HOME_IDS) for (const key of [...homeGreeting(id), ...homeStory(id), `presence.${id}.home.again`, `codex.${id}.home`, `map.place.${id}`]) {
      expect(EN.messages[key as keyof typeof EN.messages], key).toBeTruthy();
      expect(ES.messages[key as keyof typeof ES.messages], key).toBeTruthy();
    }
  });

  it('gives the same gift for the same run, on its own fork, and never a promised piece', () => {
    for (let seed = 0; seed < 200; seed++) for (const id of HOME_IDS) {
      const r = run(seed), before = JSON.stringify(r.stream('drops'));
      const gift = homeGift(id, r, none);
      expect(homeGift(id, run(seed), none)).toEqual(gift);
      expect(JSON.stringify(r.stream('drops'))).toBe(before);
      for (const g of gift) if (g.type === 'item') {
        expect(isPromised(g.item)).toBe(false);
        if (['child', 'mender', 'wanderer'].includes(id)) expect(g.item.quality).toBe(1);
        if (id === 'trickster') expect(g.item.quality).toBe(3);
      }
      expect(gift.length > 0).toBe(!['gardener', 'cartographer', 'echo', 'boundary'].includes(id));
    }
  });

  it('avoids a practice the player already holds', () => {
    for (let seed = 0; seed < 100; seed++) {
      const first = homeGift('trickster', run(seed), none)[0];
      if (first.type !== 'item') continue;
      const next = homeGift('trickster', run(seed), id => id === first.item.id)[0];
      expect(next.type === 'item' && next.item.id).not.toBe(first.item.id);
    }
  });

  it('reads a page the Elder has not read in this run', () => {
    const pages = Array.from({ length: 6 }, (_, i) => `p${i}`);
    for (let seed = 0; seed < 60; seed++) {
      const read = [0, 1, 2].map(k => pages[elderPageOf(run(seed), k, pages)]);
      expect(read).not.toContain(homeElderPage(run(seed), pages, 3));
    }
  });

  it('gives back a second thing of the earlier journey and leaves the first to the Roots', () => {
    const kept: EchoKept = { kind: 'practice', item: 'a', pool: ['a', 'b', 'c'] }, all = () => true;
    expect(echoAtHome(kept, none, all)).toMatchObject({ item: 'b' });
    expect(echoAtHome(kept, id => id === 'b', all)).toMatchObject({ item: 'c' });
    expect(echoAtHome({ ...kept, pool: ['a'] }, none, all)).toBeNull();
    expect(echoAtHome({ kind: 'practice', item: 'a' }, none, all)).toBeNull();
    expect(echoAtHome({ kind: 'bomb', count: 1 }, none, all)).toEqual({ kind: 'bomb', count: 1 });
    expect(echoAtHome({ kind: 'key', count: 5 }, none, all)).toEqual({ kind: 'key', count: 2 });
    expect(echoAtHome(null, none, all)).toBeNull();
  });

  it('opens after a calm wait, and a negative intention starts it again', () => {
    const m = new HomeMeetings();
    const wait = (s: number, speed = 0, away = 2) => { let last = ''; for (let i = 0; i < s * 10; i++) last = m.settle(away, speed, 0.1); return last; };
    expect(wait(HOME_CALM_SECONDS - 1)).toBe('waiting');
    m.disturb();
    expect(m.settle(2, 0, 0.1)).toBe('broken');
    expect(wait(HOME_CALM_SECONDS - 1)).toBe('waiting');
    expect(wait(10, 4)).toBe('waiting');
    m.settle(9, 0, 0.1);
    expect(wait(HOME_CALM_SECONDS - 1)).toBe('waiting');
    expect(wait(2)).toBe('open');
  });

  it('finishes each being once and writes only what there is', () => {
    const m = new HomeMeetings();
    expect(m.snapshot()).toBeNull();
    m.met.add('gardener');
    m.garden.push(MAT.leaves);
    m.blocks = 0;
    m.build();
    const saved = m.snapshot()!;
    expect(saved).toEqual({ met: ['gardener'], done: [], garden: [MAT.leaves], blocks: 1 });
    const n = new HomeMeetings();
    n.restore(saved);
    expect(n.snapshot()).toEqual(saved);
    expect([n.finish('gardener'), n.finish('gardener')]).toEqual([true, false]);
    n.restore(undefined);
    expect(n.snapshot()).toBeNull();
    expect(homeGardenAsks([])).toEqual(GARDEN_MATERIALS.filter(q => q !== MAT.log));
  });

  it('shows a home in the codex, with or without a meeting in the Roots', () => {
    expect(codexHtml([], [])).toContain('none');
    const both = codexHtml(['mender'], ['mender', 'boundary']);
    expect(both.match(/<li>/g)).toHaveLength(2);
    expect(both.match(/<em>/g)).toHaveLength(4);
    expect(both).not.toContain('codex.');
  });
});

describe('the guides (#1283)', () => {
  const terrain = (seed: number) => new Mountains(run(seed).fork('mountains'), WORLD_SIZE.sx >> 1, WORLD_SIZE.sz >> 1, Y, WORLD_SIZE, outerLandmarkFactoryForRun(run(seed)));
  const far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
  const set = (...ids: PlaceId[]) => new Set<PlaceId>(ids);

  it('opens the nearest castle left, then the nearest home not met, on several seeds', () => {
    for (const seed of [0, 7, 4242, 99999]) {
      const t = terrain(seed), sites = homeSites(t), places = guidePlaces(t.biomes.outerLandmarks, sites);
      expect(places.filter(p => p.castle)).toHaveLength(4);
      const child = sites.find(s => s.id === 'child')!.at, entered = set('port'), met = set('child'), ways: PlaceId[] = [];
      const next = (castles = true) => nextWay(child, places, { entered, met, ways, castles, guide: 'child' });
      let last = 0;
      for (let k = 0; k < 3; k++) {
        const p = next()!;
        expect(p.castle).toBe(true);
        expect(p.id).not.toBe('port');
        expect(far(p, child)).toBeGreaterThanOrEqual(last);
        last = far(p, child);
        ways.push(p.id);
      }
      expect(new Set(ways).size).toBe(3);
      const home = next()!, nearest = sites.filter(s => s.id !== 'child').sort((a, b) => far(a.at, child) - far(b.at, child))[0];
      expect([home.castle, home.id]).toEqual([false, nearest.id]);
      expect(nextWay(child, places, { entered, met, ways: [], castles: false, guide: 'child' })!.castle).toBe(false);
      expect(nextWay(child, places.filter(p => p.castle), { entered: set('port', 'ice', 'desert', 'mountain'), met, ways: [], castles: true })).toBeNull();
    }
  });

  it('follows the newest place not reached, and goes back to an earlier one', () => {
    const know = { ways: ['ice', 'desert', 'elder'] as PlaceId[] };
    expect(followedWay({ ...know, entered: set(), met: set() })).toBe('elder');
    expect(followedWay({ ...know, entered: set(), met: set('elder') })).toBe('desert');
    expect(followedWay({ ...know, entered: set('desert'), met: set('elder') })).toBe('ice');
    expect(followedWay({ ...know, entered: set('desert', 'ice'), met: set('elder') })).toBeNull();
  });

  it('knows when a castle is entered, and names every place', () => {
    const plans = terrain(3).biomes.outerLandmarks!;
    for (const key of ['port', 'desert', 'mountain', 'ice'] as const) {
      const s = plans[key]!.structure, mid = { x: (s.x0 + s.x1) / 2, y: Y + s.d1, z: (s.z0 + s.z1) / 2 };
      expect(castleEntered(plans, Y, mid)).toBe(key);
      expect(castleEntered(plans, Y, { ...mid, x: s.x1 + 40 })).not.toBe(key);
      expect(EN.messages[placeName(key)]).toBeTruthy();
    }
    expect(castleEntered(undefined, Y, { x: 0, y: 0, z: 0 })).toBeNull();
  });

  it('draws the marks on the outer map, the far ones on its edge, with words in the legend', () => {
    const places: GuidePlace[] = [{ id: 'ice', castle: true, x: 900, z: 0 }, { id: 'elder', castle: false, x: 4, z: 3 }];
    const marks = outerMapMarks(0, 0, places, 'ice');
    expect(marks).toEqual([{ x: 4, z: 3, castle: false, followed: false }, { x: OUTER_MAP_RADIUS - 1, z: 0, castle: true, followed: true }]);
    const crowd: GuidePlace[] = [{ id: 'port', castle: true, x: 900, z: 30 }, ...places, { id: 'echo', castle: false, x: 905, z: 10 }];
    expect(outerMapMarks(0, 0, crowd, 'ice')).toEqual(marks);
    const map = { kind: 'outer' as const, cells: [], marks };
    expect(starMapSvg(map)).not.toBe(starMapSvg({ ...map, marks: [] }));
    expect(legendRows(map).map(r => r.key)).toEqual(['starmap.legend.you', 'starmap.legend.castle', 'starmap.legend.home']);
    expect(legendRows({ ...map, marks: undefined }).map(r => r.key)).toEqual(['starmap.legend.you']);
  });
});
