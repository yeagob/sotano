// The menu's Achievements section (issue #503): the counter out of 100, the earned entries with their name, the date and
// time they were earned and their condition, a question mark for every locked slot, and a page that only reads the save.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, ACHIEVEMENT_CAP } from '../src/content/achievements';
import { achievementsHtml, achievementsModel, earnedWhen } from '../src/game/achievements-view';
import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';
import { setLocale, t, type MessageKey } from '../src/i18n';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';

const TZ = 'UTC';
// 2026-12-05 15:04 UTC and an hour later
const T1 = Date.UTC(2026, 11, 5, 15, 4);
const T2 = Date.UTC(2026, 11, 5, 16, 30);

const escaped = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const slots = (html: string) => (html.match(/class="ach-slot"/g) ?? []).length;
const rows = (html: string) => (html.match(/class="ach-row"/g) ?? []).length;

afterEach(() => setLocale('en'));

describe('the Achievements section of the menu (#503)', () => {
  it('shows the counter as N / 100', () => {
    const none = achievementsHtml({ achievements: {} }, TZ);
    expect(none).toContain('<b>0 / 100</b>');
    const two = { achievements: { 'brew.first': T1, [ACHIEVEMENTS[0].id]: T2 } };
    expect(achievementsHtml(two, TZ)).toContain('<b>2 / 100</b>');
    expect(achievementsModel(two)).toMatchObject({ locked: ACHIEVEMENT_CAP - 2, cap: 100 });
  });

  it('lists each earned achievement with its title, the date and time it was earned, and its condition', () => {
    const html = achievementsHtml({ achievements: { 'brew.first': T1 } }, TZ);
    expect(rows(html)).toBe(1);
    expect(html).toContain(escaped(t('achievement.brew.first.name' as MessageKey)));
    expect(html).toContain(escaped(t('achievement.brew.first.desc' as MessageKey)));
    expect(html).toContain('Level 1 · earned Dec 5, 2026, 3:04');
    setLocale('es');
    const es = achievementsHtml({ achievements: { 'brew.first': T1 } }, TZ);
    expect(es).toContain(escaped(t('achievement.brew.first.name' as MessageKey)));
    expect(es).toContain('Nivel 1 · conseguido el 5 dic 2026, 15:04');
  });

  it('orders the earned ones by the time they were earned, as levels of the ladder', () => {
    const m = achievementsModel({ achievements: { 'brew.first': T2, 'cook.first': T1 } });
    expect(m.earned.map(e => [e.id, e.level])).toEqual([['cook.first', 1], ['brew.first', 2]]);
  });

  it('keeps already-earned retired rows, dates and levels; never advertises an unearned retired badge', () => {
    const m = achievementsModel({ achievements: { 'book.page.54': T1, 'book.page.7': T2 } });
    expect(m.earned).toEqual([
      { id: 'book.page.54', level: 1, time: T1, retired: true },
      { id: 'book.page.7', level: 2, time: T2 },
    ]);
    const html = achievementsHtml({ achievements: { 'book.page.54': T1 } }, TZ);
    expect(html).toContain('Lucky Number · Retired');
    expect(html).not.toContain('Turning Back');
  });

  it('shows every locked slot as a question mark, and none once all 100 are earned', () => {
    const html = achievementsHtml({ achievements: { 'brew.first': T1 } }, TZ);
    expect(slots(html)).toBe(99);
    expect(html).toContain('<li class="ach-slot" title="Not earned yet">?</li>');
    // a locked slot never names what it hides
    const locked = html.slice(html.indexOf('ach-locked'));
    for (const def of ACHIEVEMENTS.filter(d => d.id !== 'brew.first')) {
      expect(locked).not.toContain(escaped(t(`achievement.${def.id}.name` as MessageKey)));
    }
    // ids the catalogue does not have are not shown or counted, like mastery
    const withGone = { achievements: { 'brew.first': T1, 'gone.removed': T1 } };
    expect(achievementsModel(withGone).earned.map(e => e.id)).toEqual(['brew.first']);
    expect(slots(achievementsHtml(withGone, TZ))).toBe(99);
    // a full ladder (a catalogue of 100, then more than 100) has no locked slot left and stops at 100
    for (const size of [100, 120]) {
      const catalogue = Array.from({ length: size }, (_, i) => ({ id: `test.${i}`, on: 'brew' as const }));
      const all = { achievements: Object.fromEntries(catalogue.map((d, i) => [d.id, T1 + i])) };
      const m = achievementsModel(all, catalogue);
      expect(m.earned.length).toBe(100);
      expect(m.locked).toBe(0);
    }
  });

  it('shows the level alone when the save holds no usable time', () => {
    expect(earnedWhen(0)).toBeNull();
    expect(earnedWhen(Number.NaN)).toBeNull();
    expect(achievementsHtml({ achievements: { 'brew.first': 0 } }, TZ)).toContain('<small class="ach-when">Level 1</small>');
  });

  it('shows the level alone, without throwing, when the save holds a time past the largest date', () => {
    expect(earnedWhen(1e20)).toBeNull();
    let html = '';
    expect(() => { html = achievementsHtml({ achievements: { 'brew.first': 1e20 } }, TZ); }).not.toThrow();
    expect(html).toContain('<small class="ach-when">Level 1</small>');
  });

  it('never writes the save and never changes the record', () => {
    let writes = 0;
    const store: MetaStore = { read: () => JSON.stringify({ ...defaultMeta(), achievements: { 'brew.first': T1 }, counts: { 'meditation.ground': 1 } }), write: () => { writes++; } };
    const record = loadMeta(store);
    const before = JSON.stringify(record);
    Object.freeze(record.achievements);
    Object.freeze(record.counts);
    Object.freeze(record);
    achievementsHtml(record, TZ);
    setLocale('es');
    achievementsHtml(record, TZ);
    expect(writes).toBe(0);
    expect(JSON.stringify(record)).toBe(before);
    // the section's code has no path to the store or the tracker
    for (const file of ['src/game/achievements-view.ts', 'src/game/achievements-page.ts']) {
      const src = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
      expect(src, file).not.toMatch(/saveMeta|resetMeta|adoptMeta|\btrack\(|localStorage|\.write\(/);
    }
  });

  it('has every word in English and Spanish, and a page and a button in the menu', () => {
    for (const key of ['menu.achievements', 'achievements.count', 'achievements.countLabel', 'achievements.earnedAt', 'achievements.level', 'achievements.none', 'achievements.hidden', 'achievements.locked']) {
      expect(EN.messages[key as MessageKey], key).toBeDefined();
      expect(ES.messages[key as MessageKey], key).toBeDefined();
    }
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    expect(html).toContain('data-page-link="achievements"');
    expect(html).toContain('data-menu-page="achievements"');
    expect(html).toContain('<div id="achievements"></div>');
  });
});
