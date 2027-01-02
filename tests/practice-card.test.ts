// The practice card (the item banner, sotano-popups §2) and its close rule (issue #375). The rule is pure
// (src/input/gestures.ts), so these tests drive it with plain numbers. The scroll is CSS: a long text overflows its
// card only in a browser's layout, so the test checks the rule that makes the card a scroll container.

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BINDING, PAD, TAP_SLOP } from '../src/input/bindings';
import { Input } from '../src/input/input';
import { PressTravel, practiceReleaseCloses } from '../src/input/gestures';
import { copyGain, practiceBannerHtml, practiceBannerMillis, practiceDetailHtml, practiceStatSteps, stopCounts } from '../src/game/practice-card';
import { BASE_STATS, fmtStat, StatSheet, type StatName } from '../src/core/stats';
import { ITEM_BY_ID, ITEMS } from '../src/content/items';
import { copyLimit, isStackable, type HostApi, type ItemDef } from '../src/items/types';
import { Inventory } from '../src/items/inventory';
import { isDuplicable, ItemPools } from '../src/items/pool';
import { EventBus } from '../src/core/events';
import type { GameEvents } from '../src/game/events';
import { setLocale, t } from '../src/i18n';
import { itemText, practiceTeaching } from '../src/i18n/content';

vi.mock('../src/render/icons', async importOriginal => ({
  ...await importOriginal<typeof import('../src/render/icons')>(),
  iconDataUrl: () => 'data:image/png;base64,',
}));
afterEach(() => setLocale('en'));

const ON_CLOSE = { startedOnCard: true, endedOnCard: true, endedOnClose: true };
const ON_TEXT = { startedOnCard: true, endedOnCard: true, endedOnClose: false };
const OUTSIDE = { startedOnCard: false, endedOnCard: false, endedOnClose: false };


describe('approved bilingual practice pickup and pause copy', () => {
  it.each([
    ['boltfromtheblue', 'es', 'Bajar información', 'A veces, una certeza llega de golpe. No sabes de dónde viene, pero se siente verdadera'],
    ['boltfromtheblue', 'en', 'Receiving Insight', 'Sometimes a certainty arrives all at once. You don’t know where it comes from, but it feels true'],
    ['freediving', 'es', 'Wu Wei', 'Cuando dejas de luchar contra la corriente, ella te lleva'],
    ['freediving', 'en', 'Wu Wei', 'When you stop fighting the current, it carries you'],
    ['furoshiki', 'es', 'Asumir la responsabilidad', 'A veces nos equivocamos. Reconocerlo es de sabios'],
    ['furoshiki', 'en', 'Take Responsibility', 'We all make mistakes sometimes. Owning them is a sign of wisdom'],
    ['grace', 'es', 'Dar gracias por la comida', 'Agradecer lo que comemos hace que cada bocado nos siente mejor'],
    ['grace', 'en', 'Give Thanks for Your Food', 'Being thankful for our food helps every bite sit a little better'],
  ] as const)('uses the same short line for %s in %s', (id, lang, name, line) => {
    setLocale(lang);
    const def = ITEM_BY_ID.get(id)!;
    const tx = itemText(def), lesson = practiceTeaching(def);
    expect(tx).toMatchObject({ name, description: line });
    expect(lesson.quote).toBe(line);
    expect(practiceBannerHtml(def, tx, [], [], "keyboard")).toContain(line);
    expect(practiceDetailHtml(def, tx, lesson)).toContain(line);
  });
});

describe('Manifest shows percentages in words and the previous and new values on the pickup card', () => {
  it.each([
    ['es', ['+100 %', '+50 %', '+50 %', '-25 %'], ['3,50 → 7,00', '3,50 → 5,25', '×1,00 → ×1,50', '×1,00 → ×0,75']],
    ['en', ['+100%', '+50%', '+50%', '-25%'], ['3.50 → 7.00', '3.50 → 5.25', '×1.00 → ×1.50', '×1.00 → ×0.75']],
  ] as const)('in %s', (locale, percents, values) => {
    setLocale(locale);
    const def = ITEM_BY_ID.get('manthinketh')!, tx = itemText(def);
    const sheet = new StatSheet();
    for (const m of def.stats!) sheet.add({ ...m, source: 'manthinketh' });
    const changes = def.stats!.map(({ stat }) => ({ stat, from: BASE_STATS[stat], to: sheet.get(stat) }));
    const banner = practiceBannerHtml(def, tx, changes, [], 'keyboard');
    expect([...banner.matchAll(/<\/svg> ([^<]+)<\/i>/g)].map(m => m[1])).toEqual(values);
    const detail = practiceDetailHtml(def, tx, practiceTeaching(def));
    expect([...detail.matchAll(/<b>([^<]+)<\/b>/g)].map(m => m[1])).toEqual(percents);
    expect(tx.effect).not.toContain('×');
  });
});

describe('Let It Flow bilingual copy', () => {
  it.each([
    ['es', ["Dejar que fluya","Cuando dejamos de forzar las cosas, cada movimiento encuentra su ritmo","Deja de forzar lo que no toca. Deja de intentar ser quien no eres. Relájate y disfruta de lo que está ocurriendo. Solo así podrás desatar el verdadero potencial de todo tu ser","Velocidad de movimiento +30 %. Altura de salto +15 %."]],
    ['en', ["Let It Flow","When we stop forcing things, every movement finds its rhythm.","Stop forcing what isn’t called for. Stop trying to be someone you’re not. Relax and enjoy what’s happening. Only then can you unlock your full potential.","Movement speed +30%. Jump height +15%."]],
  ] as const)('shows name, short line, teaching and effect in %s', (locale, [name, line, teaching, effect]) => {
    setLocale(locale);
    const def = ITEM_BY_ID.get('flow')!;
    const tx = itemText(def), lesson = practiceTeaching(def);
    expect(tx).toMatchObject({ name, description: line, effect });
    expect(lesson).toEqual({ quote: line, lesson: teaching });
    expect(practiceBannerHtml(def, tx, [], [], 'keyboard')).toContain(line);
    expect(practiceDetailHtml(def, tx, lesson)).toContain(teaching);
    expect(tx.inspiredBy).toBeUndefined();
  });
});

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


describe('practice card jump dismissal copy (#1108)', () => {
  it.each([['en', 'press space', 'Enter'], ['es', 'pulsa espacio', 'Intro']])(
    'names the jump key in %s', (lang, phrase, oldKey) => {
      setLocale(lang);
      const def = ITEM_BY_ID.get('acceptance')!;
      const card = practiceBannerHtml(def, itemText(def), [], [], 'keyboard');
      expect(card).toContain(phrase);
      expect(card).not.toContain(oldKey);
    },
  );
});


describe('Stay Calm bilingual copy', () => {
  it.each([
    ['es', ["No perder la calma","Cuando todo arde alrededor, no tienes por qué arder tú también","Cuando todo se acelera a tu alrededor, no tienes que responder a la misma velocidad. Haz una pausa, respira y pregúntate qué merece tu atención ahora. No perder la calma es no dejarte arrastrar por la intensidad de lo que está ocurriendo","El fuego nunca te hace daño. Estar en el fuego cura un cuarto de corazón cada 3 segundos (hasta 1 corazón por sala). La lava sigue quemando."]],
    ['en', ["Stay Calm","When everything around you is burning, you don’t have to burn with it.","When everything around you speeds up, you don’t have to respond at the same pace. Pause, breathe, and ask yourself what deserves your attention right now. Staying calm means not getting swept up in the intensity of what’s happening.","Fire never hurts you. Standing in fire heals a quarter heart every 3 seconds (up to 1 heart per room). Lava still burns."]],
  ] as const)('shows name, short line, teaching and effect in %s', (locale, [name, line, teaching, effect]) => {
    setLocale(locale);
    const def = ITEM_BY_ID.get('firewalking')!;
    const tx = itemText(def), lesson = practiceTeaching(def);
    expect(tx).toMatchObject({ name, description: line, effect });
    expect(lesson).toEqual({ quote: line, lesson: teaching });
    expect(practiceBannerHtml(def, tx, [], [], 'keyboard')).toContain(line);
    expect(practiceDetailHtml(def, tx, lesson)).toContain(teaching);
    expect(tx.inspiredBy).toBeUndefined();
  });
});

describe('practice pickup reading time', () => {
  it('scales with the text and stays between six and ten seconds', () => {
    expect(practiceBannerMillis(0)).toBe(6000);
    expect(practiceBannerMillis(200)).toBe(8000);
    expect(practiceBannerMillis(400)).toBe(10000);
    expect(practiceBannerMillis(1000)).toBe(10000);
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
      if (text.inspiredBy) expect(card).not.toContain(text.inspiredBy);
    }
    expect(pause).toContain(teaching.lesson);
    expect(def.stats).toEqual([{ stat: 'maxHearts', layer: 'add', value: 1 }]);
    const other = ITEM_BY_ID.get('affirmation')!;
    const otherText = itemText(other);
    if (otherText.inspiredBy) expect(practiceDetailHtml(other, otherText, practiceTeaching(other))).toContain(otherText.inspiredBy);
  });
});

describe('optional credit', () => {
  it('hides absent or empty credits but retains an explicitly provided credit', () => {
    const def = ITEM_BY_ID.get('affirmation')!;
    const words = itemText(def), teaching = practiceTeaching(def);
    for (const credit of [undefined, '']) {
      const text = { ...words, inspiredBy: credit };
      expect(practiceDetailHtml(def, text, teaching)).not.toContain('Inspired by');
      expect(practiceBannerHtml(def, text, [], [], 'keyboard')).not.toContain('Inspired by');
    }
    expect(practiceDetailHtml(def, { ...words, inspiredBy: 'Known source' }, teaching)).toContain('Known source');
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

describe('practice card closed by a key or button (#865)', () => {
  type Listener = (e: Record<string, unknown>) => void;

  /** An Input on fake globals (carried-game.test.ts builds one the same way); the test fires its events itself. */
  function fakeInput() {
    const win = new Map<string, Listener[]>(), doc = new Map<string, Listener[]>();
    const on = (map: Map<string, Listener[]>) => (type: string, fn: Listener) => { map.set(type, [...(map.get(type) ?? []), fn]); };
    vi.stubGlobal('addEventListener', on(win));
    vi.stubGlobal('document', { addEventListener: on(doc), pointerLockElement: null });
    vi.stubGlobal('matchMedia', undefined);
    const inp = new Input({ requestPointerLock() {} } as unknown as HTMLElement);
    const fire = (map: Map<string, Listener[]>, type: string, e: Record<string, unknown>) => map.get(type)?.forEach(fn => fn({ preventDefault() {}, ...e }));
    return {
      inp,
      key: (code: string, repeat = false) => fire(win, 'keydown', { code, repeat }),
      keyUp: (code: string) => fire(win, 'keyup', { code }),
      mouseDown: () => { inp.engaged = true; fire(doc, 'mousedown', { button: 0, target: {} }); },
    };
  }

  /** A standard gamepad with the given buttons held (the browser's index order). */
  function pad(held: number[]) {
    const buttons = Array.from({ length: 17 }, (_, i) => ({ pressed: held.includes(i), value: held.includes(i) ? 1 : 0 }));
    vi.stubGlobal('navigator', { getGamepads: () => [{ connected: true, mapping: 'standard', index: 0, buttons, axes: [0, 0, 0, 0] }] });
  }

  afterEach(() => vi.unstubAllGlobals());

  it('only closes after three distinct movement presses and resets on reopen', () => {
    const { inp, key, keyUp } = fakeInput();
    inp.practiceCardOpen = true;
    for (let n = 1; n <= 3; n++) {
      key('KeyW'); inp.endFrame(); keyUp('KeyW');
      expect(inp.closesPractice, `press ${n}`).toBe(n === 3); inp.endFrame();
    }
    inp.practiceCardOpen = false; inp.practiceCardOpen = true;
    key('ArrowLeft'); inp.endFrame(); keyUp('ArrowLeft');
    expect(inp.closesPractice).toBe(false);
  });

  it('ignores Enter and preserves deliberate jump or Escape', () => {
    const { inp, key, keyUp } = fakeInput();
    inp.practiceCardOpen = true;
    for (const code of ['KeyQ', 'Enter', 'Digit3']) {
      key(code); inp.endFrame(); keyUp(code);
      expect(inp.closesPractice, code).toBe(false); inp.endFrame();
    }
    key('Space'); inp.endFrame(); keyUp('Space');
    expect(inp.closesPractice).toBe(true);
  });

  it('does not immediately dismiss when the same-frame jump input opens the card', () => {
    const { inp, key, keyUp } = fakeInput();
    key('Space');
    inp.practiceCardOpen = true;
    expect(inp.closesPractice).toBe(false);
    inp.endFrame();
    inp.poll(1 / 60);
    keyUp('Space');
    expect(inp.closesPractice).toBe(false);
  });

  it('a key held from before the card opened does not close it, even when released while it is open', () => {
    const { inp, key, keyUp } = fakeInput();
    for (const code of ['KeyQ', 'KeyW', 'ArrowLeft']) {
      key(code);
      inp.endFrame();
      inp.practiceCardOpen = true;
      inp.poll(1 / 60);
      inp.endFrame();
      keyUp(code);
      expect(inp.closesPractice, code).toBe(false);
      inp.endFrame();
      inp.practiceCardOpen = false;
    }
  });

  it('a key pressed while open and still held does not close the card until it is released', () => {
    const { inp, key, keyUp } = fakeInput();
    inp.practiceCardOpen = true;
    key('Space');
    expect(inp.closesPractice).toBe(false);
    inp.endFrame();
    inp.poll(1 / 60);
    expect(inp.closesPractice).toBe(false);
    inp.endFrame();
    keyUp('Space');
    expect(inp.closesPractice).toBe(true);
  });

  it('a repeat while the key is held does not close the card; its release does', () => {
    const { inp, key, keyUp } = fakeInput();
    inp.practiceCardOpen = true;
    key('KeyW');
    inp.endFrame();
    key('KeyW', true);
    expect(inp.closesPractice).toBe(false);
    inp.endFrame();
    key('KeyW', true);
    expect(inp.closesPractice).toBe(false);
    inp.endFrame();
    keyUp('KeyW');
    expect(inp.closesPractice).toBe(false);
  });

  it('a press made while the card is closed never closes a card opened later', () => {
    const { inp, key, keyUp } = fakeInput();
    key('KeyE');
    inp.endFrame();
    inp.practiceCardOpen = true;
    inp.poll(1 / 60);
    keyUp('KeyE');
    expect(inp.closesPractice).toBe(false);
  });

  it('the key that closes the card moves nothing on its release frame, and the same key moves on the next frame', () => {
    const { inp, key, keyUp } = fakeInput();
    inp.practiceCardOpen = true;
    for (let n = 0; n < 2; n++) { key('KeyW'); inp.endFrame(); keyUp('KeyW'); inp.endFrame(); }
    key('KeyW');
    inp.endFrame();
    keyUp('KeyW');
    expect(inp.closesPractice).toBe(true);
    expect(inp.move.y, 'release frame').toBe(0);
    // the same frame the key is pressed again: still no movement that frame
    key('KeyW');
    expect(inp.move.y, 'frame of the closing press').toBe(0);
    inp.endFrame();
    // the card has closed: the key that is held moves the player on the next frame
    inp.practiceCardOpen = false;
    inp.poll(1 / 60);
    expect(inp.move.y, 'next frame').toBe(1);
  });

  it('a move key still moves the player while the card is open, one held from before opening too', () => {
    const { inp, key, keyUp } = fakeInput();
    key('KeyS');
    inp.endFrame();
    inp.practiceCardOpen = true;
    inp.poll(1 / 60);
    expect(inp.move.y, 'held from before').toBe(-1);
    keyUp('KeyS');
    expect(inp.closesPractice, 'held from before, released').toBe(false);
    inp.endFrame();
    key('KeyW');
    inp.poll(1 / 60);
    expect(inp.move.y, 'pressed while open').toBe(1);
  });

  it('a mouse press is not read as a key or pad press: the release closes the card (#552)', () => {
    const { inp, mouseDown } = fakeInput();
    mouseDown();
    expect(inp.hit('cast')).toBe(true);
    expect(inp.closesPractice).toBe(false);
  });

  it('the key press that closes the card fires none of the actions bound to it, until it is up', () => {
    const { inp, key, keyUp } = fakeInput();
    inp.practiceCardOpen = true;
    key('Space');
    inp.endFrame();
    keyUp('Space');
    expect(inp.closesPractice).toBe(true);
    inp.suppressPressedInputs();
    expect(inp.hit('jump')).toBe(false);
    expect(inp.held('jump')).toBe(false);
    inp.endFrame();
    inp.practiceCardOpen = false;
    inp.poll(1 / 60);
    key('Space');
    expect(inp.hit('jump')).toBe(true);
  });

  it('a gamepad confirm button closes the card when it goes down, and a held one does not', () => {
    const { inp } = fakeInput();
    inp.practiceCardOpen = true;
    pad([PAD.B]);
    inp.poll(1 / 60);
    expect(inp.closesPractice).toBe(true);
    inp.endFrame();
    inp.poll(1 / 60);
    expect(inp.closesPractice).toBe(false);
  });

  it('counts separate D-pad presses, not held frames', () => {
    const { inp } = fakeInput();
    inp.practiceCardOpen = true;
    for (let n = 1; n <= 3; n++) {
      pad([PAD.UP]); inp.poll(1 / 60);
      expect(inp.closesPractice, `press ${n}`).toBe(n === 3); inp.endFrame();
      pad([PAD.UP]); inp.poll(1 / 60);
      expect(inp.closesPractice, `held ${n}`).toBe(false); inp.endFrame();
      pad([]); inp.poll(1 / 60); inp.endFrame();
    }
  });

  it('a gamepad press that closes the card fires none of its actions either', () => {
    const { inp } = fakeInput();
    inp.practiceCardOpen = true;
    pad([PAD.A]);
    inp.poll(1 / 60);
    expect(inp.closesPractice).toBe(true);
    inp.suppressPressedInputs();
    expect(inp.held('jump')).toBe(false);
    expect(inp.hit('confirm')).toBe(false);
  });

  it('while the card is open, the C key and a stick click toggle nothing', () => {
    const { inp, key, keyUp } = fakeInput();
    inp.practiceCardOpen = true;
    key('KeyC');
    expect(inp.crouchSwitchPressed()).toBe(false);
    inp.endFrame();
    keyUp('KeyC');
    inp.practiceCardOpen = false;
    key('KeyC');
    expect(inp.crouchSwitchPressed()).toBe(true);
  });

  it('a stick click that closes the card does not latch the run', () => {
    const { inp } = fakeInput();
    inp.practiceCardOpen = true;
    pad([PAD.LS]);
    inp.poll(1 / 60);
    inp.endFrame();
    pad([]);
    inp.poll(1 / 60);
    expect(inp.held('run')).toBe(false);
  });
});

describe('reviewed practice copy (#974)', () => {
  for (const id of ['apprenticeship', 'art-of-nourishment', 'arttherapy', 'balasana']) {
    it(`renders the same pickup and pause quote for ${id} in both languages`, () => {
      const def = ITEM_BY_ID.get(id)!;
      for (const lang of ['en', 'es'] as const) {
        setLocale(lang);
        const words = itemText(def);
        const teaching = practiceTeaching(def);
        expect(words.description).toBe(teaching.quote);
        expect(practiceBannerHtml(def, words, [], [], 'keyboard')).toContain(teaching.quote);
        expect(practiceDetailHtml(def, words, teaching)).toContain(teaching.quote);
      }
    });
  }
});

describe('reviewed practice cards (#1101)', () => {
  it.each([
    ['es', 'deepfocus', 'Atención plena'],
    ['en', 'deepfocus', 'Mindful Focus'],
    ['es', 'dialectic', 'Sumar fuerzas'],
    ['en', 'dialectic', 'Join Forces'],
  ] as const)('shows the same short line in pickup and pause (%s / %s)', (language, id, name) => {
    setLocale(language);
    const def = ITEM_BY_ID.get(id)!;
    const tx = itemText(def), lesson = practiceTeaching(def);
    expect(tx.name).toBe(name);
    expect(tx.description).toBe(lesson.quote);
    expect(practiceBannerHtml(def, tx, [], [], 'keyboard')).toContain(lesson.quote);
    expect(practiceDetailHtml(def, tx, lesson)).toContain(lesson.quote);
  });

  it('shows the approved Macerar line on pickup and pause and teaching in practice details', () => {
    setLocale('es');
    const def = ITEM_BY_ID.get('distillation')!;
    const tx = itemText(def), lesson = practiceTeaching(def);
    expect(tx.name).toBe('Macerar');
    expect(tx.description).toBe('Con tiempo y paciencia, todas las cosas desprenden su esencia');
    expect(lesson.quote).toBe(tx.description);
    expect(practiceBannerHtml(def, tx, [], [], 'keyboard')).toContain(lesson.quote);
    expect(practiceDetailHtml(def, tx, lesson)).toContain(lesson.quote);
    expect(lesson.lesson).toBe('No puedes acelerar el tiempo que necesita una planta para florecer. Entender los ritmos es aceptar que cada cosa necesita su tiempo');
    expect(practiceDetailHtml(def, tx, lesson)).toContain(lesson.lesson);
  });
});

describe('Walk at Your Own Pace bilingual copy', () => {
  it('describes the actual ShiftLeft binding without changing the controls', () => {
    expect(BINDING.run.keyboard.keys).toContain('ShiftLeft');
    expect(BINDING.run.keyboard.keys).not.toContain('ControlLeft');
  });
  it.each([
    ['es', ["Caminar a tu propio ritmo","Descubre tu propio ritmo y camina a tu paso, no al de los demás","En el Camino de Santiago, intentar seguir el ritmo de los demás puede agotarte o acabar en una lesión. Encuentra un paso que puedas sostener y respétalo, aunque otros vayan más deprisa. No se trata de llegar primero, sino de llegar hasta el final","Mantén pulsada Mayús izquierda para moverte más rápido (L3 con mando, o empuja el stick hasta su borde en móvil)."]],
    ['en', ["Walk at Your Own Pace","Find your own rhythm and walk at your pace, not someone else’s.","On the Camino de Santiago, trying to keep up with others can leave you exhausted or injured. Find a pace you can sustain and stick to it, even when others walk faster. The point isn’t to get there first. It’s to make it all the way.","Hold Left Shift to move faster (L3 on a controller, or push the stick to its edge on mobile)."]],
  ] as const)('uses the approved name, phrase, teaching and effect in %s', (locale, [name, line, teaching, effect]) => {
    setLocale(locale);
    const def = ITEM_BY_ID.get('fartlek')!;
    const tx = itemText(def), lesson = practiceTeaching(def);
    expect(tx).toMatchObject({ name, description: line, effect });
    expect(lesson).toEqual({ quote: line, lesson: teaching });
    expect(practiceBannerHtml(def, tx, [], [], 'keyboard')).toContain(line);
    expect(practiceDetailHtml(def, tx, lesson)).toContain(teaching);
    expect(tx.inspiredBy).toBeUndefined();
  });
});

describe('Doble Impulso', () => {
  it.each([
    ['es', {"name":"Doble Impulso","line":"El aire no parecía un lugar en el que apoyarse hasta que alguien lo hizo por primera vez","lesson":"Hay cosas que parecen imposibles hasta que alguien las hace por primera vez. Y en ese instante dejan de serlo. Muchas cosas que hoy hacemos sin pensarlo empezaron así. Lo que hoy nos parece imposible quizá solo esté esperando a que alguien lo intente de otra manera","effect":"Puedes dar un salto extra en el aire, el doble de alto que el primero"}],
    ['en', {"name":"Double Lift","line":"The air didn’t seem like something you could push off from until someone did it for the first time.","lesson":"Some things seem impossible until someone does them for the first time. In that instant, they stop being impossible. Many things we do without a second thought today started that way. What seems impossible now may just be waiting for someone to try it differently.","effect":"You can jump once more in midair, twice as high as your first jump."}],
  ] as const)('shows exact Doble Impulso copy on pickup and pause in %s', (locale, words) => {
    setLocale(locale);
    const def = ITEM_BY_ID.get('double-jump')!;
    const tx = itemText(def), lesson = practiceTeaching(def);
    expect(tx).toMatchObject({ name: words.name, description: words.line, effect: words.effect });
    expect(lesson).toEqual({ quote: words.line, lesson: words.lesson });
    const pickup = practiceBannerHtml(def, tx, [], [], 'keyboard');
    const pause = practiceDetailHtml(def, tx, lesson);
    for (const html of [pickup, pause]) {
      expect(html).toContain(words.name);
      expect(html).toContain(words.line);
      expect(html).toContain(words.effect);
    }
    expect(pause).toContain(words.lesson);
  });
});


describe('Compulsive Shopping bilingual copy', () => {
  it.each([
    ['en', {"name":"Compulsive Shopping","line":"The thrill of buying fades once you pay; what you grow within goes with you on your way.","lesson":"Sometimes you shop to soothe anxiety or to feel a little happier. The thrill of buying soon fades, and the thing you wanted so much can end up gathering dust. When you feel like buying something, pause and ask yourself: “Do I want this, or do I want the feeling I hope buying it will give me?” If you’re looking to feel better, think about how you could spend that time and money on growing instead, like learning something new, picking up a hobby again, or travelling."}],
    ['es', {"name":"Comprar compulsivamente","line":"El gusto de comprar se acaba al pagar; lo que cultivas en ti te acompaña al andar.","lesson":"A veces compras para calmar la ansiedad o para sentirte un poco más feliz. El gusto de comprar pasa pronto, y lo que tanto querías puede acabar cogiendo polvo. Cuando te entren ganas de comprar algo, haz una pausa y pregúntate: “¿Quiero esto o lo que espero sentir al comprarlo?”. Si lo que buscas es sentirte mejor, piensa en qué podrías invertir ese tiempo y ese dinero para crecer, como aprender algo, retomar una afición o viajar."}],
  ] as const)('shows the corresponding pickup, pause and teaching text in %s', (locale, words) => {
    setLocale(locale);
    const def = ITEM_BY_ID.get('consumerism')!;
    const tx = itemText(def), lesson = practiceTeaching(def);
    expect(tx.name).toBe(words.name);
    expect(tx.description).toBe(words.line);
    expect(lesson).toEqual({ quote: words.line, lesson: words.lesson });
    const pickup = practiceBannerHtml(def, tx, [], [], 'keyboard');
    const pause = practiceDetailHtml(def, tx, lesson);
    for (const html of [pickup, pause]) {
      expect(html).toContain(words.name);
      expect(html).toContain(words.line);
    }
    expect(pause).toContain(words.lesson);
  });
});

describe('reviewed practice phrases and teaching', () => {
  it.each([
    ['en', 'drinking', ["Drinking Alcohol","A wavering horizon is hard to follow.","Alcohol can make it easier for a while to talk, dance, or stop thinking about what’s bothering you. But the relief passes, what was underneath is still there, and your body pays a price too. Ask yourself what you’re looking for in that drink: there may be another way to loosen up or feel at ease."]],
    ['es', 'drinking', ["Beber alcohol","Cuesta seguir un horizonte que se tambalea.","El alcohol puede hacer que por un rato resulte más fácil hablar, bailar o dejar de pensar en lo que te preocupa. Pero el alivio pasa, lo que había debajo sigue ahí, y el cuerpo también paga el precio. Pregúntate qué buscas en esa copa: quizá haya otra forma de soltarte o sentirte a gusto"]],
    ['en', 'drlauncher', ["Preserving Knowledge","What we know stays alive when we share it and let others put it to the test.","Preserving knowledge isn’t about keeping answers in a drawer. It means passing on what we’ve found and showing others how we found it. Then they don’t have to start from scratch: they can pick up where we left off and go further in less time."]],
    ['es', 'drlauncher', ["Conservar el saber","Lo que sabemos sigue vivo cuando lo compartimos y dejamos que otros lo pongan a prueba","Conservar el saber no es guardar respuestas en un cajón. Es pasar a otros lo que hemos descubierto y contarles cómo llegamos a saberlo. Así no tienen que empezar de cero: pueden retomar el trabajo donde lo dejamos y llegar más lejos en menos tiempo"]],
    ['en', 'dualprocess', ["Contemplating Polarity","A pendulum doesn’t swing back all at once. Give it time and you’ll see it swing the other way.","Polarity is the relationship between two extremes: light and dark, heat and cold, activity and rest. The universe is always moving: what leans one way today may lean the other way in time. Notice how day turns slowly into night. To contemplate polarity is to watch that back and forth, a cosmic dance."]],
    ['es', 'dualprocess', ["Contemplar la polaridad","El péndulo no vuelve de golpe. Dale tiempo y lo verás ir hacia el otro lado","La polaridad es la relación entre dos extremos: la luz y la oscuridad, el calor y el frío, la actividad y el descanso. El universo está en movimiento: lo que hoy se inclina hacia un lado, con el tiempo puede inclinarse hacia el otro. Fíjate en cómo el día se vuelve noche poco a poco. Contemplar la polaridad es observar ese vaivén, que es una danza cósmica"]],
    ['en', 'exposure', ["Step Outside Your Comfort Zone","Our horizons widen when we dare to try something new.","Try something you’re curious about that you would usually avoid: take another route, start a conversation, or do something you’re not good at yet. That first step doesn’t have to go well. It’s enough if it shows you something you couldn’t see from where you stood."]],
    ['es', 'exposure', ["Salir de tu zona de confort","Los horizontes se expanden al atrevernos a probar cosas nuevas","Prueba algo que te dé curiosidad y que normalmente evitarías: tomar otro camino, empezar una conversación o hacer algo en lo que todavía no eres bueno. Ese primer paso no tiene por qué salir bien; basta con que te muestre algo que desde donde estabas no podías ver"]],
    ['en', 'eyecontact', ["Look into Someone’s Eyes","Sometimes it takes looking someone in the eye to see ourselves.","When someone is telling you something, listen without rehearsing your reply. Give yourself time to hear how they feel and to notice how you feel. Sometimes, when you look the person in front of you in the eye, you discover something about yourself too."]],
    ['es', 'eyecontact', ["Mirada a los ojos","A veces hace falta mirar a alguien a los ojos para poder vernos a nosotr@s mism@s","Cuando alguien te esté contando algo, escucha sin preparar tu respuesta. Date tiempo para escuchar cómo se siente esa persona y para notar cómo te sientes tú. A veces, al mirar a los ojos a quien tienes delante, también descubres algo de ti"]],
  ] as const)('uses the exact approved copy in %s / %s', (locale, id, [name, line, teaching]) => {
    setLocale(locale);
    const def = ITEM_BY_ID.get(id)!;
    const tx = itemText(def), lesson = practiceTeaching(def);
    expect(tx.name).toBe(name);
    expect(tx.description).toBe(line);
    expect(lesson).toEqual({ quote: line, lesson: teaching });
    const pickup = practiceBannerHtml(def, tx, [], [], 'keyboard');
    const pause = practiceDetailHtml(def, tx, lesson);
    expect(pickup).toContain(line);
    expect(pause).toContain(line);
    expect(pause).toContain(teaching);
    expect(tx.inspiredBy).toBeUndefined();
  });
});

it.each(['en', 'es'])('no practice explains its copies in its effect text (#950, owner; %s)', lang => {
  setLocale(lang);
  // Affirmation copies blocks and Respecting the Unexpected copies resources, not copies of the practice.
  const copies = ITEMS.filter(d => d.id !== 'affirmation' && d.id !== 'serendipity' && /\bcop(y|ies)\b|\bcopias?\b|\bstacks?\b|\bacumula/i.test(itemText(d).effect));
  expect(copies.map(d => d.id)).toEqual([]);
});

describe('the held copies on a practice card (#950)', () => {
  const def = (id: string) => ITEM_BY_ID.get(id)!;
  /** The states the pause menu gives the card for `n` copies held of a practice. */
  const holding = (id: string, n: number) => {
    const inv = new Inventory(ITEM_BY_ID, [], new StatSheet(), () => new EventBus<GameEvents>(), () => ({}) as HostApi);
    for (let i = 0; i < n; i++) inv.gain(id);
    return stopCounts(n).map(copies => ({ copies, stats: inv.statsWithCopies(id, copies)! }));
  };
  const card = (id: string, n?: number) => practiceDetailHtml(def(id), itemText(def(id)), practiceTeaching(def(id)), [], undefined, n === undefined ? undefined : holding(id, n));
  const title = (html: string) => /class="d-name">([^<]*)</.exec(html)![1];

  it('counts down from the held copies to none, and keeps a long pile short', () => {
    expect([0, 1, 2, 3, 7].map(stopCounts)).toEqual([[0], [1, 0], [2, 1, 0], [3, 2, 1, 0], [7, 6, 5, 0]]);
  });

  it('names the count only from two copies on', () => {
    const name = itemText(def('mindset')).name;
    expect([1, 2, 3].map(n => title(card('mindset', n)))).toEqual([name, `${name} ×2`, `${name} ×3`]);
    expect(title(card('mindset'))).toBe(name);
  });

  it('with one copy, or none held as in the book, adds nothing to the card', () => {
    for (const id of ['fartlek', 'mindset', 'prometheus', 'double-jump']) {
      expect(card(id, 1)).toBe(card(id));
      expect(card(id)).not.toContain('fx-step');
    }
  });

  it('with two or more copies steps down from what is held, and never past it', () => {
    const run = (n: number) => practiceStatSteps(holding('fartlek', n)).find(r => r.stat === 'run')!.steps.map(s => s.value);
    expect(run(2)).toEqual([1.6, 1.4, BASE_STATS.run]);
    expect(run(3)).toEqual([1.8, 1.6, 1.4, BASE_STATS.run]);
    expect(card('fartlek', 2)).toContain('2 copies → 1 copy → Without it');
    expect(card('fartlek', 2)).not.toContain('3 copies');
    const [jump] = practiceStatSteps(holding('mindset', 2)).filter(r => r.stat === 'jump');
    [2.4, 1.7, 1].forEach((factor, i) => expect(jump!.steps[i]!.value).toBeCloseTo(BASE_STATS.jump * factor));
  });

  it('Stolen Fire works through hooks: two copies count in its title and change no stat', () => {
    const html = card('prometheus', 2);
    expect(title(html)).toContain('×2');
    expect(html).not.toContain('fx-step');
    expect(html).toContain('Changes no stat.');
  });

  it('draws each stat once, with its symbol and the states it is given', () => {
    const states = [{ copies: 2, stats: { ...BASE_STATS, jump: 3, reach: 6 } }, { copies: 1, stats: { ...BASE_STATS, jump: 2, reach: 4 } }];
    const html = practiceDetailHtml(def('mindset'), itemText(def('mindset')), practiceTeaching(def('mindset')), [], undefined, states);
    for (const [stat, from, to] of [['jump', 3, 2], ['reach', 6, 4]] as [StatName, number, number][]) { // reach: a synergy's
      const row = html.split('<li').filter(li => li.includes(`data-stat="${stat}"`));
      expect(row).toHaveLength(1);
      expect(row[0]).toContain(`<strong>${fmtStat(stat, from)}</strong>`);
      expect(row[0]).toContain(`<strong>${fmtStat(stat, to)}</strong>`);
    }
  });
});

describe('what each held copy gives (#1482)', () => {
  const gains = (id: string, n: number) => {
    const def = ITEM_BY_ID.get(id)!;
    const sheet = new StatSheet();
    const inv = new Inventory(ITEM_BY_ID, [], sheet, () => new EventBus<GameEvents>(), () => ({ stats: () => sheet.all, heal() {}, collect() {}, playerFeet: () => ({ x: 0, y: 0, z: 0 }), setCheckpoint() {} }) as unknown as HostApi);
    for (let i = 0; i < n; i++) inv.gain(id);
    return Array.from({ length: n - 1 }, (_, i) => copyGain(def, itemText(def), i + 2, inv.statsWithCopies(id, i + 1), inv.statsWithCopies(id, i + 2)));
  };
  const texts = (id: string, n: number) => gains(id, n).map(g => g.text);

  it('every stackable practice says what its next copies give, in both languages', () => {
    for (const lang of ['en', 'es']) {
      setLocale(lang);
      for (const d of ITEMS.filter(isStackable)) {
        for (const text of texts(d.id, Math.min(4, copyLimit(d)))) {
          expect(text.trim(), d.id).not.toBe('');
          expect(text, d.id).not.toMatch(/undefined|NaN|\{/);
        }
      }
    }
  });

  it('every practice that stacks gains something from its second copy (#1499)', () => {
    setLocale('en');
    const none = ITEMS.filter(isStackable).filter(d => texts(d.id, 2)[0] === t('inv.copyNothing')).map(d => d.id);
    expect(none).toEqual([]);
  });

  it.each(['kaizen', 'arttherapy', 'occamsrazor', 'rapport', 'thoughtstopping', 'drlauncher', 'shield', 'ruleofthree', 'walk-slow', 'prescience'])('%s is held at most once, also when a run saved more copies (#1499)', id => {
    const d = ITEM_BY_ID.get(id)!;
    expect([isStackable(d), copyLimit(d), isDuplicable(d)]).toEqual([false, 1, false]);
    const inv = new Inventory(ITEM_BY_ID, [], new StatSheet(), () => new EventBus<GameEvents>(), () => ({}) as HostApi);
    inv.restore([id, id, id], true);
    expect(inv.copyCount(id)).toBe(1);
    expect(inv.gain(id)).toBeNull();
    const pools = new ItemPools(ITEMS);
    pools.reconcileHeld(inv.items.map(i => i.def));
    expect(pools.isTaken(id)).toBe(true);
  });

  it('joins the written paragraph with the stats the copy adds', () => {
    setLocale('es');
    expect(texts('boltfromtheblue', 2)).toEqual(['2 rayos más por bomba, y cada rayo gana 2 de fuerza.']);
    expect(texts('stoic', 3)).toEqual(['Fuerza +2 · Excavación +2 · Tamaño +25 %.', 'Fuerza +2 · Excavación +2 · Tamaño +12,5 %.']);
    expect(texts('forgiveness', 2)[0]).toContain('Todas tus estadísticas +7 %');
    expect(texts('fartlek', 2)).toEqual(['Correr ×1,6.']);
    expect(texts('chunking', 2)).toEqual(['Los trozos vuelven a dividirse en dos una vez más al impactar. Carga +1 bloque.']);
  });

  it('says when a stat reaches its maximum and when it was already there', () => {
    setLocale('en');
    expect(texts('stretch', 4)).toEqual(['Magnet reach +3 blocks.', 'Magnet reach +3 blocks (reaches the maximum).', 'Magnet reach: already at its maximum.']);
  });

  it('draws the base and one paragraph per extra copy in the inventory, and only the new one on pickup', () => {
    setLocale('en');
    const def = ITEM_BY_ID.get('mindset')!, words = itemText(def), all = gains('mindset', 3);
    const detail = practiceDetailHtml(def, words, practiceTeaching(def), [], () => '', [], all);
    expect(detail.match(/copy-gain/g)).toHaveLength(2);
    expect(detail).toContain(`<b class="copy-n">On its own:</b> ${words.effect}`);
    const banner = practiceBannerHtml(def, words, [], [], 'keyboard', all.slice(-1));
    expect(banner.match(/copy-gain/g)).toHaveLength(1);
    expect(banner).toContain('<b class="copy-n">Copy 3:</b> Jump +70%.');
    expect(practiceBannerHtml(def, words, [], [], 'keyboard')).not.toContain('On its own');
  });
});
