import { afterEach, describe, expect, it } from 'vitest';
import { BOSSES } from '../src/content/bosses';
import { CREATURES } from '../src/content/creatures';
import { ENEMIES } from '../src/content/enemies';
import { MOUNTAIN_WILDLIFE } from '../src/content/enemies/mountain-wildlife';
import { PRESENCES } from '../src/content/presences';
import {
  beingAbout, beingIdentity, beingName, beingPlace, beingResponds, BEINGS, FAMILIES, floorsOf, looksOf, metBeings,
  type BestiaryRecord,
} from '../src/game/bestiary';
import { bestiaryHtml, entryHtml } from '../src/game/bestiary-view';
import { completion, contentIds } from '../src/game/completion';
import { gridTarget, LandingMenu } from '../src/game/landing-menu';
import { setLocale } from '../src/i18n';
import { ES } from '../src/i18n/locales/es';
import { BESTIARY_EN } from '../src/i18n/locales/bestiary.en';
import { DEITIES } from '../src/sky/creatures/deities';

afterEach(() => setLocale('en'));

const record = (...sightings: string[]): BestiaryRecord => ({ sightings, achievements: {} });
const everything = (): BestiaryRecord => ({
  sightings: BEINGS.flatMap(b => looksOf(b).length > 1 ? looksOf(b).map(l => `${b.id}:${l.tier}${l.ally ? ':ally' : ''}`) : [b.id]),
  achievements: {},
});

describe('the bestiary (#1283)', () => {
  it('lists every registered being once, in its family', () => {
    const ids = BEINGS.map(b => b.id), of = (f: string) => BEINGS.filter(b => b.family === f).map(b => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(of('projections')).toEqual(ENEMIES.map(d => d.id));
    expect(of('bosses')).toEqual(BOSSES.map(d => d.id));
    expect(of('creatures')).toEqual(CREATURES.map(d => d.id));
    expect(of('presences')).toEqual([...PRESENCES.map(d => d.id), 'boundary']);
    expect(of('sky')).toEqual(Object.keys(DEITIES).flatMap(a => [`guardian-${a}`, `herd-${a}`]));
    expect(of('exterior')).toEqual(expect.arrayContaining([...Object.keys(MOUNTAIN_WILDLIFE), 'harbour-ray', 'harbour-shark', 'ice-giant', 'worm']));
    for (const id of contentIds(1).bestiary) expect(ids).toContain(id);
  });

  it.each(['en', 'es'])('has a name, a description, a place and a response for every being in %s', code => {
    setLocale(code);
    for (const b of BEINGS) {
      expect(beingName(b), b.id).not.toBe(b.id);
      expect(beingAbout(b), b.id).toBeTruthy();
      expect(beingPlace(b), b.id).toBeTruthy();
      expect(beingResponds(b), b.id).toBeTruthy();
      if (['projections', 'bosses', 'creatures', 'presences'].includes(b.family)) expect(beingIdentity(b), b.id).toBeTruthy();
    }
  });

  it('keeps no text for a being that no longer exists', () => {
    const ids = new Set(BEINGS.map(b => b.id));
    for (const key of Object.keys(BESTIARY_EN)) {
      if (key.startsWith('bestiary.about.')) expect(ids.has(key.slice('bestiary.about.'.length)), key).toBe(true);
      expect(key in ES.messages, key).toBe(true);
    }
    for (const p of PRESENCES) expect(BESTIARY_EN[`bestiary.identity.${p.id}` as keyof typeof BESTIARY_EN]).toBe(p.pattern);
  });

  it('reads the floors from the tables', () => {
    const floors = (id: string) => floorsOf(BEINGS.find(b => b.id === id)!);
    expect(floors('doubt')).toEqual([1, 9]);
    expect(floors('isolation')).toEqual([9, 9]);
    expect(floors('procrastination-b')).toBeNull();
    expect(floors('shadow')).toEqual([9, 9]);
    expect(floors('mossling')).toEqual([0, 0]);
    expect(floors('mender')).toEqual([3, 5]);
    expect(floors('boundary')).toEqual([1, 5]);
  });

  it('shows only blanks when nobody was met', () => {
    const html = bestiaryHtml(metBeings(record()), null);
    expect(html).not.toMatch(/<button|<canvas|data-being|data-family/);
    expect(html).not.toMatch(/\d+ met/);
    for (const b of BEINGS) expect(html).not.toContain(beingName(b));
  });

  it.each(['en', 'es'])('never writes anything of a hidden being or family in %s', code => {
    setLocale(code);
    const met = metBeings(record('doubt:black', 'mossling'));
    expect(met.map(b => b.id)).toEqual(['doubt', 'mossling']);
    const html = bestiaryHtml(met, 'projections') + bestiaryHtml(met, 'creatures') + met.map(b => entryHtml(b, b.looks[0], 1)).join('');
    const shown = met.map(beingName);
    for (const b of BEINGS.filter(x => !met.some(m => m.id === x.id))) {
      expect(html).not.toContain(`"${b.id}"`);
      if (!shown.some(n => n.includes(beingName(b)))) expect(html, b.id).not.toContain(`>${beingName(b)}<`);
    }
    for (const f of FAMILIES.filter(x => x !== 'projections' && x !== 'creatures')) expect(html).not.toContain(`data-family="${f}"`);
  });

  it('locks one slot for every being not met, in its place, and none when the family is full', () => {
    const blanks = (html: string) => (html.match(/bst-blank/g) ?? []).length;
    const some = metBeings(record('wonder', 'chirper'));
    const html = bestiaryHtml(some, 'creatures');
    expect(blanks(html)).toBe(CREATURES.length - 2);
    expect(html.match(/bst-tab-blank/g)).toHaveLength(FAMILIES.length - 1);
    const slots = [...html.matchAll(/bst-blank|data-being="([^"]+)"/g)].map(m => m[1] ?? null);
    expect(slots).toEqual(CREATURES.map(c => ['wonder', 'chirper'].includes(c.id) ? c.id : null));
    const all = metBeings(everything());
    expect(all).toHaveLength(BEINGS.length);
    for (const f of FAMILIES) expect(bestiaryHtml(all, f)).not.toMatch(/bst-blank|bst-tab-blank/);
  });

  it('shows the seen variations of a projection and hides the rest', () => {
    const [b] = metBeings(record('panic:red', 'panic:black:ally'));
    expect(b.looks).toEqual([{ tier: 'black', ally: true }, { tier: 'red', ally: false }]);
    const html = entryHtml(b, b.looks[0], 1);
    expect(html.match(/data-look-pick/g)).toHaveLength(2);
    expect(html.match(/bst-look-blank/g)).toHaveLength(4);
    expect(html).not.toContain('Yellow');
    expect(metBeings(record('panic'))[0].looks).toEqual([{ tier: 'black', ally: false }]);
  });

  it('derives exterior beings and bosses from the records that exist', () => {
    const ids = (r: BestiaryRecord) => metBeings(r).map(b => b.id);
    expect(ids(record('harbour-ray:black:ally', 'ice-giant:3'))).toEqual(['harbour-ray', 'ice-giant']);
    expect(ids({ sightings: [], achievements: { 'desert.worm.ridden': 1, 'boss.hoard.converted': 1 } })).toEqual(['hoard', 'worm']);
  });

  it('only reads the record and leaves the completion as it was', () => {
    const save = { achievements: {}, roots: { page: 1 }, firsts: { bestiary: ['doubt:black', 'mossling'] } };
    const before = JSON.stringify(save), percent = completion(save as never);
    const met = metBeings({ sightings: Object.freeze(save.firsts.bestiary), achievements: Object.freeze(save.achievements) });
    bestiaryHtml(met, null);
    entryHtml(met[0], met[0].looks[0], 2);
    expect(JSON.stringify(save)).toBe(before);
    expect(completion(save as never)).toEqual(percent);
  });
});

describe('the menu under the bestiary', () => {
  it('moves up and down a grid by rows', () => {
    const at = (left: number, top: number) => ({ left, top, width: 100, height: 40 });
    const spots = [at(0, 0), at(110, 0), at(220, 0), at(0, 50), at(110, 50), at(0, 100)];
    expect(gridTarget(spots, 1, 1)).toBe(4);
    expect(gridTarget(spots, 2, 1)).toBe(4);
    expect(gridTarget(spots, 4, -1)).toBe(1);
    expect(gridTarget(spots, 4, 1)).toBe(5);
    expect(gridTarget(spots, 5, 1)).toBe(-1);
  });

  it('keeps the pictures between the list and an entry, and frees them on the way out', () => {
    const blank = { hidden: false, dataset: {}, classList: { toggle() {} }, setAttribute() {}, focus() {}, querySelector: () => null, textContent: '', title: '' };
    const overlay = { dataset: {}, scrollTop: 0, addEventListener() {}, querySelector: () => blank, querySelectorAll: () => [] };
    const menu = new LandingMenu(overlay as unknown as HTMLElement);
    let freed = 0;
    menu.whenLeft(['bestiary', 'bestiary-entry'], () => freed++);
    menu.open('bestiary');
    menu.open('bestiary-entry');
    expect(menu.back()).toBe(true);
    expect([menu.current, freed]).toEqual(['bestiary', 0]);
    expect(menu.back()).toBe(true);
    expect([menu.current, freed]).toEqual(['home', 1]);
    menu.open('bestiary');
    menu.open('bestiary-entry');
    menu.enteredPlay();
    expect([menu.inSection, freed]).toEqual([false, 2]);
  });
});
