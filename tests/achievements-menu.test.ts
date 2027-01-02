// The menu's Achievements section (issue #503): the counter out of 100, the earned entries with their name, the date and
// time they were earned and their condition, a question mark for every locked slot, and a page that only reads the save.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, ACHIEVEMENT_CAP } from '../src/content/achievements';
import { achievementsHtml, achievementsModel, earnedWhen } from '../src/game/achievements-view';
import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';
import { setLocale, t, type MessageKey } from '../src/i18n';
import { ITEMS } from '../src/content/items';
import { PRACTICE_ORDER, practiceNumber } from '../src/content/practice-order';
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
    expect(html).toContain('Earned Dec 5, 2026, 3:04');
    setLocale('es');
    const es = achievementsHtml({ achievements: { 'brew.first': T1 } }, TZ);
    expect(es).toContain(escaped(t('achievement.brew.first.name' as MessageKey)));
    expect(es).toContain('Conseguido el 5 dic 2026, 15:04');
  });

  it('reveals the catalogue spot regardless of unlock date', () => {
    const m = achievementsModel({ achievements: { 'brew.first': T2, 'cook.first': T1 } });
    expect(m.earned.map(e => [e.id, e.position])).toEqual([['brew.first', 5], ['cook.first', 6]]);
    expect(m.slots[0]).toBeNull();
    expect(m.slots[4]?.id).toBe('brew.first');
    expect(ACHIEVEMENTS[99].id).toBe('sun.platinum');
  });

  it('shows historically earned dates outside the numbered board, not in the counter', () => {
    const achievements = { 'book.page.54': T1, 'boss.shadow.max-difficulty': T1, 'book.page.7': T1, 'book.section.tutorial': T2 };
    const m = achievementsModel({ achievements });
    expect(m.earned).toEqual([{ id: 'book.section.tutorial', position: 1, time: T2 }]);
    expect(m.history.map(e => e.id)).toEqual(['book.page.54', 'book.page.7', 'boss.shadow.max-difficulty']);
    const html = achievementsHtml({ achievements }, TZ);
    expect(html).toContain('Lucky Number · Retired');
    expect(html).toContain('<b>1 / 100</b>');
    expect(html).not.toContain('Turning Back');
  });

  it('keeps locked positions numbered and does not expose their ids or descriptions', () => {
    const html = achievementsHtml({ achievements: { 'brew.first': T1 } }, TZ);
    expect(slots(html)).toBe(99);
    expect(html).toContain('class="ach-slot" data-position="100"');
    expect(html).not.toContain('sun.platinum');
    const all = { achievements: Object.fromEntries(ACHIEVEMENTS.map(d => [d.id, T1])) };
    expect(slots(achievementsHtml(all, TZ))).toBe(0);
    expect(achievementsModel(all).earned.at(-1)).toMatchObject({ id: 'sun.platinum', position: 100 });
  });

  it('retains the slot without a date if an old record has an invalid timestamp', () => {
    expect(earnedWhen(0)).toBeNull();
    expect(earnedWhen(1e20)).toBeNull();
    expect(achievementsHtml({ achievements: { 'brew.first': 0 } }, TZ)).toContain('data-position="5"');
  });

  it('numbers every practice exactly once independently of its localized name', () => {
    expect(PRACTICE_ORDER.filter(id => id !== 'dowsing' && id !== 'kairos').sort()).toEqual(ITEMS.map(d => d.id).sort());
    expect(new Set(PRACTICE_ORDER).size).toBe(PRACTICE_ORDER.length);
    expect(practiceNumber('acceptance')).toBe(1);
    expect(practiceNumber('affirmation')).toBe(2);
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
