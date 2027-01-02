export type Device = 'keyboard' | 'gamepad' | 'touch';
export const DEVICES: readonly Device[] = ['keyboard', 'gamepad', 'touch'];

/** `photo` is the camera out (the Instant Camera, #499): a sub-state of play, read by the game, and its own context for the table. */
export type Context = 'play' | 'prompt' | 'paused' | 'dead' | 'inventory' | 'toll' | 'meditation' | 'photo' | 'news';

export type Action =
  | 'move' | 'look' | 'jump' | 'cast' | 'place' | 'throw' | 'drink' | 'bomb' | 'polarity' | 'dash' | 'run' | 'crouch' | 'miracle'
  | 'previous' | 'next' | 'pick' | 'inventory' | 'map' | 'recipes' | 'pause' | 'restart' | 'book' | 'confirm' | 'navigate' | 'back' | 'skip' | 'mute' | 'calm' | 'voice'
  | 'photo' | 'erase' | 'zoomIn' | 'zoomOut' | 'viewZoomIn' | 'viewZoomOut' | 'share' | 'download';

export const PAD = {
  A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, LS: 10, RS: 11,
  UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15,
} as const;
export type PadButton = typeof PAD[keyof typeof PAD];

/**
 * How a touch reaches the action. `worldTap` is a short touch on the world (no drag): it aims at the
 * tapped block. `turn` is a half turn of the phone (the steering-wheel gesture). `none` means the
 * action has no touch button of its own: it is reached through another (the tab button opens the menu).
 * `swipe` is a stroke across the screen with no button of its own.
 */
export type TouchControl = 'stick' | 'stickEdge' | 'lookPad' | 'button' | 'systemButton' | 'menuButton' | 'tap' | 'worldTap' | 'turn' | 'swipe' | 'pinch' | 'none';

/** The touch context buttons: one button, several actions, only one of which applies at a time (issue #377). */
export type ContextButton = 'body' | 'use';

export interface Binding {
  action: Action;
  kind: 'axis' | 'hold' | 'press';
  when: readonly Context[];
  /** `doubleTap: 'move'` is a double tap of the movement keys: no key of its own, so it never collides with `move`. */
  keyboard: { keys?: readonly string[]; toggle?: readonly string[]; mouse?: readonly number[]; mouseMove?: true; wheel?: -1 | 1; doubleTap?: 'move'; when?: readonly Context[] };
  /** `doubleFlick: 'left'` is a double flick of the left stick (no button). */
  gamepad: { buttons?: readonly PadButton[]; stick?: 'left' | 'right'; doubleFlick?: 'left'; when?: readonly Context[] };
  /**
   * `shared` names a context button that several actions share (TOUCH.md §1.1): one button on screen, and a press does
   * the action that applies now. `gesture` is a second way in, kept beside the button (the swipes of #377).
   */
  touch: { control: TouchControl; icon?: string; when?: readonly Context[]; shared?: ContextButton; gesture?: 'swipe' };
  refs: { minecraft: string; noita: string; isaac: string };
}

export const MOVE_KEYS = { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'] } as const;
export const NAV_KEYS = { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'] } as const;
export const NAV_PAD = { up: PAD.UP, down: PAD.DOWN, left: PAD.LEFT, right: PAD.RIGHT } as const;

export const BINDINGS: readonly Binding[] = [
  {
    action: 'move', kind: 'axis', when: ['play'],
    keyboard: { keys: Object.values(MOVE_KEYS).flat() },
    gamepad: { stick: 'left' },
    touch: { control: 'stick' },
    refs: { minecraft: 'WASD; left stick; a thumb joystick on the left in the pocket edition', noita: 'WASD; left stick', isaac: 'WASD; left stick' },
  },
  {
    action: 'look', kind: 'axis', when: ['play'],
    keyboard: { mouseMove: true },
    gamepad: { stick: 'right' },
    touch: { control: 'lookPad' },
    refs: { minecraft: 'mouse; right stick; drag on the right half of the screen', noita: 'the mouse aims; right stick aims', isaac: 'arrow keys or right stick choose where you shoot' },
  },
  {
    // Seated on a tame worm's head (#648, WORM.md) the jump is the worm's: a press lifts its head a step (capped) and
    // the body does not jump; held 0.6 s it steps off (the dismount), as the crouch does. Same buttons on every device.
    action: 'jump', kind: 'hold', when: ['play'],
    keyboard: { keys: ['Space'] },
    gamepad: { buttons: [PAD.A] },
    touch: { control: 'button', icon: 'touchJump' },
    refs: { minecraft: 'Space; A; the jump button at the lower right (held to swim up)', noita: 'Space or W to levitate; A', isaac: 'no jump: flight is an item, so the face button stays free for the shot' },
  },
  {
    action: 'cast', kind: 'hold', when: ['play'],
    keyboard: { mouse: [0] },
    gamepad: { buttons: [PAD.RT] },
    // the resting glyph; touch.ts repaints it with the loaded intention's bead (intentGlyph), as the PC mark shows it
    touch: { control: 'button', icon: 'intentPositive' },
    refs: { minecraft: 'left click / right trigger to attack and mine', noita: 'left click / right trigger fires the wand while held', isaac: 'holding a fire direction keeps shooting' },
  },
  {
    // Irimi (DASH.md): a gesture of the movement on keyboard and pad, not a button. Read only in play, and only with the `dash` stat.
    action: 'dash', kind: 'press', when: ['play'],
    keyboard: { doubleTap: 'move' },
    gamepad: { doubleFlick: 'left' },
    // touch (#377): the body button, shared with the crouch (it dashes while the stick moves); the swipe still dashes
    touch: { control: 'button', shared: 'body', gesture: 'swipe' },
    refs: { minecraft: 'a double press of forward sprints; a double jump is the jump button pressed again', noita: 'the levitate key is held; a new meaning of the movement, not a new key', isaac: 'a practice changes what a direction does, never adds a button' },
  },
  {
    // Fartlek (RUN-AND-CROUCH.md): hold Shift; L3 toggles it until the stick returns to centre; on touch, the stick at its edge
    action: 'run', kind: 'hold', when: ['play'],
    keyboard: { keys: ['ShiftLeft', 'ShiftRight'] },
    gamepad: { buttons: [PAD.LS] },
    touch: { control: 'stickEdge' },
    refs: { minecraft: 'Ctrl sprints while you walk forward; a stick click toggles the sprint on a controller', noita: 'no sprint: speed comes from the move keys and the levitate', isaac: 'no sprint: speed is an item, never a button' },
  },
  {
    action: 'crouch', kind: 'hold', when: ['play'],
    keyboard: { toggle: ['KeyC'] },
    gamepad: { buttons: [PAD.RS] },
    // touch (#377): the body button, shared with the dash (it kneels while the stick rests); the swipe down still toggles.
    // Seated on a tame worm's head (#648) the crouch steps off at once, on every device; the body button shows there
    // even without a crouch practice, and is always the crouch.
    touch: { control: 'button', shared: 'body', gesture: 'swipe' },
    refs: { minecraft: 'Shift sneaks and will not walk off an edge; a stick click toggles sneaking on a controller', noita: 'no crouch: the body has one shape', isaac: 'no crouch: a practice changes what the body does, never adds a button' },
  },
  {
    action: 'place', kind: 'press', when: ['play'],
    keyboard: { mouse: [2] },
    gamepad: { buttons: [PAD.LT] },
    touch: { control: 'worldTap' },
    refs: { minecraft: 'right click / left trigger places the held block', noita: 'right click uses or throws what you hold', isaac: 'the active item on its own button (Space / right trigger)' },
  },
  {
    action: 'throw', kind: 'press', when: ['play'],
    keyboard: { keys: ['KeyQ'] },
    gamepad: { buttons: [PAD.B] },
    // touch (owner, #376): the use button, shared with drink: it drinks a flask on top of the hand and throws anything else
    touch: { control: 'button', shared: 'use', icon: 'touchThrow' },
    refs: { minecraft: 'Q / B drops the held item', noita: 'throwing a held item or flask', isaac: 'dropping a trinket or pocket item' },
  },
  {
    action: 'drink', kind: 'press', when: ['play'],
    keyboard: { keys: ['KeyG'] },
    gamepad: { buttons: [PAD.X] },
    // touch (owner, #376): the use button, shared with throw (it drinks while a flask is on top of the hand)
    touch: { control: 'button', shared: 'use', icon: 'touchDrink' },
    refs: { minecraft: 'right click eats or drinks the food or potion you hold', noita: 'a flask you hold is drunk with its own key, never thrown by accident', isaac: 'the active item on its own button (Space / right trigger)' },
  },
  {
    action: 'bomb', kind: 'press', when: ['play'],
    keyboard: { keys: ['KeyE'] },
    gamepad: { buttons: [PAD.RB] },
    touch: { control: 'button', icon: 'seed' },
    refs: { minecraft: 'TNT is placed like any block', noita: 'bombs are a spell you can always fall back on', isaac: 'E drops a bomb; bombs have their own button on every device' },
  },
  {
    action: 'polarity', kind: 'press', when: ['play'],
    keyboard: { keys: ['KeyF'] },
    gamepad: { buttons: [PAD.LB] },
    touch: { control: 'turn' },
    refs: { minecraft: 'the bumpers cycle the hotbar (what the next use does)', noita: 'the shoulders and the wheel switch the active wand', isaac: 'one button swaps the pocket slot' },
  },
  {
    action: 'previous', kind: 'press', when: ['play'],
    keyboard: { wheel: -1 },
    gamepad: { buttons: [PAD.LEFT] },
    touch: { control: 'none' },
    refs: { minecraft: 'the scroll wheel moves the hotbar back; the bumpers cycle it on a controller', noita: 'the mouse wheel switches the active wand', isaac: 'the active item has its own button; there is no hand to scroll' },
  },
  {
    action: 'next', kind: 'press', when: ['play'],
    keyboard: { wheel: 1 },
    gamepad: { buttons: [PAD.RIGHT] },
    touch: { control: 'none' },
    refs: { minecraft: 'the scroll wheel moves the hotbar forward; the bumpers cycle it on a controller', noita: 'the mouse wheel switches the active wand', isaac: 'the active item has its own button; there is no hand to scroll' },
  },
  {
    action: 'pick', kind: 'press', when: ['play', 'inventory'],
    keyboard: { keys: ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Enter'] },
    gamepad: { buttons: [PAD.A], when: ['inventory'] },
    touch: { control: 'tap', when: ['play', 'inventory'] },
    refs: { minecraft: 'the number keys pick a hotbar slot; a click on the hotbar or the inventory picks the item', noita: 'the number keys pick a wand slot', isaac: 'one item, one button: a slot is chosen by its own number' },
  },
  {
    action: 'inventory', kind: 'press', when: ['play', 'paused', 'inventory'],
    keyboard: { keys: ['Tab', 'KeyI'] },
    gamepad: { buttons: [PAD.Y] },
    touch: { control: 'systemButton', icon: 'touchInventory' },
    refs: { minecraft: 'E / Y opens the inventory', noita: 'Tab / I opens the inventory and pauses', isaac: 'Tab shows the map and your items' },
  },
  {
    // the star map (D15 of #149): a tab of the same screen, opened and closed by its own key; touch taps its tab
    action: 'map', kind: 'press', when: ['play', 'paused', 'inventory'],
    keyboard: { keys: ['KeyM'] },
    gamepad: { buttons: [PAD.VIEW], when: ['play', 'inventory'] },
    touch: { control: 'menuButton', when: ['paused', 'inventory'] },
    refs: { minecraft: 'the map is an item you hold up; the screen keeps one view per tab', noita: 'M opens the map of the world you have seen', isaac: 'Tab (or Select on a pad) shows the whole floor map' },
  },
  {
    // The recipe books share this shortcut. From a book, the d-pad scrolls or switches tabs; touch taps its tab.
    action: 'recipes', kind: 'press', when: ['play', 'paused', 'inventory'],
    keyboard: { keys: ['KeyJ'] },
    gamepad: { buttons: [PAD.DOWN], when: ['play'] },
    touch: { control: 'menuButton', when: ['paused', 'inventory'] },
    refs: { minecraft: 'the recipe book is a button of the inventory screen, beside the crafting grid', noita: 'what you have learned is read on a page of the pause screen, never in play', isaac: 'one key, one screen: the journal of what you have found opens on its own button' },
  },
  {
    action: 'pause', kind: 'press', when: ['play', 'paused'],
    keyboard: { keys: ['Escape'] },
    gamepad: { buttons: [PAD.MENU] },
    touch: { control: 'none' },
    refs: { minecraft: 'Esc / Start pauses', noita: 'Esc / Start pauses', isaac: 'Esc / Start pauses' },
  },
  {
    action: 'restart', kind: 'press', when: ['play', 'paused', 'dead'],
    keyboard: { keys: ['KeyR'], when: ['play', 'dead'] },
    gamepad: { buttons: [PAD.VIEW], when: ['paused', 'dead'] },
    touch: { control: 'menuButton', when: ['paused', 'dead'] },
    refs: { minecraft: 'respawn from the death screen', noita: 'new game from the pause menu', isaac: 'hold R to restart; on a pad, restart from the pause menu' },
  },
  {
    // the book download at 100% (COMPLETION.md §8): on the pause card and the death screen; the game does nothing below 100%
    action: 'book', kind: 'press', when: ['paused', 'dead'],
    keyboard: { keys: ['KeyH'] },
    gamepad: { buttons: [PAD.X] },
    touch: { control: 'menuButton' },
    refs: { minecraft: 'the menu opens its own pages with a button of the screen', noita: 'the notes are a window of the pause menu', isaac: 'the map and the items each have their own button in the pause' },
  },
  {
    action: 'confirm', kind: 'press', when: ['prompt', 'paused', 'dead', 'toll', 'meditation', 'news'],
    keyboard: { keys: ['Enter'], mouse: [0, 1, 2] },
    gamepad: { buttons: [PAD.A] },
    touch: { control: 'tap' },
    refs: { minecraft: 'click / A accepts', noita: 'click / A continues', isaac: 'any shot key / A dismisses and continues' },
  },
  {
    action: 'navigate', kind: 'axis', when: ['inventory', 'toll', 'paused', 'meditation', 'prompt', 'news', 'dead'],
    keyboard: { keys: Object.values(NAV_KEYS).flat() },
    gamepad: { buttons: Object.values(NAV_PAD) },
    touch: { control: 'tap' },
    refs: { minecraft: 'the d-pad moves between slots; left and right move an options slider', noita: 'the d-pad moves between slots and options', isaac: 'the d-pad moves the selection; left and right change an option' },
  },
  {
    action: 'back', kind: 'press', when: ['inventory', 'toll', 'meditation', 'news'],
    keyboard: { keys: ['Escape'], when: ['inventory', 'toll', 'meditation', 'prompt', 'news'] },
    gamepad: { buttons: [PAD.B], when: ['inventory', 'toll', 'meditation', 'prompt', 'news'] },
    touch: { control: 'menuButton' },
    refs: { minecraft: 'Esc / B closes a screen', noita: 'Esc / B closes a screen', isaac: 'Esc / B closes a screen' },
  },
  {
    action: 'skip', kind: 'press', when: ['meditation'],
    keyboard: { keys: ['KeyN'] },
    gamepad: { buttons: [PAD.RB] },
    touch: { control: 'menuButton' },
    refs: { minecraft: 'the right bumper moves to the next slot or tab', noita: 'the right shoulder moves to the next wand', isaac: 'one button per thing: the next card or pill has its own' },
  },
  {
    action: 'mute', kind: 'press', when: ['meditation'],
    keyboard: { keys: ['KeyM'] },
    gamepad: { buttons: [PAD.X] },
    touch: { control: 'menuButton' },
    refs: { minecraft: 'sound is a switch in the options screen', noita: 'sound is a switch in the options screen', isaac: 'M mutes the music' },
  },
  {
    action: 'calm', kind: 'press', when: ['meditation'],
    keyboard: { keys: ['KeyC'] },
    gamepad: { buttons: [PAD.Y] },
    touch: { control: 'menuButton' },
    refs: { minecraft: 'an accessibility switch on the screen it changes', noita: 'screen shake is a switch in the options', isaac: 'Y opens what the screen offers beside the main choice' },
  },
  {
    action: 'voice', kind: 'press', when: ['meditation'],
    keyboard: { keys: ['KeyV'] },
    gamepad: { buttons: [PAD.LB] },
    touch: { control: 'menuButton' },
    refs: { minecraft: 'an accessibility switch on the screen it changes', noita: 'subtitles are a switch in the options', isaac: 'one switch, one button: each toggle has its own' },
  },
  {
    // Kairos (#123): stops time when full, and releases the marks. Its own button on every device; a touch button
    // only while the practice is held. D-pad Up is free in play (navigate is live in the menus only).
    action: 'miracle', kind: 'press', when: ['play'],
    keyboard: { keys: ['KeyV'] },
    gamepad: { buttons: [PAD.UP] },
    touch: { control: 'button', icon: 'touchMiracle' },
    refs: { minecraft: 'an item you hold up is used by its own button, never the attack', noita: 'a wand\'s special spell has its own key, held apart from the fire', isaac: 'the active item on its own button (Space / right trigger); one button per active' },
  },  {
    action: 'photo', kind: 'press', when: ['play', 'paused', 'inventory'],
    keyboard: { keys: ['KeyP'], when: ['play'] },
    gamepad: { buttons: [PAD.RB], when: ['paused'] },
    touch: { control: 'menuButton', when: ['paused', 'inventory'] },
    refs: { minecraft: 'F2 takes a screenshot on the keyboard; a controller and a phone take it from the menu', noita: 'the replay and the screenshot live on their own key, apart from play', isaac: 'one key, one thing; on a pad, what is not play lives in the pause menu' },
  },
  {
    // the camera's zoom (#499): the wheel, the + and - keys, the pad's up and down, and a pinch of two fingers. Live only
    // with the camera out; a pinch is read as a ratio of the finger spread (Input.takePinch), never as a press.
    action: 'zoomIn', kind: 'press', when: ['photo'],
    keyboard: { keys: ['Equal', 'NumpadAdd'], wheel: -1 },
    gamepad: { buttons: [PAD.UP] },
    touch: { control: 'pinch' },
    refs: { minecraft: 'a spyglass zooms while its use button is held; the camera zooms in by steps and by pinch instead', noita: 'Noita has no camera zoom; its wheel switches the wand, and the camera takes the wheel only while it is out', isaac: 'Isaac has no zoom; the camera takes the d-pad and the wheel only while it is out, one step at a time' },
  },
  {
    action: 'zoomOut', kind: 'press', when: ['photo'],
    keyboard: { keys: ['Minus', 'NumpadSubtract'], wheel: 1 },
    gamepad: { buttons: [PAD.DOWN] },
    touch: { control: 'pinch' },
    refs: { minecraft: 'a spyglass zooms out when its use button is let go; the camera zooms out by steps and by pinch instead', noita: 'Noita has no camera zoom; its wheel switches the wand, and the camera takes the wheel only while it is out', isaac: 'Isaac has no zoom; the camera takes the d-pad and the wheel only while it is out, one step at a time' },
  },
  {
    action: 'erase', kind: 'press', when: ['inventory'],
    keyboard: { keys: ['Delete', 'Backspace'] },
    gamepad: { buttons: [PAD.X] },
    touch: { control: 'menuButton' },
    refs: { minecraft: 'a world is deleted from its own button on the selection screen, and asked once', noita: 'X on a pad drops or removes the selected slot of the inventory', isaac: 'X on a pad drops what is selected; nothing in a menu is removed by the confirm button' },
  },
  {
    // the full-screen photo (issue #529, PHOTOS §5): zoom in and out, live only on the photo on the photos tab. Read by the
    // game only while the photo is enlarged; the wheel and the drag are DOM events on the image, the arrows pan (navigate).
    action: 'viewZoomIn', kind: 'press', when: ['inventory'],
    keyboard: { keys: ['Equal', 'NumpadAdd'] },
    gamepad: { buttons: [PAD.RT] },
    touch: { control: 'pinch' },
    refs: { minecraft: 'a spyglass zooms while its use button is held; a map is zoomed by its own buttons', noita: 'a trigger acts on what is on screen; the zoom is its own key, apart from the wand', isaac: 'one button per thing: the zoom has its own keys and its own pad trigger' },
  },
  {
    action: 'viewZoomOut', kind: 'press', when: ['inventory'],
    keyboard: { keys: ['Minus', 'NumpadSubtract'] },
    gamepad: { buttons: [PAD.LT] },
    touch: { control: 'pinch' },
    refs: { minecraft: 'a spyglass zooms out when its use button is let go; a map is zoomed out by its own buttons', noita: 'a trigger acts on what is on screen; the zoom is its own key, apart from the wand', isaac: 'one button per thing: the zoom has its own keys and its own pad trigger' },
  },
  {
    // the share of the full-screen photo (PHOTOS §6): the system sheet, else the clipboard, else a download
    action: 'share', kind: 'press', when: ['inventory'],
    keyboard: { keys: ['KeyS'] },
    gamepad: { buttons: [PAD.RB] },
    touch: { control: 'menuButton' },
    refs: { minecraft: 'a screenshot has its own key on the keyboard; a controller takes it from the menu', noita: 'the share lives on its own key, apart from play', isaac: 'one key, one thing: the photo is shared by its own key' },
  },
  {
    action: 'download', kind: 'press', when: ['inventory'],
    keyboard: { keys: ['KeyD'] },
    gamepad: { buttons: [PAD.LB] },
    touch: { control: 'menuButton' },
    refs: { minecraft: 'a screenshot is saved from its own key on the keyboard; a controller saves it from the menu', noita: 'the save lives on its own key, apart from play', isaac: 'one key, one thing: the photo is saved by its own key' },
  },
];

/** The actions each touch context button carries, in table order. */
export const SHARED_TOUCH: Readonly<Record<ContextButton, readonly Action[]>> = {
  body: BINDINGS.filter(b => b.touch.shared === 'body').map(b => b.action),
  use: BINDINGS.filter(b => b.touch.shared === 'use').map(b => b.action),
};

export const BINDING = Object.fromEntries(BINDINGS.map(b => [b.action, b])) as Record<Action, Binding>;

export const PASSIVE = ['pickup', 'doors'] as const;

export const CONTROL_ROWS: readonly (Action | typeof PASSIVE[number])[] = [
  'look', 'move', 'jump', 'cast', 'polarity', 'dash', 'run', 'crouch', 'pickup', 'place', 'throw', 'drink', 'bomb', 'miracle', 'photo', 'doors', 'previous', 'next', 'pick', 'inventory', 'map', 'recipes', 'restart', 'pause',
];

export type ControlRow = (typeof CONTROL_ROWS)[number];
/** A stat a practice (or a potion) grants, read by the controls list: the control does nothing without it. */
export type ControlStat = 'run' | 'crouch' | 'dash' | 'recipes';

/**
 * What the player must hold for a row of the controls list (the pause card) to show: a stat from a practice or a
 * potion, a practice held by id, or the star map opened once in this run. A row with no gate is a basic control, that
 * every game has, and it always shows (issue #349). No row says that another one is missing.
 */
export type ControlGate = { stat: ControlStat } | { item: string } | { starMapSeen: true };

export const CONTROL_GATES: Partial<Record<ControlRow, ControlGate>> = {
  dash: { stat: 'dash' },        // Irimi
  run: { stat: 'run' },          // Walk at Your Own Pace
  crouch: { stat: 'crouch' },    // Child's Pose, a Folding Tincture, Walk Slowly
  recipes: { stat: 'recipes' },  // the Book of Secrets (the book row)
  miracle: { item: 'kairos' },   // Kairos, the miracle
  map: { starMapSeen: true },    // the star map: no item grants it, so its first opening in the run does
  photo: { item: 'instant-camera' },
};

/** What the controls list reads from the player: the stats, the practices held by id, and the star map's first opening. */
export interface ControlFacts {
  stat(name: ControlStat): number;
  holds(item: string): boolean;
  starMapSeen: boolean;
}

export function gateMet(gate: ControlGate, facts: ControlFacts): boolean {
  if ('stat' in gate) return facts.stat(gate.stat) >= 1;
  if ('item' in gate) return facts.holds(gate.item);
  return facts.starMapSeen;
}

/** The rows the controls list shows, in CONTROL_ROWS order: every basic row, and each gated row the player meets. */
export function visibleControlRows(facts: ControlFacts): ControlRow[] {
  return CONTROL_ROWS.filter(r => {
    const gate = CONTROL_GATES[r];
    return !gate || gateMet(gate, facts);
  });
}

export function contextsFor(b: Binding, device: Device): readonly Context[] {
  const d = device === 'keyboard' ? b.keyboard : device === 'gamepad' ? b.gamepad : b.touch;
  return d.when ?? b.when;
}


export const PAD_DEADZONE = 0.18;
export const PAD_WAKE = 0.5;
/** Two presses of the fire control closer than this are a double tap: with the `missile` stat,
 *  the second press launches a bomb instead of an intention (Dr. Launcher). Every device. */
export const DOUBLE_TAP_MS = 300;
/** A wheel step is taken at most once in this many milliseconds (a free-spinning wheel sends many events). */
export const WHEEL_STEP_MS = 150;
/** A touch shorter than this, that does not drag, is a tap. */
export const TAP_MS = 250;
/** How far a tap may wander, in pixels, before it counts as a drag. */
export const TAP_SLOP = 12;
export const PAD_TRIGGER = 0.35;
export const PAD_LOOK_SPEED = 3.4;
export const TOUCH_LOOK_SPEED = 0.01;
/** A stick pushed past this share of its radius runs (Fartlek; gamepad and touch). */
export const STICK_RUN_EDGE = 0.95;

export function deadzone(x: number, y: number, dz = PAD_DEADZONE): [number, number] {
  const m = Math.hypot(x, y);
  if (m < dz) return [0, 0];
  const k = Math.min(1, (m - dz) / (1 - dz)) / m;
  return [x * k, y * k];
}

export function lookCurve(v: number): number {
  return Math.sign(v) * v * v;
}
