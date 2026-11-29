// The dimension as a realm (docs/architecture/REALMS.md, docs/design/built/levels/DIMENSION.md): its own page
// (dimension.html) in a frame over the game. Releasing it removes the frame, which ends the page: its renderer, its
// geometries and textures, its sound and its DOM all go with it. Nothing of it stays in the game's memory.

import { readDimensionMessage, type DimensionEvent } from '../dimension/bridge';
import type { LiveRealm } from './loader';

/** What the dimension needs from the page it opens in. The game passes the browser's; the tests pass a counting fake. */
export interface DimensionPage {
  /** Adds the frame on top of everything and gives it the keyboard. */
  mount(src: string): DimensionFrame;
  /** Listens to messages from frames; returns how to stop. */
  listen(fn: (data: unknown, from: unknown) => void): () => void;
}
export interface DimensionFrame {
  /** The frame's window, to tell its messages from any other's. */
  readonly source: unknown;
  remove(): void;
}

export interface DimensionHooks {
  /** The post-it of marks is complete (the dimension says so when it completes, and on every visit once it is). */
  complete(): void;
  /** The player flew into the return portal. */
  leave(): void;
}

/** How long the dimension may take to say it is ready before the game gives up and brings the player back. */
export const DIMENSION_READY_MS = 20000;

export const DIMENSION_SRC = 'dimension.html';

export class DimensionRealm implements LiveRealm {
  readonly kind = 'dimension' as const;
  private released = false;

  private constructor(private frame: DimensionFrame, private stop: () => void) {}

  /**
   * Opens the dimension and resolves once it says it is ready. Its later messages go to the hooks, until it is released.
   * Rejects (and removes the frame) if it is not ready within `readyMs`.
   */
  static open(page: DimensionPage, hooks: DimensionHooks, readyMs = DIMENSION_READY_MS, setTimer: (fn: () => void, ms: number) => unknown = setTimeout): Promise<DimensionRealm> {
    return new Promise((resolve, reject) => {
      let realm: DimensionRealm | null = null;
      let settled = false;
      const on = (event: DimensionEvent) => {
        if (event === 'ready') {
          if (!settled) { settled = true; resolve(realm!); }
          return;
        }
        if (!realm || realm.released) return;
        if (event === 'complete') hooks.complete();
        else hooks.leave();
      };
      const stop = page.listen((data, from) => {
        const event = readDimensionMessage(data);
        if (event && realm && from === realm.frame.source) on(event);
      });
      realm = new DimensionRealm(page.mount(DIMENSION_SRC), stop);
      setTimer(() => {
        if (settled) return;
        settled = true;
        realm!.release();
        reject(new Error('the dimension did not start'));
      }, readyMs);
    });
  }

  get open() { return !this.released; }

  release() {
    if (this.released) return;
    this.released = true;
    this.stop();
    this.frame.remove();
  }
}

/** The browser's page: a full-screen frame above the game, focused, and the window's messages. */
export function browserDimensionPage(doc: Document = document): DimensionPage {
  return {
    mount(src) {
      const f = doc.createElement('iframe');
      f.src = src;
      f.title = '';
      f.setAttribute('allow', 'fullscreen; gamepad');
      f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:40;background:transparent';
      doc.body.appendChild(f);
      f.focus();
      f.addEventListener('load', () => f.contentWindow?.focus(), { once: true });
      return {
        get source() { return f.contentWindow; },
        remove() { f.src = 'about:blank'; f.remove(); },
      };
    },
    listen(fn) {
      const h = (e: MessageEvent) => { if (e.origin === location.origin) fn(e.data, e.source); };
      addEventListener('message', h);
      return () => removeEventListener('message', h);
    },
  };
}
