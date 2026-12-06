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

/** Whether a mouse click starts play from the pause card: only on its backdrop (outside the card and its scrollbar),
 *  only on the keyboard and mouse, and never while the screen (items, map, recipes) is open. */
export function backdropResumes(o: { device: Device; screenOpen: boolean; onBackdrop: boolean; offsetX: number; clientWidth: number }): boolean {
  return o.device === 'keyboard' && !o.screenOpen && o.onBackdrop && o.offsetX < o.clientWidth;
}

/** Whether a click on the menu's backdrop (outside its card, not its scrollbar) closes the open main-menu pop-up, the same
 *  as its Back button (#521). Every device: a touch tap is a click too. Only a section is open to close (not the home
 *  page, so the pause card's backdrop is left to backdropResumes), and only while the menu panel is the one shown.
 *  The press must have started on the backdrop as well: a drag that starts in the card and ends outside it makes a click
 *  whose target is the backdrop, and that must not close the section. */
export function backdropBacksOut(o: { inSection: boolean; menuShown: boolean; pressedOnBackdrop: boolean; onBackdrop: boolean; offsetX: number; clientWidth: number }): boolean {
  return o.inSection && o.menuShown && o.pressedOnBackdrop && o.onBackdrop && o.offsetX < o.clientWidth;
}
