// The title preview uses the existing snapshot, not another storage key or the live Game.
import type { RunSnapshot } from '../save/run-snapshot';

export const BACKDROP_FLAG = 'resume-backdrop';
const DRAW_EVENT = 'roots:draw-resume-backdrop';
const READY_MESSAGE = 'roots:resume-backdrop-ready';
const BOOT_LIMIT = 30_000;
const DRAW_LIMIT = 30_000;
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
  // Match the parent renderer's classic comparison without carrying gameplay/debug flags into the preview.
  const classic = url.searchParams.get('lighting') === 'classic';
  url.search = '';
  url.hash = '';
  url.searchParams.set(BACKDROP_FLAG, '');
  if (classic) url.searchParams.set('lighting', 'classic');
  const language = document.documentElement.lang;
  if (language) url.searchParams.set('lang', language);
  frame.src = url.href;

  let timeout = setTimeout(forgetFrame, BOOT_LIMIT);
  function forgetFrame() {
    clearTimeout(timeout);
    removeEventListener('message', onReady);
    frame.remove();
  }
  function onReady(event: MessageEvent) {
    const child = frame.contentWindow;
    if (event.origin !== location.origin || !child || event.source !== child || event.data !== READY_MESSAGE) return;
    removeEventListener('message', onReady);
    clearTimeout(timeout);
    timeout = setTimeout(forgetFrame, DRAW_LIMIT);
    const done: DrawRequest['done'] = source => {
      if (!frame.isConnected) return;
      try {
        if (!source?.width || !source.height) return;
        display.width = source.width;
        display.height = source.height;
        const ctx = display.getContext('2d');
        if (ctx) {
          ctx.drawImage(source, 0, 0);
          view?.after(display);
        }
      } finally { forgetFrame(); }
    };
    // A copy in memory; copy the pixels synchronously before WebGL clears its drawing buffer.
    child.dispatchEvent(new CustomEvent<DrawRequest>(DRAW_EVENT, {
      detail: { snapshot: structuredClone(snapshot), done },
    }));
  }
  // The draw listener becomes ready before window.load. Unrelated assets must not gate the preview.
  addEventListener('message', onReady);
  view.after(frame);
  return () => {
    forgetFrame();
    display.remove();
  };
}

/** The preview document never boots the real game flow, attaches saves, or receives input. */
export function listenForBackdrop(draw: (request: DrawRequest) => void): void {
  addEventListener(DRAW_EVENT, event => draw((event as CustomEvent<DrawRequest>).detail), { once: true });
  parent.postMessage(READY_MESSAGE, location.origin);
}
