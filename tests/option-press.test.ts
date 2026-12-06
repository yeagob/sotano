// #523: a press on a popup option (the presence offer's and the presence choice's buttons) selects it on the pointerdown,
// not on the release. A mouse or a pen selects at the press. A touch is pending until its release: a pan that moves past
// OPTION_TOUCH_SLOP_PX cancels it. The click that the same press sends must not select again, and a keyboard activation
// (a key press and then its click) must still work. The node test environment has no DOM, so this drives OptionPress
// directly; the HUD calls it from its pointerdown, pointermove, pointerup, pointercancel, click and keydown listeners.
import { describe, expect, it } from 'vitest';
import { OPTION_TOUCH_SLOP_PX, OptionPress } from '../src/game/menu-pointer';

const mouse = { id: 1, x: 100, y: 100, touch: false };
const finger = { id: 2, x: 100, y: 100, touch: true };

function setup() {
  const acts: string[] = [];
  const press = new OptionPress(name => acts.push(name));
  return { acts, press };
}

describe('popup options select on the pointerdown (#523)', () => {
  it('a mouse pointerdown on an option selects it', () => {
    const { acts, press } = setup();
    press.down('presence-choice-1', mouse);
    expect(acts).toEqual(['presence-choice-1']);
  });

  it('a pointerup alone does not select: a release with no press before it selects nothing', () => {
    const { acts, press } = setup();
    press.up(mouse.id);
    expect(press.click()).toBe(false);
    expect(acts).toEqual([]);
  });

  it('the click of the same mouse press does not select a second time', () => {
    const { acts, press } = setup();
    press.down('presence-offer-accept', mouse);
    expect(press.click()).toBe(true);
    expect(acts).toEqual(['presence-offer-accept']);
  });

  it('a press that is not on an option selects nothing, and its click does not swallow the next click', () => {
    const { acts, press } = setup();
    press.down(null, mouse);
    expect(press.click()).toBe(false);
    press.down(null, mouse);
    expect(press.click()).toBe(false);
    expect(acts).toEqual([]);
  });

  it('a keyboard activation is not swallowed by an earlier press that never got its click', () => {
    const { acts, press } = setup();
    press.down('presence-choice-0', mouse);  // the mouse went down on an option; no click is coming for it in this test
    press.key();                              // a key press comes next
    expect(press.click()).toBe(false);        // the keyboard's own click is not consumed
    expect(acts).toEqual(['presence-choice-0']);
  });

  it('two mouse presses on two options select each once', () => {
    const { acts, press } = setup();
    press.down('presence-choice-0', mouse);
    press.click();
    press.down('presence-choice-2', mouse);
    press.click();
    expect(acts).toEqual(['presence-choice-0', 'presence-choice-2']);
  });
});

describe('a touch on an option selects it on its release, unless it pans (#523)', () => {
  it('a touch pressed and released in place selects its option once, and its click does not select again', () => {
    const { acts, press } = setup();
    press.down('presence-choice-1', finger);
    expect(acts).toEqual([]);                  // pending until the release
    press.up(finger.id);
    expect(acts).toEqual(['presence-choice-1']);
    expect(press.click()).toBe(true);
    expect(acts).toEqual(['presence-choice-1']);
  });

  it('a touch that moves past the slop before its release cancels the selection (a pan)', () => {
    const { acts, press } = setup();
    press.down('presence-choice-1', finger);
    press.move(finger.id, finger.x, finger.y + OPTION_TOUCH_SLOP_PX + 5);
    press.up(finger.id);
    expect(acts).toEqual([]);
    expect(press.click()).toBe(false);
  });

  it('a touch that stays within the slop still selects', () => {
    const { acts, press } = setup();
    press.down('presence-offer-accept', finger);
    press.move(finger.id, finger.x + 4, finger.y - 4);
    press.up(finger.id);
    expect(acts).toEqual(['presence-offer-accept']);
  });

  it('a touch that the system cancels (a gesture) selects nothing', () => {
    const { acts, press } = setup();
    press.down('presence-choice-0', finger);
    press.cancel();
    press.up(finger.id);
    expect(acts).toEqual([]);
  });

  it('moves and releases of another pointer do not touch a pending touch', () => {
    const { acts, press } = setup();
    press.down('presence-choice-0', finger);
    press.move(99, 0, 0);
    press.up(99);
    expect(acts).toEqual([]);
    press.up(finger.id);
    expect(acts).toEqual(['presence-choice-0']);
  });

  it('a pan that cancelled a touch leaves the next mouse press working', () => {
    const { acts, press } = setup();
    press.down('presence-choice-0', finger);
    press.move(finger.id, 200, 200);
    press.up(finger.id);
    press.down('presence-choice-2', mouse);
    expect(acts).toEqual(['presence-choice-2']);
  });
});
