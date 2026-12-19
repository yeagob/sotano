// The always-on FPS counter of the ?test bench (docs/testing/TEST-BENCH.md): one small box in the top-left corner, under the
// status line, on every screen. FrameWindow is the measuring, with no DOM and no allocation per frame; mountFpsCounter draws
// it about twice a second, from the frame time (dt) that main.ts's loop already has, so no second timer runs.

import { onLocaleChange, t } from '../i18n';
import { testBenchOn } from './test-bench';

/** The frames kept for the window. A fixed ring, so a frame never allocates. */
const CAPACITY = 512;
/** The span the frames are measured over, in seconds. */
const WINDOW_S = 1;
/** How often the text is written, in seconds (about 2 Hz). */
const REDRAW_S = 0.5;

/** The frames of the last second, as frame times in seconds. Pure: no DOM, no clock of its own. */
export class FrameWindow {
  private readonly times = new Float64Array(CAPACITY);
  private head = 0;
  private count = 0;
  private total = 0;

  /** Adds one frame's time (seconds) and drops the oldest frames that fall outside the window. */
  add(dt: number): void {
    if (this.count === CAPACITY) {
      this.total -= this.times[this.head];
      this.head = (this.head + 1) % CAPACITY;
      this.count--;
    }
    this.times[(this.head + this.count) % CAPACITY] = dt;
    this.count++;
    this.total += dt;
    while (this.count > 1 && this.total > WINDOW_S) {
      this.total -= this.times[this.head];
      this.head = (this.head + 1) % CAPACITY;
      this.count--;
    }
  }

  /** Frames per second over the window, rounded; 0 before any frame. */
  fps(): number {
    return this.total > 0 ? Math.round(this.count / this.total) : 0;
  }

  /** The longest frame in the window, in whole milliseconds. */
  worstMs(): number {
    let worst = 0;
    for (let i = 0; i < this.count; i++) {
      const v = this.times[(this.head + i) % CAPACITY];
      if (v > worst) worst = v;
    }
    return Math.round(worst * 1000);
  }
}

export interface FpsCounter {
  /** Called once per frame with the frame time in seconds. */
  frame(dt: number): void;
}

/** Mounts the counter only when the URL has ?test; without it nothing is created and nothing is drawn. */
export function mountFpsCounter(params: URLSearchParams): FpsCounter | null {
  if (!testBenchOn(params)) return null;
  const win = new FrameWindow();
  const box = document.createElement('div');
  box.id = 'test-fps';
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;left:12px;top:78px;z-index:70;pointer-events:none;padding:3px 6px;border-radius:4px;'
    + 'background:rgba(0,0,0,.55);color:#eee;font:12px/1.35 ui-monospace,Consolas,monospace;white-space:pre;';
  const fpsLine = document.createElement('div');
  const worstLine = document.createElement('div');
  box.append(fpsLine, worstLine);
  document.body.append(box);

  const draw = () => {
    fpsLine.textContent = t('test.fps', { n: win.fps() });
    worstLine.textContent = t('test.fps.worst', { ms: win.worstMs() });
  };
  onLocaleChange(draw);
  let since = 0;
  draw();
  return {
    frame(dt: number) {
      win.add(dt);
      since += dt;
      if (since < REDRAW_S) return;
      since = 0;
      draw();
    },
  };
}
