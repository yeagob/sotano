import { afterEach, describe, expect, it, vi } from 'vitest';
import { Input } from '../src/input/input';

afterEach(() => vi.unstubAllGlobals());

function setup() {
  const handlers = new Map<string, (e: any) => void>();
  const canvas = {} as HTMLElement, body = {}, doc: any = { body, documentElement: {}, activeElement: body, hidden: false, hasFocus: () => true, addEventListener() {} };
  vi.stubGlobal('document', doc);
  vi.stubGlobal('window', {});
  vi.stubGlobal('addEventListener', (key: string, fn: (e: any) => void) => handlers.set(key, fn));
  let world = true;
  const input = new Input(canvas, () => world);
  input.engaged = true;
  const key = (overrides = {}) => {
    const ev = { key: 'w', code: 'KeyW', target: body, ctrlKey: true, cancelable: true, preventDefault: vi.fn(), ...overrides };
    handlers.get('keydown')!(ev);
    return ev.preventDefault.mock.calls.length;
  };
  return { canvas, input, doc, key, pauseWorld() { world = false; } };
}

describe('close shortcut only on the interactive game surface', () => {
  it('cancels the delivered chord and does not press W (including autorepeat)', () => {
    const { input, key } = setup();
    expect(key()).toBe(1);
    expect(key({ repeat: true, key: 'W' })).toBe(1);
    expect(input.keys.has('KeyW')).toBe(false);
    expect(input.pressed.has('KeyW')).toBe(false);
  });
  it('leaves normal movement, ShiftLeft + W, Ctrl+Shift+W and other shortcuts alone', () => {
    const { input, key } = setup();
    expect(key({ code: 'ShiftLeft', key: 'Shift', ctrlKey: false, shiftKey: true })).toBe(0);
    expect(key({ ctrlKey: false, shiftKey: true })).toBe(0); expect(input.keys.has('ShiftLeft') && input.keys.has('KeyW')).toBe(true);
    for (const other of [{ shiftKey: true }, { altKey: true }, { metaKey: true }, { ctrlKey: false, metaKey: true }, { key: 'z' }, { key: 't' }, { isComposing: true }, { cancelable: false }, { defaultPrevented: true }]) expect(key(other)).toBe(0);
  });
  it('leaves menus, cards, non-game targets and other focused elements alone', () => {
    const { input, key, doc, pauseWorld } = setup();
    expect(key({ target: {} })).toBe(0);
    doc.activeElement = {}; expect(key()).toBe(0); doc.activeElement = doc.body;
    input.modal = true; expect(key()).toBe(0); input.modal = false;
    input.practiceCardOpen = true; expect(key()).toBe(0); input.practiceCardOpen = false;
    pauseWorld(); expect(key()).toBe(0);
  });
  it('leaves paused, hidden or unfocused windows alone; accepts focused canvas', () => {
    const { input, key, doc, canvas } = setup();
    input.engaged = false; expect(key()).toBe(0); input.engaged = true;
    doc.hidden = true; expect(key()).toBe(0); doc.hidden = false;
    doc.hasFocus = () => false; expect(key()).toBe(0); doc.hasFocus = () => true;
    doc.activeElement = canvas; expect(key({ target: canvas })).toBe(1);
  });
});
