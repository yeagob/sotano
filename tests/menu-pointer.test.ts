// #356: on the keyboard and mouse, pointer lock is taken only for play. A press inside a menu (the pause card, the menu
// panel and the screen: #overlay, marked data-menu) never captures the mouse, so the pointer stays visible and every
// control gets its click the first time. The node test environment has no DOM: the window and document are stubbed with
// just what Input touches, and elements are small objects with a parent chain and closest().
import { readFileSync } from 'node:fs';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { backdropBacksOut, backdropClosesScreen, backdropResumes, hoverRedraws } from '../src/game/menu-pointer';

type Handler = (e: unknown) => void;
const winH = new Map<string, Handler[]>();
const docH = new Map<string, Handler[]>();
const on = (m: Map<string, Handler[]>) => (type: string, fn: Handler) => { m.set(type, [...(m.get(type) ?? []), fn]); };
const fire = (m: Map<string, Handler[]>, type: string, e: unknown = {}) => { for (const fn of m.get(type) ?? []) fn(e); };

const doc = {
  pointerLockElement: null as unknown,
  hidden: false,
  exits: 0,
  addEventListener: on(docH),
  exitPointerLock() { this.exits++; },
};
const g = globalThis as Record<string, unknown>;
g.addEventListener = on(winH);
g.document = doc;

/** A stand-in element: its attributes, its parent, and closest() for the one selector the code asks. */
interface El { attrs: Record<string, string>; parent: El | null; closest(sel: string): El | null }
function el(attrs: Record<string, string>, parent: El | null = null): El {
  return {
    attrs, parent,
    closest(sel: string) {
      const name = /^\[([\w-]+)\]$/.exec(sel)?.[1];
      for (let n: El | null = this; n; n = n.parent) if (name && name in n.attrs) return n;
      return null;
    },
  };
}

let requests = 0;
const canvas = { requestPointerLock() { requests++; } };
let InputClass: typeof import('../src/input/input').Input;
let capturesMouse: typeof import('../src/input/input').capturesMouse;

beforeAll(async () => {
  const mod = await import('../src/input/input');
  InputClass = mod.Input; capturesMouse = mod.capturesMouse;
});

// the menu panel as index.html lays it out: one control per section
const overlay = el({ id: 'overlay', 'data-menu': '' });
const card = el({ class: 'card' }, overlay);
const tabs = el({ class: 'tabs' }, card);
const actions = el({ class: 'actions' }, card);
const lang = el({ id: 'lang' }, actions);
const graphics = el({ id: 'graphics' }, actions);
const completion = el({ id: 'completion' }, actions);
const inventory = el({ id: 'inventory' }, card);
const footer = el({ class: 'credits' }, card);
const CONTROLS: [string, El][] = [
  ['tab Practices', el({ 'data-act': 'tab-items' }, tabs)],
  ['tab Star map', el({ 'data-act': 'tab-map' }, tabs)],
  ['Click to play', el({ 'data-act': 'resume' }, actions)],
  ['New run', el({ 'data-act': 'restart', id: 'newrun' }, actions)],
  ['a language', el({ 'data-lang': 'es' }, lang)],
  ['field of view −', el({ 'data-act': 'fov-down' }, el({ class: 'row' }, graphics))],
  ['field of view bar', el({ id: 'fov' }, el({ class: 'row' }, graphics))],
  ['brightness −', el({ 'data-act': 'bright-down' }, el({ class: 'row' }, graphics))],
  ['brightness bar', el({ id: 'brightness' }, el({ class: 'row' }, graphics))],
  ['download the book', el({ 'data-act': 'book-download' }, completion)],
  ['the seed', el({ class: 'seed' }, actions)],
  ['a practice tile', el({ class: 'tile', 'data-id': 'item:0' }, inventory)],
  ['the repository link', el({ href: 'https://github.com/yeagob/sotano' }, footer)],
];

describe('pointer lock on the keyboard and mouse (#356)', () => {
  let input: InstanceType<typeof InputClass>;
  const lockNow = (locked: boolean) => { doc.pointerLockElement = locked ? canvas : null; fire(docH, 'pointerlockchange'); };
  const press = (target: unknown) => fire(docH, 'mousedown', { target, button: 0 });

  beforeEach(() => {
    winH.clear(); docH.clear(); requests = 0; doc.exits = 0; doc.pointerLockElement = null;
    input = new InputClass(canvas as unknown as HTMLElement);
  });

  it('a press on the game view captures the mouse, and play begins when the lock arrives', () => {
    press(canvas);
    expect(requests).toBe(1);
    lockNow(true);
    expect(input.locked).toBe(true);
    expect(input.playing).toBe(true);
  });

  it('Esc (the browser drops the lock) pauses; then no press in the pause card captures the mouse', () => {
    press(canvas); lockNow(true);
    lockNow(false);
    expect(input.playing).toBe(false);
    requests = 0;
    for (const [, c] of CONTROLS) press(c);
    press(card);
    expect(requests).toBe(0);
    expect(input.locked).toBe(false);
  });

  it('the screen opened in play releases the lock, and its presses never take it back', () => {
    press(canvas); lockNow(true);
    input.unlockFor();
    expect(doc.exits).toBe(1);
    lockNow(false);
    expect(input.engaged).toBe(true);
    requests = 0;
    for (const [, c] of CONTROLS) press(c);
    expect(requests).toBe(0);
  });

  it('the screen opened from the pause (no lock to release) keeps the pointer free too', () => {
    input.unlockFor();
    expect(input.engaged).toBe(false);
    press(CONTROLS.find(([n]) => n === 'a practice tile')![1]);
    expect(requests).toBe(0);
  });

  it('play starts from the menu by its own click: resume() asks for the lock', () => {
    press(CONTROLS.find(([n]) => n === 'Click to play')![1]);
    expect(requests).toBe(0);
    input.resume();
    expect(requests).toBe(1);
  });

  it('plays with mouse movement and buttons if the browser rejects pointer lock, and pauses on release', async () => {
    const denied = new InputClass({ requestPointerLock: () => Promise.reject(new Error('denied')) } as unknown as HTMLElement);
    denied.resume();
    await Promise.resolve();
    expect(denied.playing).toBe(true);
    fire(winH, 'mousemove', { movementX: 12, movementY: -5 });
    expect(denied.lookDX).toBe(12);
    fire(docH, 'mousedown', { target: canvas, button: 0 });
    expect(denied.mouse.has(0)).toBe(true);
    denied.release();
    expect(denied.playing).toBe(false);
  });

  it('does not resume after a rejected lock request if the player already paused', async () => {
    let reject!: (error: Error) => void;
    const denied = new InputClass({ requestPointerLock: () => new Promise<void>((_, fail) => { reject = fail; }) } as unknown as HTMLElement);
    denied.resume();
    denied.release();
    reject(new Error('denied'));
    await Promise.resolve();
    expect(denied.playing).toBe(false);
  });

  it('the pause from the pause key releases the lock', () => {
    press(canvas); lockNow(true);
    input.release();
    expect(doc.exits).toBe(1);
    lockNow(false);
    expect(input.playing).toBe(false);
  });

  it('capturesMouse: only outside data-menu', () => {
    expect(capturesMouse(null)).toBe(true);
    expect(capturesMouse(canvas as unknown as EventTarget)).toBe(true);
    expect(capturesMouse(el({ id: 'death' }) as unknown as EventTarget)).toBe(true);
    for (const [, c] of CONTROLS) expect(capturesMouse(c as unknown as EventTarget)).toBe(false);
  });
});

describe('every main menu control is inside the menu and does what its label says (#356)', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const game = readFileSync(new URL('../src/game/game.ts', import.meta.url), 'utf8');
  const start = html.indexOf('<div id="overlay"');
  const block = html.slice(start, html.indexOf('<div id="rotate"'));

  it('#overlay is marked data-menu, and holds every section of the panel', () => {
    expect(html.slice(start, html.indexOf('>', start))).toContain('data-menu');
    for (const id of ['class="tabs"', 'id="play"', 'id="newrun"', 'id="lang"', 'id="graphics"', 'id="completion"', 'id="seed"', 'id="codex"', 'class="credits"', 'id="inventory"', 'id="starmap"', 'id="recipebook"']) {
      expect(block, id).toContain(id);
    }
  });

  it('each data-act of the panel has its action in Game.act', () => {
    const acts = [...block.matchAll(/data-act="([\w-]+)"/g)].map(m => m[1]);
    expect(acts).toEqual(expect.arrayContaining(['tab-menu', 'tab-items', 'tab-map', 'tab-recipes', 'resume', 'restart', 'fov-down', 'fov-up']));
    for (const a of acts) expect(game, a).toContain(`act === '${a}'`);
    expect(game).toContain("act === 'book-download'");
  });

  it('a hover redraws the practices only when the highlight moves', () => {
    expect(hoverRedraws(null, 'item:0')).toBe(true);
    expect(hoverRedraws('item:0', 'item:1')).toBe(true);
    expect(hoverRedraws('item:1', 'item:1')).toBe(false);
  });

  it('a click or tap on the pause card backdrop starts play (mouse and touch), never on its scrollbar or with the screen open', () => {
    const base = { device: 'keyboard' as const, screenOpen: false, onBackdrop: true, offsetX: 10, clientWidth: 800 };
    expect(backdropResumes(base)).toBe(true);
    expect(backdropResumes({ ...base, device: 'touch' })).toBe(true);
    expect(backdropResumes({ ...base, onBackdrop: false })).toBe(false);
    expect(backdropResumes({ ...base, offsetX: 805 })).toBe(false);
    expect(backdropResumes({ ...base, screenOpen: true })).toBe(false);
    expect(backdropResumes({ ...base, device: 'touch', screenOpen: true })).toBe(false);
    expect(backdropResumes({ ...base, device: 'gamepad' })).toBe(false);
  });

  it('a tap inside the pause card does not resume (the card is not the backdrop), on mouse or touch', () => {
    for (const device of ['keyboard', 'touch'] as const) {
      expect(backdropResumes({ device, screenOpen: false, onBackdrop: false, offsetX: 10, clientWidth: 800 })).toBe(false);
    }
  });

  it('hud.ts resumes from the backdrop with the same Continue action (resume)', () => {
    const hudSource = readFileSync(new URL('../src/game/hud.ts', import.meta.url), 'utf8');
    expect(hudSource).toContain('backdropResumes({ device: activeDevice(), screenOpen: this.screenOpen');
    expect(hudSource).toContain("this.onAct?.('resume');");
  });
});

describe('a click outside an open screen tab closes the screen, as Back does (#844)', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const hud = readFileSync(new URL('../src/game/hud.ts', import.meta.url), 'utf8');
  // every tab of the screen except the menu tab: items is the Practices tab, then the star map, the recipes, nourishment
  // and the photos
  const tabs = [...html.matchAll(/data-tab="(\w+)"/g)].map(m => m[1]).filter(t => t !== 'menu');
  const outside = { screenTabShown: true, pressedOnBackdrop: true, onBackdrop: true, offsetX: 10, clientWidth: 800 };

  it('the screen has the tabs the issue names, and the test covers each of them', () => {
    expect(tabs).toEqual(expect.arrayContaining(['items', 'map', 'recipes', 'nourishment', 'photos']));
  });

  it('Practices (the items tab) closes on a click outside its card, on desktop and mobile alike', () => {
    expect(tabs).toContain('items');
    expect(backdropClosesScreen(outside)).toBe(true);
  });

  it.each(tabs)('%s: a click on the backdrop closes the screen', tab => {
    expect(backdropClosesScreen({ ...outside, screenTabShown: tab !== 'menu' })).toBe(true);
  });

  it('does not fire on the menu tab, on the card (a click inside the tab), on the scrollbar, or on a drag', () => {
    expect(backdropClosesScreen({ ...outside, screenTabShown: false })).toBe(false);
    expect(backdropClosesScreen({ ...outside, onBackdrop: false })).toBe(false);
    expect(backdropClosesScreen({ ...outside, offsetX: 805 })).toBe(false);
    // a drag that starts in the card and ends on the backdrop fires a click on the overlay: the press was not on the backdrop
    expect(backdropClosesScreen({ ...outside, pressedOnBackdrop: false })).toBe(false);
  });

  it('hud.ts closes the screen with the same action as Back, after the menu pages and before the pause card', () => {
    expect(hud).toContain('backdropClosesScreen({ screenTabShown: this.screenOpen && !this.menuShown');
    expect(hud).toContain('this.closeScreen(this.game);');
    expect(hud.indexOf('backdropBacksOut({')).toBeLessThan(hud.indexOf('backdropClosesScreen({'));
    expect(hud.indexOf('backdropClosesScreen({')).toBeLessThan(hud.indexOf('backdropResumes({'));
  });
});

describe('a click outside a main-menu pop-up closes it, as its Back button does (#521)', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const hud = readFileSync(new URL('../src/game/hud.ts', import.meta.url), 'utf8');
  // every section of the menu panel except the home page: each is one pop-up type
  const pages = [...html.matchAll(/data-menu-page="([\w-]+)"/g)].map(m => m[1]).filter(p => p !== 'home');
  const outside = { onBackdrop: true, offsetX: 10, clientWidth: 800, menuShown: true, pressedOnBackdrop: true };

  it('the menu has the pop-up pages the issue names, and the test covers each of them', () => {
    expect(pages).toEqual(expect.arrayContaining(['saves', 'options', 'achievements', 'replace-save', 'restart', 'graphics', 'controls', 'sound', 'language', 'journal', 'credits']));
  });

  it.each(pages)('%s: a click on the backdrop backs out', page => {
    expect(backdropBacksOut({ ...outside, inSection: page !== 'home' })).toBe(true);
  });

  it('does not fire on the card (the pop-up itself), on the scrollbar, on the home page, or with the screen shown', () => {
    const base = { inSection: true, ...outside };
    expect(backdropBacksOut({ ...base, onBackdrop: false })).toBe(false);
    expect(backdropBacksOut({ ...base, offsetX: 805 })).toBe(false);
    expect(backdropBacksOut({ ...base, inSection: false })).toBe(false);
    expect(backdropBacksOut({ ...base, menuShown: false })).toBe(false);
  });

  it('a drag that starts in the card and ends on the backdrop does not close the section (the click has the backdrop as target)', () => {
    // mouse down on a control or the card's own area, mouse up outside the card: the browser fires click on the common
    // ancestor, the overlay, so the target is the backdrop but the press was not
    expect(backdropBacksOut({ ...outside, pressedOnBackdrop: false, inSection: true })).toBe(false);
  });

  it('a drag that starts on the backdrop and ends in the card does not close the section either', () => {
    expect(backdropBacksOut({ ...outside, onBackdrop: false, inSection: true })).toBe(false);
  });

  it('leaves the pause card alone: a click on its backdrop from home still starts play, not Back', () => {
    expect(backdropBacksOut({ ...outside, inSection: false })).toBe(false);
    expect(backdropResumes({ device: 'keyboard', screenOpen: false, onBackdrop: true, offsetX: 10, clientWidth: 800 })).toBe(true);
  });

  it('hud.ts wires the outside click to the same back action as #menu-back', () => {
    expect(hud).toContain('backdropBacksOut({');
    expect(hud).toContain('this.menu.back();');
    // the press is recorded on pointerdown, before the click that closes the section
    expect(hud).toContain('this.pressedBackdrop = e.target === this.overlay');
    expect(hud).toContain('pressedOnBackdrop: this.pressedBackdrop');
    expect(hud.indexOf('backdropBacksOut({')).toBeLessThan(hud.indexOf('backdropResumes({'));
  });
});
