import { fx } from '../core/fx';

const excerpts = [
  ['Your roots hold you steady, but they don’t decide how far you can grow.', 'Las raíces te sostienen, pero no marcan hasta dónde puedes crecer.'],
  ['Above and below are the same journey.', 'Arriba y abajo son el mismo viaje.'],
  ['What calms also builds.', 'Lo que calma, también construye.'],
] as const;

export const bootStages = ['module', 'atlas', 'world', 'frame'] as const;
export type BootStage = (typeof bootStages)[number];

export function bootScreen(doc: Document = document) {
  const panel = doc.getElementById('loading');
  const bar = doc.querySelector<HTMLProgressElement>('#loading-progress');
  const quote = doc.getElementById('loading-quote');
  const error = doc.getElementById('loading-error');
  const retry = doc.querySelector<HTMLButtonElement>('#loading-retry');
  const excerpt = excerpts[Math.floor(fx.random() * excerpts.length)]!;
  let completed = 0;
  let failed = false;
  retry?.addEventListener('click', () => doc.defaultView?.location.reload());

  return {
    describe(spanish: boolean) {
      if (quote) quote.textContent = `«… ${excerpt[spanish ? 1 : 0]} …»`;
    },
    complete(stage: BootStage) {
      if (!panel || !bar || panel.dataset.mode !== 'boot' || failed) return;
      const next = bootStages.indexOf(stage) + 1;
      if (next !== completed + 1) return;
      bar.max = bootStages.length;
      bar.value = completed = next;
    },
    fail(message: string) {
      if (!panel || failed) return;
      failed = true;
      panel.classList.remove('hide');
      panel.classList.add('failed');
      if (error) error.textContent = message;
      if (retry) retry.hidden = false;
    },
  };
}

/** Let the browser paint the current milestone before starting synchronous work. */
export function paintBootStage(): Promise<void> {
  if (document.hidden) return Promise.resolve();
  return new Promise(resolve => {
    const timeout = setTimeout(resolve, 120);
    requestAnimationFrame(() => { clearTimeout(timeout); setTimeout(resolve); });
  });
}
