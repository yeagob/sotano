import {
  BINDING, BINDINGS, deadzone, lookCurve, MOVE_KEYS, NAV_KEYS, NAV_PAD, PAD, PAD_LOOK_SPEED, PAD_TRIGGER, PAD_WAKE, STICK_RUN_EDGE, TOUCH_LOOK_SPEED,
  WHEEL_STEP_MS,
  type Action, type Device,
} from './bindings';
import { enterFullscreen, FullscreenEscape } from './fullscreen';
import { DoubleFlick, DoubleTap, type DashDir, type TouchDashHold } from './gestures';
import { RestartHold } from './restart-hold';

let current: Device = 'keyboard';

/** The camera-relative direction of each movement key (the double tap of the dash reads them). */
const KEY_DIR: Readonly<Record<string, DashDir>> = Object.fromEntries(
  (Object.entries(MOVE_KEYS) as [keyof typeof MOVE_KEYS, readonly string[]][])
    .flatMap(([d, codes]) => codes.map(c => [c, ({ up: 'forward', down: 'back', left: 'left', right: 'right' } as const)[d]] as const)),
);

/** A gesture that happened since the last frame (a double tap, a double flick, a swipe): the action it is, its direction and device. */
interface Gesture { action: Action; dir: DashDir; device: Device }
const deviceListeners = new Set<(d: Device) => void>();

export const activeDevice = () => current;

export function onDeviceChange(fn: (d: Device) => void) {
  deviceListeners.add(fn);
  return () => { deviceListeners.delete(fn); };
}

export function isTouchDevice() {
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && 'ontouchstart' in window;
}

/** Largest mouse-look delta taken from one mousemove event, in pixels. */
const LOOK_EVENT_MAX = 300;

const clampLook = (v: number) => Number.isFinite(v) ? Math.max(-LOOK_EVENT_MAX, Math.min(LOOK_EVENT_MAX, v)) : 0;

/**
 * Whether a mouse press on `target` may capture the mouse (pointer lock). Never inside a menu: an element marked
 * `data-menu` (the pause card, the menu panel and the screen: `#overlay` in index.html) keeps the pointer visible, so
 * its controls get their click. Starting play from a menu is that menu's own click (`resume`), never the press (#356).
 */
export function capturesMouse(target: EventTarget | null): boolean {
  const el = target as { closest?: (sel: string) => unknown } | null;
  return !el?.closest?.('[data-menu]');
}

const BUTTON_ACTIONS =BINDINGS.filter(b => b.kind !== 'axis').map(b => b.action);

/** Whether a suppressed action lifts this frame: its input is up, and no press of it is still waiting to be read (a fast click's
 *  press is read by the next poll, after the click has already acted). */
export function suppressionLifts(held: boolean, pressUnread: boolean): boolean {
  return !held && !pressUnread;
}

export class Input {
  readonly keys = new Set<string>();
  readonly pressed = new Set<string>();
  readonly mouse = new Set<number>();
  readonly mousePressed = new Set<number>();
  /** Wheel steps this frame: -1 scrolled up, 1 scrolled down (`keyboard.wheel` in the bindings). */
  private wheelHit = new Set<number>();
  private lastWheel = -Infinity;
  /** The carried slot a touch tapped on the hand (`pick` on touch); -1 when none. */
  touchSlot = -1;
  readonly touchHeld = new Set<Action>();
  readonly touchPressed = new Set<Action>();
  readonly touchMove = { x: 0, y: 0 };
  touchDashHeld: TouchDashHold | null = null;
  /** Where the last tap on the world landed (screen pixels); `place` aims at it. */
  readonly touchTap = { x: 0, y: 0 };
  /** The touch use button in its hook state (Tender la mano, #1076, TOUCH.md §1.1): the `place` verb's hook on touch,
   *  kept apart from the tap on the world (which always places). `hit` is this frame's press, `held` the finger on it. */
  readonly hookTouch = { held: false, hit: false };
  /** The camera is out (the Instant Camera's photo mode, #499): two fingers on the look side pinch the zoom, and do not turn the view. */
  cameraMode = false;
  private pinchRatio = 1;
  /** Multiplies this frame's pinch by the ratio of the finger spread now to the spread before (touch.ts). */
  pinchBy(ratio: number) { if (Number.isFinite(ratio) && ratio > 0) this.pinchRatio *= ratio; }
  /** The pinch since it was last read, as a ratio (1 when none), and starts a new one. */
  takePinch(): number { const k = this.pinchRatio; this.pinchRatio = 1; return k; }
  private padHeld = new Set<number>();
  private padPrev = new Set<number>();
  private padMove = { x: 0, y: 0 };
  private padIndex = -1;
  private restartHold = new RestartHold();
  private doubleTap = new DoubleTap();
  private flick = new DoubleFlick();
  private gestureNow: Gesture | null = null;
  private suppressed = new Set<Action>();
  /** An Escape that leaves fullscreen is the browser's, not a menu key (issue #374). */
  private fullscreenEscape = new FullscreenEscape();
  private lastTouch = -1e9;
  private expectUnlock = false;
  private skipLookEvent = false;
  private lockAttempt = 0;
  private stickWake = 0;
  /** Fartlek and Child's Pose on the pad: the stick-click toggles (L3 running, R3 crouching). The run latch ends when the stick returns to centre. */
  private runLatch = false;
  private crouchLatch = false;
  private stickPushed = false;
  /** The left stick is at its edge this frame (the run on the pad). */
  private padEdge = false;
  /** Each newly opened practice has its own deliberate movement-press count. */
  private cardOpen = false;
  private practiceMovePresses = 0;
  private practicePadMovement = false;
  get practiceCardOpen(): boolean { return this.cardOpen; }
  set practiceCardOpen(open: boolean) {
    if (open !== this.cardOpen) {
      this.practiceMovePresses = 0;
      this.pressedWhileOpen.clear();
      this.closingKeys.clear();
    }
    this.cardOpen = open;
  }
  /** Keys pressed while the practice card was open and still down: their release closes the card (#865). */
  private pressedWhileOpen = new Set<string>();
  /** Keys whose release this frame completed a press made while the card was open (#865). */
  private closingKeys = new Set<string>();
  onBlur: (() => void) | null = null;
  lookDX = 0; lookDY = 0;
  locked = false;
  engaged = false;
  /** A full-screen layer of its own (the Sanctuary) is open: a click belongs to it and never captures the mouse. */
  modal = false;
  sensitivity = 0.0022;
  lookScale = 1;
  onPadChange: ((connected: boolean) => void) | null = null;

  constructor(private el: HTMLElement, isWorldInteractive: () => boolean = () => false) {
    addEventListener('keydown', e => {
      // Chrome and other browsers may reserve Ctrl+W without dispatching anything. Only cancel a
      // delivered plain Ctrl+W over this game's playing surface; no keyboard lock or navigation trap.
      if (e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey && !e.isComposing
        && e.key?.toLowerCase() === 'w' && e.cancelable && !e.defaultPrevented
        && this.playing && !this.modal && !this.practiceCardOpen && isWorldInteractive()
        && !document.hidden && document.hasFocus()) {
        const surface = (target: EventTarget | null) => target === this.el || target === document.body || target === document.documentElement;
        if ((surface(e.target) || e.target === document || e.target === window) && surface(document.activeElement)) {
          e.preventDefault();
          return; // the cancelled chord is not a W movement/double-tap either
        }
      }
      this.use('keyboard');
      const inFullscreen = typeof document !== 'undefined' && !!document.fullscreenElement;
      if (this.fullscreenEscape.takes(e.code, inFullscreen, performance.now())) return;
      if (!e.repeat && !this.keys.has(e.code)) {
        this.pressed.add(e.code);
        if (this.practiceCardOpen) this.pressedWhileOpen.add(e.code);
        if (BINDING.restart.keyboard.keys?.includes(e.code)) this.restartHold.press(performance.now());
      }
      this.keys.add(e.code);
      const dir = KEY_DIR[e.code];
      if (dir && !e.repeat && this.doubleTap.press(dir, performance.now() / 1000)) this.gesture('dash', dir, 'keyboard');
      if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) e.preventDefault();
    });
    addEventListener('keyup', e => {
      this.keys.delete(e.code);
      if (this.pressedWhileOpen.delete(e.code) && this.practiceCardOpen) {
        this.closingKeys.add(e.code);
        if (KEY_DIR[e.code]) this.practiceMovePresses++;
      }
      if (BINDING.restart.keyboard.keys?.includes(e.code)) this.restartHold.cancel();
    });
    addEventListener('blur', () => this.lost());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.lost(); });
    document.addEventListener('fullscreenchange', () => this.fullscreenEscape.changed(!!document.fullscreenElement, performance.now()));
    document.addEventListener('mousedown', e => {
      if (performance.now() - this.lastTouch < 1000) return;
      this.use('keyboard');
      if (!this.locked && !this.engaged) { if (!this.modal && capturesMouse(e.target)) this.lock(); return; }
      if (!this.mouse.has(e.button)) this.mousePressed.add(e.button);
      this.mouse.add(e.button);
    });
    addEventListener('mouseup', e => this.mouse.delete(e.button));
    // one step per WHEEL_STEP_MS: a free-spinning wheel must not skip carried slots
    addEventListener('wheel', e => {
      const s = Math.sign(e.deltaY), now = performance.now();
      if (s && now - this.lastWheel >= WHEEL_STEP_MS) { this.wheelHit.add(s); this.lastWheel = now; }
    }, { passive: true });
    document.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.el;
      // a card that is open (modal) keeps the cursor free: a lock that arrives while it is open (a request still pending
      // from play) is given back, so the mouse reaches its buttons and not the canvas (CARTOGRAPHER.md, #441 follow-up)
      // (it gives the lock back as unlockFor does: still playing, only the cursor is free)
      if (this.locked && this.modal) { this.giveBack(); return; }
      this.skipLookEvent = this.locked;
      if (!this.locked) {
        this.mouse.clear(); this.keys.clear(); this.touchDashHeld = null; this.restartHold.cancel();
        if (!this.expectUnlock) this.engaged = false;
      }
      this.expectUnlock = false;
    });
    addEventListener('mousemove', e => {
      if (!this.locked && !(this.engaged && current === 'keyboard')) return;
      // Firefox can report a jump for the first move after the lock is taken (measured from the
      // cursor's old spot), so that event is dropped and no single event may exceed LOOK_EVENT_MAX
      if (this.skipLookEvent) { this.skipLookEvent = false; return; }
      this.lookDX += clampLook(e.movementX) * this.lookScale; this.lookDY += clampLook(e.movementY) * this.lookScale;
    });
    addEventListener('touchstart', () => { this.lastTouch = performance.now(); this.use('touch'); }, { capture: true, passive: true });
    addEventListener('gamepadconnected', () => this.onPadChange?.(true));
    addEventListener('gamepaddisconnected', () => {
      this.padHeld.clear(); this.padIndex = -1;
      if (current === 'gamepad') this.engaged = false;
      this.onPadChange?.(false);
    });
    if (isTouchDevice()) this.use('touch');
  }

  get device() { return current; }


  /** Whether this frame's confirm came from a pointer (a touch, or a mouse button), not from a key or the pad (#375). */
  get pointerConfirm(): boolean {
    return this.touchPressed.has('confirm') || [...this.mousePressed].some(b => BINDING.confirm.keyboard.mouse?.includes(b));
  }

  get portrait() { return current === 'touch' && innerHeight > innerWidth; }

  get playing() { return this.locked || (this.engaged && !this.portrait); }

  use(d: Device) {
    if (d === current) return;
    current = d;
    for (const fn of deviceListeners) fn(d);
  }

  lock() {
    const attempt = ++this.lockAttempt;
    const fallback = () => {
      if (attempt === this.lockAttempt && !this.locked && !this.modal) this.engaged = true;
    };
    try {
      const p = this.el.requestPointerLock() as unknown as Promise<void> | undefined;
      p?.catch?.(fallback);
    } catch { fallback(); }
  }

  resume() {
    if (current === 'keyboard') { this.lock(); return; }
    // a tap that starts play asks for fullscreen; a refusal here stays quiet (the return button reports it)
    if (current === 'touch') void enterFullscreen(document);
    this.engaged = true;
    this.suppress(...BUTTON_ACTIONS);
    this.touchHeld.clear();
    this.touchDashHeld = null;
  }

  private lost() {
    this.keys.clear(); this.mouse.clear(); this.touchHeld.clear(); this.touchDashHeld = null; this.pressedWhileOpen.clear();
    this.runLatch = this.crouchLatch = this.stickPushed = false;
    this.touchMove.x = this.touchMove.y = 0;
    this.onBlur?.();
    this.release();
  }

  unlockFor() {
    if (!this.locked) return;
    this.giveBack();
  }

  /** Releases the pointer lock as a card needs it, and keeps playing: only the cursor is free. */
  private giveBack() {
    this.expectUnlock = true;
    this.engaged = true;
    document.exitPointerLock?.();
  }

  release() {
    this.lockAttempt++;
    this.engaged = false;
    this.mouse.clear(); this.keys.clear(); this.touchDashHeld = null; this.restartHold.cancel();
    if (this.locked) document.exitPointerLock?.();
  }

  suppress(...actions: Action[]) { for (const a of actions) this.suppressed.add(a); }

  /**
   * Suppresses the button actions bound to the keys that went down this frame or whose press completed this frame, and the
   * pad buttons that went down, until they are up: the press that closed a practice card does nothing else (#865). Latch
   * toggles are not suppressed here: they are not read while the card is open (`practiceCardOpen`), so a latch that was on
   * stays on.
   */
  suppressPressedInputs() {
    for (const a of BUTTON_ACTIONS) {
      const b = BINDING[a];
      if (b.keyboard.keys?.some(k => this.pressed.has(k) || this.closingKeys.has(k)) || b.gamepad.buttons?.some(i => this.padHeld.has(i) && !this.padPrev.has(i))) this.suppressed.add(a);
    }
  }

  /** Three distinct movement presses dismiss the card; jump/Escape and pad buttons remain explicit controls.
   * Presses begun before opening and keyboard repeats do not count. Pointer dismissal is handled on release. */
  get closesPractice(): boolean {
    if (!this.practiceCardOpen) return false;
    if (BINDING.jump.keyboard.keys?.some(k => this.closingKeys.has(k)) || this.closingKeys.has('Escape')) return true;
    if (this.practiceMovePresses >= 3 && [...this.closingKeys].some(k => KEY_DIR[k])) return true;
    if (this.practiceMovePresses >= 3 && this.practicePadMovement) return true;
    return [PAD.A, PAD.B].some(i => this.padHeld.has(i) && !this.padPrev.has(i));
  }

  get padPress(): boolean { return [...this.padHeld].some(i => !this.padPrev.has(i)); }

  swallowPresses() {
    this.suppress(...BUTTON_ACTIONS);
    this.endFrame();
  }

  /** Touch's crouch swipe (and any other toggle source): flips the crouch latch. */
  toggleCrouch() { this.crouchLatch = !this.crouchLatch; }

  /** Switches the crouch latch off: a crouch spent on a verb (stepping off a tame worm, #648) leaves the body standing. */
  releaseCrouch() { this.crouchLatch = false; }

  crouchSwitchPressed(): boolean {
    if (this.practiceCardOpen) return false;
    return !!BINDING.crouch.keyboard.toggle?.some(k => this.pressed.has(k));
  }

  private raw(a: Action): boolean {
    if (a === 'run' && (this.runLatch || this.padEdge)) return true;
    if (a === 'crouch' && this.crouchLatch) return true;
    const b = BINDING[a];
    if (b.keyboard.keys?.some(k => this.keys.has(k))) return true;
    if (b.keyboard.mouse?.some(m => this.mouse.has(m))) return true;
    if (b.gamepad.buttons?.some(i => this.padHeld.has(i))) return true;
    return this.touchHeld.has(a);
  }

  /** A gesture (dash) happened this frame: its action is hit, from the device that made it. */
  gesture(action: Action, dir: DashDir, device: Device) {
    this.gestureNow = { action, dir, device };
  }

  /** The direction of the dash gesture this frame, or null: the Player reads it when `hit('dash')`. */
  get dashDir(): DashDir | null {
    return this.gestureNow?.action === 'dash' ? this.gestureNow.dir : null;
  }

  private rawHit(a: Action): boolean {
    if (this.gestureNow?.action === a) return true;
    const b = BINDING[a];
    if (b.keyboard.keys?.some(k => this.pressed.has(k))) return true;
    if (b.keyboard.mouse?.some(m => this.mousePressed.has(m))) return true;
    if (b.keyboard.wheel && this.wheelHit.has(b.keyboard.wheel)) return true;
    if (b.gamepad.buttons?.some(i => this.padHeld.has(i) && !this.padPrev.has(i))) return true;
    return this.touchPressed.has(a);
  }

  /** The number key pressed this frame, 0 for `1` up to 8 for `9`; -1 when none was. */
  digit(): number {
    for (let i = 1; i <= 9; i++) if (this.pressed.has(`Digit${i}`)) return i - 1;
    return -1;
  }

  /** Keyboard restart is a hold; the pad and touch still use the menu's press actions. */
  keyboardRestartProgress(allowed: boolean) {
    return this.restartHold.progress(performance.now(), allowed && !this.suppressed.has('restart'));
  }

  held(a: Action) { return !this.suppressed.has(a) && this.raw(a); }

  hit(a: Action) { return !this.suppressed.has(a) && this.rawHit(a); }

  /** The right button pressed for the hook this frame, and held now, on any device (#1076): right click or LT (the `place`
   *  action's mouse and pad inputs; never the tap on the world), or the touch use button in its hook state. A suppressed
   *  `place` (a card open, a prompt) suppresses the hook too. */
  hookHit(): boolean {
    if (this.suppressed.has('place')) return false;
    return this.hookTouch.hit || (this.rawHit('place') && !this.touchPressed.has('place'));
  }
  hookHeld(): boolean {
    if (this.suppressed.has('place')) return false;
    return this.hookTouch.held || this.raw('place');
  }

  hitBy(a: Action): Device | null {
    if (this.suppressed.has(a)) return null;
    const b = BINDING[a];
    if (this.gestureNow?.action === a) return this.gestureNow.device;
    if (b.keyboard.keys?.some(k => this.pressed.has(k)) || b.keyboard.mouse?.some(m => this.mousePressed.has(m))) return 'keyboard';
    if (b.keyboard.wheel && this.wheelHit.has(b.keyboard.wheel)) return 'keyboard';
    if (b.gamepad.buttons?.some(i => this.padHeld.has(i) && !this.padPrev.has(i))) return 'gamepad';
    return this.touchPressed.has(a) ? 'touch' : null;
  }

  /** The walk direction. The key that closes a practice card on its release moves nothing on that frame (#865). */
  get move(): { x: number; y: number } {
    const k = (codes: readonly string[]) => codes.some(c => this.keys.has(c) && !this.closingKeys.has(c)) ? 1 : 0;
    let x = k(MOVE_KEYS.right) - k(MOVE_KEYS.left);
    let y = k(MOVE_KEYS.up) - k(MOVE_KEYS.down);
    x += this.padMove.x + this.touchMove.x;
    y += this.padMove.y + this.touchMove.y;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    return { x, y };
  }

  navigate(): { x: number; y: number } {
    const k = (codes: readonly string[], i: number) => codes.some(c => this.pressed.has(c)) || (this.padHeld.has(i) && !this.padPrev.has(i)) ? 1 : 0;
    return {
      x: k(NAV_KEYS.right, NAV_PAD.right) - k(NAV_KEYS.left, NAV_PAD.left),
      y: k(NAV_KEYS.down, NAV_PAD.down) - k(NAV_KEYS.up, NAV_PAD.up),
    };
  }

  touchLook(dx: number, dy: number) {
    this.lookDX += dx * TOUCH_LOOK_SPEED * this.lookScale / this.sensitivity;
    this.lookDY += dy * TOUCH_LOOK_SPEED * this.lookScale / this.sensitivity;
  }

  poll(dt: number) {
    // a press counts for a card only while that card is open: the presses of a closed card are forgotten (#865)
    if (!this.practiceCardOpen) this.pressedWhileOpen.clear();
    this.readPad(dt);
    this.practicePadMovement = this.practiceCardOpen && [PAD.UP, PAD.DOWN, PAD.LEFT, PAD.RIGHT].some(i => this.padHeld.has(i) && !this.padPrev.has(i));
    if (this.practicePadMovement) this.practiceMovePresses++;
    // a suppression lifts once the action is up AND its last press has been read (a fast click's press waits for the poll)
    for (const a of [...this.suppressed]) if (suppressionLifts(this.raw(a), this.rawHit(a))) this.suppressed.delete(a);
  }

  private readPad(dt: number) {
    this.padMove.x = this.padMove.y = 0;
    const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
    let pad: Gamepad | null = pads[this.padIndex] ?? null;
    if (!pad) {
      pad = null;
      for (const p of pads) if (p?.connected && p.mapping === 'standard') { pad = p; break; }
      this.padIndex = pad?.index ?? -1;
    }
    this.padPrev = this.padHeld;
    this.padHeld = new Set();
    this.padEdge = false;
    if (!pad) return;
    pad.buttons.forEach((b, i) => { if (b.pressed || b.value > PAD_TRIGGER) this.padHeld.add(i); });
    // the double flick reads the raw stick (no dead zone: the thresholds are the gesture's own)
    const flick = this.flick.update(pad.axes[0] ?? 0, pad.axes[1] ?? 0, performance.now() / 1000);
    const [mx, my] = deadzone(pad.axes[0] ?? 0, pad.axes[1] ?? 0);
    const [lx, ly] = deadzone(pad.axes[2] ?? 0, pad.axes[3] ?? 0);
    const stick = Math.max(Math.hypot(mx, my), Math.hypot(lx, ly));
    const woke = stick > PAD_WAKE && this.stickWake <= PAD_WAKE;
    this.stickWake = stick;
    if (woke || [...this.padHeld].some(i => !this.padPrev.has(i))) this.use('gamepad');
    this.padEdge = Math.hypot(pad.axes[0] ?? 0, pad.axes[1] ?? 0) >= STICK_RUN_EDGE;
    if (current !== 'gamepad') return;
    if (flick) this.gesture('dash', flick, 'gamepad');
    // the stick-clicks toggle; the run ends once the stick is back at centre after being pushed
    // while a practice card is open its press closes the card instead (#865)
    if (!this.practiceCardOpen && this.padHeld.has(PAD.LS) && !this.padPrev.has(PAD.LS)) this.runLatch = !this.runLatch;
    if (!this.practiceCardOpen && this.padHeld.has(PAD.RS) && !this.padPrev.has(PAD.RS)) this.crouchLatch = !this.crouchLatch;
    const pushed = mx !== 0 || my !== 0;
    if (this.stickPushed && !pushed) this.runLatch = false;
    this.stickPushed = pushed;
    this.padMove.x = mx; this.padMove.y = -my;
    this.lookDX += lookCurve(lx) * PAD_LOOK_SPEED * this.lookScale * dt / this.sensitivity;
    this.lookDY += lookCurve(ly) * PAD_LOOK_SPEED * 0.75 * this.lookScale * dt / this.sensitivity;
  }

  rumble(strength: number, ms: number) {
    if (current === 'gamepad') {
      const pad = navigator.getGamepads?.()[this.padIndex] as (Gamepad & { vibrationActuator?: { playEffect?: (t: string, p: object) => Promise<unknown> } }) | null;
      pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * 0.6 })?.catch?.(() => {});
    } else if (current === 'touch') navigator.vibrate?.(Math.round(ms * strength));
  }

  endFrame() {
    this.pressed.clear(); this.closingKeys.clear(); this.mousePressed.clear(); this.touchPressed.clear(); this.wheelHit.clear();
    this.hookTouch.hit = false;
    this.gestureNow = null;
    this.lookDX = 0; this.lookDY = 0;
  }
}

export type BodyInput = Pick<Input, 'lookDX' | 'lookDY' | 'sensitivity' | 'held' | 'hit' | 'dashDir' | 'move' | 'touchDashHeld'>;
