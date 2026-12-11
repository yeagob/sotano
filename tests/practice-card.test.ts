// The practice card (the item banner, sotano-popups §2) and its close rule (issue #375). The rule is pure
// (src/input/gestures.ts), so these tests drive it with plain numbers. The scroll is CSS: a long text overflows its
// card only in a browser's layout, so the test checks the rule that makes the card a scroll container.

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TAP_SLOP } from '../src/input/bindings';
import { PressTravel, practiceReleaseCloses } from '../src/input/gestures';
import { practiceBannerHtml, practiceBannerMillis, practiceDetailHtml } from '../src/game/practice-card';
import { ITEM_BY_ID } from '../src/content/items';
import type { ItemDef } from '../src/items/types';
import { setLocale } from '../src/i18n';
import { itemText, practiceTeaching } from '../src/i18n/content';

vi.mock('../src/render/icons', async importOriginal => ({
  ...await importOriginal<typeof import('../src/render/icons')>(),
  iconDataUrl: () => 'data:image/png;base64,',
}));
afterEach(() => setLocale('en'));

const ON_CLOSE = { startedOnCard: true, endedOnCard: true, endedOnClose: true };
const ON_TEXT = { startedOnCard: true, endedOnCard: true, endedOnClose: false };
const OUTSIDE = { startedOnCard: false, endedOnCard: false, endedOnClose: false };

describe('practice card press travel under a locked pointer (#552)', () => {
  // A locked pointer keeps its clientX and clientY, so only the movement tells how far a press went.
  const JITTER = [[3, 0], [-3, 0], [4, 1], [-4, -1], [5, 0], [-5, 0], [2, 2], [-2, -2]];

  it('a click whose jitter nets to nothing is a tap, however many small moves it made', () => {
    const press = new PressTravel(400, 300);
    for (const [mx, my] of JITTER) press.move(400, 300, mx, my);
    expect(press.travel).toBeLessThan(TAP_SLOP);
    expect(practiceReleaseCloses({ ...ON_CLOSE, travel: press.travel })).toBe(true);
  });

  it('a real drag under the lock still does not close the card', () => {
    const press = new PressTravel(400, 300);
    for (let i = 0; i < 6; i++) press.move(400, 300, 10, 0);
    expect(press.travel).toBeGreaterThan(TAP_SLOP);
    expect(practiceReleaseCloses({ ...OUTSIDE, travel: press.travel })).toBe(false);
  });

  it('an unlocked press measures the distance from where it started', () => {
    const press = new PressTravel(400, 300);
    press.move(430, 340, 30, 40);
    expect(press.travel).toBeCloseTo(50, 5);
    press.move(400, 300, -30, -40);
    expect(press.travel).toBeCloseTo(50, 5);
  });
});

describe('practice card close rule (#375)', () => {
  it('a tap on the close control closes the card', () => {
    expect(practiceReleaseCloses({ ...ON_CLOSE, travel: 0 })).toBe(true);
  });

  it('a touch that moves inside the card does not close it, even when it ends on the close control', () => {
    expect(practiceReleaseCloses({ ...ON_TEXT, travel: 40 })).toBe(false);
    expect(practiceReleaseCloses({ ...ON_CLOSE, travel: 40 })).toBe(false);
  });

  it('a press that starts on the card and ends elsewhere does not close it', () => {
    expect(practiceReleaseCloses({ startedOnCard: true, endedOnCard: false, endedOnClose: false, travel: 90 })).toBe(false);
  });

  it('a tap on the card text closes it', () => {
    expect(practiceReleaseCloses({ ...ON_TEXT, travel: 0 })).toBe(true);
  });

  it('a tap outside the card closes it, and a drag outside never does', () => {
    expect(practiceReleaseCloses({ ...OUTSIDE, travel: 0 })).toBe(true);
    expect(practiceReleaseCloses({ ...OUTSIDE, travel: TAP_SLOP })).toBe(true);
    expect(practiceReleaseCloses({ ...OUTSIDE, travel: TAP_SLOP + 1 })).toBe(false);
  });

  it('a mouse drag inside the card, measured by its movement, does not close it', () => {
    expect(practiceReleaseCloses({ ...ON_TEXT, travel: 200 })).toBe(false);
  });
});

describe('practice card scroll (#375)', () => {
  const css = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const rule = (selector: string) => css.match(new RegExp(`${selector.replace(/[[\]"]/g, m => `\\${m}`)} \\{([^}]*)\\}`))?.[1] ?? '';

  it('the card takes the pointer only while the practice card is open', () => {
    expect(rule('#banner[data-practice="true"]')).toMatch(/pointer-events:\s*auto/);
  });

  it('a long text scrolls: the card is a scroll container that touch pans, not the game', () => {
    const body = rule('#banner[data-practice="true"] .ribbon');
    expect(body).toMatch(/max-height:\s*72vh/);
    expect(body).toMatch(/overflow-y:\s*auto/);
    expect(body).toMatch(/overscroll-behavior:\s*contain/);
    expect(body).toMatch(/touch-action:\s*pan-y/);
  });
});


describe('practice pickup reading time', () => {
  it('scales with the text and stays between three and five seconds', () => {
    expect(practiceBannerMillis(0)).toBe(3000);
    expect(practiceBannerMillis(200)).toBe(4000);
    expect(practiceBannerMillis(1000)).toBe(5000);
  });
});

describe('Acceptance review (#832)', () => {
  it.each([['en', 'Acceptance'], ['es', 'Aceptación']])('shares the short text across both %s cards without showing the source', (lang, name) => {
    setLocale(lang);
    const def = ITEM_BY_ID.get('acceptance')!;
    const text = itemText(def), teaching = practiceTeaching(def);
    expect(text.name).toBe(name);
    expect(teaching.quote).toBe(text.description);
    const pickup = practiceBannerHtml(def, text, [], [], 'keyboard');
    const pause = practiceDetailHtml(def, text, teaching);
    for (const card of [pickup, pause]) {
      expect(card.split(text.description)).toHaveLength(2);
      expect(card).toContain(text.effect);
      expect(card).not.toContain(text.inspiredBy);
    }
    expect(pause).toContain(teaching.lesson);
    expect(def.inspiredBy).toContain('Dialectical Behaviour Therapy');
    expect(def.stats).toEqual([{ stat: 'maxHearts', layer: 'add', value: 1 }]);
    const other = ITEM_BY_ID.get('affirmation')!;
    const otherText = itemText(other);
    expect(practiceDetailHtml(other, otherText, practiceTeaching(other))).toContain(otherText.inspiredBy);
  });
});

describe('visible practice modifier labels (#842)', () => {
  it.each([['en', 'Hearts', 'Invulnerability'], ['es', 'Corazones', 'Invulnerabilidad']])(
    'names the modifiers in %s without changing glyphs or amounts', (lang, hearts, invuln) => {
      setLocale(lang);
      const def = {
        ...ITEM_BY_ID.get('acceptance')!,
        stats: [
          { stat: 'maxHearts', layer: 'add', value: 1 },
          { stat: 'invuln', layer: 'add', value: -1 },
        ],
      } satisfies ItemDef;
      const card = practiceDetailHtml(def, itemText(def), practiceTeaching(def));
      const rows = [...card.matchAll(/<li class="(up|down)">(.+?)<\/li>/g)];
      expect(rows).toHaveLength(2);
      expect(rows[0]![2]).toContain('data-stat="maxHearts"');
      expect(rows[0]![2]).toContain(`class="fx-label">${hearts}</span><b>+1</b>`);
      expect(rows[1]![2]).toContain('data-stat="invuln"');
      expect(rows[1]![2]).toContain(`class="fx-label">${invuln}</span><b>-1 s</b>`);
    },
  );

  it('does not add an empty modifier row to a practice with no stat changes', () => {
    const def = { ...ITEM_BY_ID.get('acceptance')!, stats: [] };
    const card = practiceDetailHtml(def, itemText(def), practiceTeaching(def));
    expect(card).not.toContain('fx-label');
    expect(card).toContain('class="none"');
  });
});
