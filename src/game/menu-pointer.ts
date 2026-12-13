import type { Device } from '../input/bindings';

/**
 * The mouse in the menus (#356): the rules the HUD follows so that every click in the pause card, the menu panel and the
 * screen lands on the control under the pointer. The pointer lock side is `capturesMouse` in input/input.ts.
 */

/** A hover over an inventory tile redraws the screen only when it moves the highlight to a new tile. Redrawing replaces the
 *  tile under the pointer, so a redraw on every hover would send a click pressed on one tile and released on its copy to no tile. */
export function hoverRedraws(selected: string | null, hovered: string): boolean {
  return selected !== hovered;
}

/** Whether a click or a tap on the pause card's backdrop starts play, as Continue does (#533): only on its backdrop (outside
 *  the card and its scrollbar), on the keyboard and mouse or on touch (a tap is a click too), never on the gamepad, and
 *  never while the screen (items, map, recipes) is open. */
export function backdropResumes(o: { device: Device; screenOpen: boolean; onBackdrop: boolean; offsetX: number; clientWidth: number }): boolean {
  return (o.device === 'keyboard' || o.device === 'touch') && !o.screenOpen && o.onBackdrop && o.offsetX < o.clientWidth;
}

/** Whether a click on the menu's backdrop (outside its card, not its scrollbar) closes the open main-menu pop-up, the same
 *  as its Back button (#521). Every device: a touch tap is a click too. Only a section is open to close (not the home
 *  page, so the pause card's backdrop is left to backdropResumes), and only while the menu panel is the one shown.
 *  The press must have started on the backdrop as well: a drag that starts in the card and ends outside it makes a click
 *  whose target is the backdrop, and that must not close the section. */
export function backdropBacksOut(o: { inSection: boolean; menuShown: boolean; pressedOnBackdrop: boolean; onBackdrop: boolean; offsetX: number; clientWidth: number }): boolean {
  return o.inSection && o.menuShown && o.pressedOnBackdrop && o.onBackdrop && o.offsetX < o.clientWidth;
}

/** Whether a click on the backdrop of an open screen tab (Practices, the star map, the recipes, the photos) closes the
 *  screen, as its Back does (#844). Only the menu's pages backed out before (#521), so a click outside the Practices card
 *  left the screen open. The press must have started on the backdrop too, as for backdropBacksOut. */
export function backdropClosesScreen(o: { screenTabShown: boolean; pressedOnBackdrop: boolean; onBackdrop: boolean; offsetX: number; clientWidth: number }): boolean {
  return o.screenTabShown && o.pressedOnBackdrop && o.onBackdrop && o.offsetX < o.clientWidth;
}

/** How far a touch may travel before a pan, not a tap, cancels its pending option (#523). */
export const OPTION_TOUCH_SLOP_PX = 10;

/** The pointer that pressed an option: its id, where it went down, and whether it is a touch. */
export interface OptionPointer { id: number; x: number; y: number; touch: boolean }

/**
 * A press on a popup option (the presence offer's and the presence choice's buttons, #523). A mouse or a pen selects it on
 * the pointerdown. A touch cannot be told from a pan at the press, so it is pending: the release selects it only if the
 * finger stayed within OPTION_TOUCH_SLOP_PX; a move past that cancels it. The click that the same press sends is consumed,
 * and a key press clears any mark: a keyboard activation sends a click with no press before it.
 */
export class OptionPress {
  private armed = false;
  private pending: { name: string } & OptionPointer | null = null;

  constructor(private readonly act: (name: string) => void) {}

  /** A pointerdown: `name` is the option's action, or null when the press is not on an option. */
  down(name: string | null, pointer: OptionPointer): void {
    this.armed = false;
    this.pending = null;
    if (name === null) return;
    if (pointer.touch) { this.pending = { name, ...pointer }; return; }
    this.armed = true;
    this.act(name);
  }

  /** A pointermove: a touch that travels past the slop is panning, so its pending option is cancelled. */
  move(id: number, x: number, y: number): void {
    const p = this.pending;
    if (!p || p.id !== id) return;
    if (Math.hypot(x - p.x, y - p.y) > OPTION_TOUCH_SLOP_PX) this.pending = null;
  }

  /** A pointerup: a touch that stayed within the slop selects its option now, and its click is consumed. */
  up(id: number): void {
    const p = this.pending;
    if (!p || p.id !== id) return;
    this.pending = null;
    this.armed = true;
    this.act(p.name);
  }

  /** A pointercancel: a touch that the system took (a gesture, a scroll) selects nothing. */
  cancel(): void {
    this.pending = null;
  }

  /** A click: true when its press already acted, so the click must not act again. */
  click(): boolean {
    const consumed = this.armed;
    this.armed = false;
    return consumed;
  }

  /** A key press: nothing before it is still waiting for its click or its release. */
  key(): void {
    this.armed = false;
    this.pending = null;
  }
}
