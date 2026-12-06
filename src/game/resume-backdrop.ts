// The title preview uses the existing snapshot, not another storage key or the live Game.
import type { RunSnapshot } from '../save/run-snapshot';

export const BACKDROP_FLAG = 'resume-backdrop';
const DRAW_EVENT = 'roots:draw-resume-backdrop';
const LOAD_LIMIT = 12_000;
type DrawRequest = { snapshot: RunSnapshot; done: (source?: HTMLCanvasElement) => void };

/** Mount a temporary same-origin view and keep just its rendered pixels under the title. */
export function showResumeBackdrop(snapshot: RunSnapshot): () => void {
  const view = document.getElementById('game');
  if (!view) return () => {};
  const frame = document.createElement('iframe');
  frame.title = '';
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.className = 'resume-backdrop-source';
  const display = document.createElement('canvas');
  display.id = 'resume-backdrop';
  display.setAttribute('aria-hidden', 'true');
  const url = new URL(location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set(BACKDROP_FLAG, '');
  const language = document.documentElement.lang;
  if (language) url.searchParams.set('lang', language);
  frame.src = url.href;

  let cancelled = false;
  const forgetFrame = () => { clearTimeout(timeout); frame.remove(); };
  const timeout = setTimeout(forgetFrame, LOAD_LIMIT);
  frame.addEventListener('load', () => {
    if (cancelled || !frame.contentWindow) return;
    const done: DrawRequest['done'] = source => {
      if (cancelled || !frame.isConnected) return;
      if (source && source.width && source.height) {
        display.width = source.width;
        display.height = source.height;
        const ctx = display.getContext('2d');
        if (ctx) {
          ctx.drawImage(source, 0, 0);
          view.after(display);
        }
      }
      forgetFrame();
    };
    // This is a cloned in-memory copy, and the callback copies pixels before WebGL clears the drawing buffer.
    frame.contentWindow.dispatchEvent(new CustomEvent<DrawRequest>(DRAW_EVENT, {
      detail: { snapshot: structuredClone(snapshot), done },
    }));
  }, { once: true });
  view.after(frame);
  return () => {
    cancelled = true;
    forgetFrame();
    display.remove();
  };
}

/** The preview document never boots the real game flow, attaches saves, or receives input. */
export function listenForBackdrop(draw: (request: DrawRequest) => void): void {
  addEventListener(DRAW_EVENT, event => draw((event as CustomEvent<DrawRequest>).detail), { once: true });
}
