import { localEgoReflection, egoCopy } from './narration';
import { decodeEgoLines, decodeEgoScript, egoLocale, isRecord, parseEgoRequest, EGO_VERSION, type EgoFixtureRequest, type EgoScript } from './protocol';
import './overlay.css';

export type EgoPreviewFailure = 'quota' | 'rate-limit' | 'timeout' | 'unavailable' | 'malformed';
export type EgoPreviewResult = { readonly kind: 'ready'; readonly script: EgoScript } |
  { readonly kind: 'blocked'; readonly reason: EgoPreviewFailure };
export type EgoPreviewRequest = (fixture: EgoFixtureRequest, signal: AbortSignal) => Promise<Response>;
const blocked = (reason: EgoPreviewFailure): EgoPreviewResult => ({ kind: 'blocked', reason });

/** An isolated, explicit synthetic QA runner. Never invoke this from public gameplay or pass a browser bearer secret. */
export async function prepareRequiredEgoPreview(
  language: string, request: EgoPreviewRequest, saved?: unknown, timeoutMs = 4250,
): Promise<EgoPreviewResult> {
  const script = decodeEgoScript(saved);
  // A prepared script resumes unchanged; a failed provider attempt may not silently complete in authored mode.
  if (script?.source === 'remote') {
    return { kind: 'ready', script };
  }
  const fixture = { version: EGO_VERSION, locale: egoLocale(language), fixture: 'roots-sample' } as const;
  const parsed = parseEgoRequest(fixture);
  if (!parsed) return blocked('malformed');
  const controller = new AbortController();
  const ms = Number.isFinite(timeoutMs) ? Math.min(4250, Math.max(1, Math.floor(timeoutMs))) : 4250;
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<EgoPreviewResult>(resolve => {
    timer = setTimeout(() => { controller.abort(); resolve(blocked('timeout')); }, ms);
  });
  const result = async (): Promise<EgoPreviewResult> => {
    try {
      const r = await request(fixture, controller.signal);
      if (r.status === 402) return blocked('quota');
      if (r.status === 429) return blocked('rate-limit');
      if (r.status === 408 || r.status === 504) return blocked('timeout');
      if (!r.ok) return blocked('unavailable');
      let raw: unknown;
      try {
        raw = await r.json();
      } catch {
        return blocked('malformed');
      }
      if (!isRecord(raw) || raw.version !== EGO_VERSION || !Array.isArray(raw.lines) ||
          !raw.lines.every(line => isRecord(line) && typeof line.evidence === 'string')) {
        return blocked('malformed');
      }
      const lines = decodeEgoLines({ lines: raw.lines.map(line => line.text) });
      if (!lines) return blocked('malformed');
      const base = localEgoReflection(fixture.locale, parsed.facts);
      return { kind: 'ready', script: { ...base, source: 'remote', beats: base.beats.map((b, i) => ({ ...b, line: lines[i] })) } };
    } catch {
      return blocked(controller.signal.aborted ? 'timeout' : 'unavailable');
    }
  };
  return Promise.race([timeout, result()]).finally(() => clearTimeout(timer));
}

export interface EgoPreviewFailureOptions {
  readonly retry: () => Promise<EgoPreviewResult>;
  /** True only when the host committed the checkpoint and accepted the exit. */
  readonly saveAndExit: () => boolean | Promise<boolean>;
  readonly onReady: (script: EgoScript) => void;
}

/** Present only after a failed required-preview request. User actions are the only retry mechanism. */
export function mountEgoPreviewFailure(container: HTMLElement, language: string, options: EgoPreviewFailureOptions) {
  const doc = container.ownerDocument;
  const es = egoLocale(language) === 'es';
  const restore = doc.activeElement;
  const dialog = doc.createElement('section');
  dialog.className = 'ego-dialogue slate';
  dialog.lang = es ? 'es' : 'en';
  dialog.dataset.menu = 'true';
  dialog.setAttribute('role', 'alertdialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'ego-preview-title');
  dialog.setAttribute('aria-describedby', 'ego-preview-status');
  const title = doc.createElement('h2');
  title.id = 'ego-preview-title';
  title.textContent = egoCopy(egoLocale(language)).title;
  const message = doc.createElement('p');
  message.id = 'ego-preview-status';
  message.setAttribute('role', 'status');
  const unavailable = es ? 'El relato del Ego no está disponible ahora.' : 'The Ego’s story is unavailable right now.';
  const group = doc.createElement('div');
  group.className = 'ego-dialogue__choices';
  const save = doc.createElement('button');
  save.type = 'button';
  save.textContent = es ? 'Guardar y salir' : 'Save and exit';
  const retry = doc.createElement('button');
  retry.type = 'button';
  retry.textContent = es ? 'Reintentar' : 'Retry';
  group.append(save, retry);
  dialog.append(title, message, group);
  message.textContent = unavailable;
  let disposed = false;
  let busy = false;
  function onKey(e: KeyboardEvent) {
    if (e.key === 'Tab') {
      e.preventDefault();
      if (!busy) (doc.activeElement === save ? retry : save).focus();
    }
  }
  const dispose = () => {
    disposed = true;
    doc.removeEventListener('keydown', onKey, true);
    dialog.remove();
    if (restore instanceof HTMLElement && restore.isConnected) restore.focus({ preventScroll: true });
  };
  const act = async (choice: 'save' | 'retry') => {
    if (disposed || busy) return;
    busy = save.disabled = retry.disabled = true;
    try {
      if (choice === 'save') {
        if (await options.saveAndExit()) { dispose(); return; }
      } else {
        const result = await options.retry();
        if (result.kind === 'ready') {
          if (!disposed) { dispose(); options.onReady(result.script); }
          return;
        }
      }
    } catch {
      // Saving and retrying fail closed; never imply that the checkpoint was stored.
    } finally {
      if (!disposed) {
        busy = save.disabled = retry.disabled = false;
        message.textContent = choice === 'save'
          ? (es ? 'No se pudo guardar la partida.' : 'The game could not be saved.')
          : unavailable;
        (choice === 'save' ? save : retry).focus();
      }
    }
  };
  save.onclick = () => { void act('save'); };
  retry.onclick = () => { void act('retry'); };
  container.append(dialog);
  doc.addEventListener('keydown', onKey, true);
  save.focus();
  return { dispose };
}
