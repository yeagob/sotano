// The menu's Continue, Save and Load (issues #504, #497; docs/design/not-built/progression/RUN-SAVE.md §11, §12).
// - Continue leads the title only while a run of this build is saved whole (RunAutosave.open says so). It rebuilds that
//   run behind the spinner and starts play. Play asks first whenever a run is stored (even one Continue could not
//   rebuild), because a new run replaces the stored one.
// - Save to file downloads one `.rootsave` file: the save record, the photos and the saved run (file.ts envelope).
// - Load from file opens the system's file picker. When the file's run would replace a run here (one saved, or one under
//   way), the replace-save page asks first and nothing is written before the answer (RUN-SAVE §11). Agreed, the file's
//   progress is merged into this one (never lowered) and its run starts. A refused rebuild never deletes the stored run
//   (save-flow.ts).
// Every outcome is written in the page's status line (an Inline hint): toasts are hidden while the menu shows.

import { downloadBlob } from './download';
import { locale, onLocaleChange, t, type MessageKey, type Params } from '../i18n';
import { pageSpinner } from '../realms/spinner';
import { decodeSave, encodeSave, FILE_LIMITS } from '../save/file';
import type { RunAutosave, SavedRun } from '../save/run-autosave';
import { runPart, SAVE_ACCEPT, SAVE_MIME, saveFileName } from '../save/run-part';
import type { RunSnapshot } from '../save/run-snapshot';
import type { Game } from './game';
import type { LoadedMeta, MetaStore } from './meta';
import { applyImport, prepareImport, resumeSaved, type ImportStep } from './save-flow';

export interface SaveMenuDeps {
  readonly game: Game;
  readonly autosave: RunAutosave;
  /** The save record's store and the album's (main.ts): the export reads them as they are stored now. */
  readonly metaStore: MetaStore;
  readonly photoStore: MetaStore;
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Gives the spinner a frame to show before a long synchronous rebuild. */
const nextPaint = () => new Promise<void>(done => requestAnimationFrame(() => setTimeout(done, 0)));

export function initSaveMenu(deps: SaveMenuDeps, opened: Promise<SavedRun>, entry?: { enter(): boolean; consume(): void }): void {
  const { game, autosave } = deps;
  const overlay = document.getElementById('overlay');
  const continueBtn = document.getElementById('continue-run');
  const preview = document.getElementById('continue-preview');
  const play = document.getElementById('play');
  const playNew = document.getElementById('play-new');
  const exportBtn = document.getElementById('save-export');
  const importBtn = document.getElementById('save-import');
  const runLine = document.getElementById('save-run');
  const statusLine = document.getElementById('save-status');
  const replaceTitle = document.getElementById('replace-title');
  const replaceHint = document.getElementById('replace-hint');
  const replaceKeep = document.getElementById('replace-keep');
  if (!overlay || !continueBtn || !play || !exportBtn || !importBtn) return;
  const spinner = pageSpinner();

  let resumable: RunSnapshot | null = null;
  let newer = false;
  let status: { key: MessageKey; params?: Params } | null = null;
  let busy = false;
  let meditationPending = entry !== undefined;
  let entryRead = !meditationPending;
  const consumeEntry = () => { if (!meditationPending) return; meditationPending = false; entry?.consume(); };
  const enterMeditation = () => { const entered = entry?.enter(); consumeEntry(); render(); return entered; };
  /** A file whose run waits for the player's answer on the replace-save page; nothing of it is written yet. */
  let pending: Extract<ImportStep, { kind: 'ready' }> | null = null;

  /** The replace-save page asks one of two questions: Play over a saved run, or a file's run over the run here. */
  const question = (mode: 'play' | 'import' | 'meditation') => {
    const keys: [HTMLElement | null, MessageKey][] = mode === 'meditation'
      ? [[replaceTitle, 'save.meditationNew'], [replaceHint, 'save.meditationReplaceHint'], [replaceKeep, 'save.keep'], [playNew, 'save.meditationNew']]
      : mode === 'play'
      ? [[replaceTitle, 'save.playNew'], [replaceHint, 'save.replaceHint'], [replaceKeep, 'save.keep'], [playNew, 'save.playNew']]
      : [[replaceTitle, 'save.loadRun'], [replaceHint, 'save.importReplaceHint'], [replaceKeep, 'save.keepRun'], [playNew, 'save.loadRun']];
    for (const [el, key] of keys) if (el) { el.dataset.i18n = key; el.textContent = t(key); }
  };

  const render = () => {
    const show = resumable !== null && !game.hud.menu.started;
    continueBtn.hidden = !show;
    if (show) overlay.dataset.savedRun = ''; else delete overlay.dataset.savedRun;
    // the resume preview (#519): what Continue would resume, shown only while Continue is offered
    if (preview) {
      preview.hidden = !show || !resumable;
      preview.textContent = show && resumable
        ? t('save.resumePreview', {
          floor: resumable.header.floor,
          minutes: Math.max(0, Math.round(resumable.header.playMs / 60_000)),
          date: new Date(resumable.header.savedAt).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }),
        })
        : '';
    }
    const h = autosave.header;
    if (runLine) {
      runLine.textContent = newer ? t('save.runsNotSaved')
        : h ? t('save.savedRun', { floor: h.floor, time: new Date(h.savedAt).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' }) })
        : t('save.noRun');
    }
    if (statusLine) statusLine.textContent = status ? t(status.key, status.params) : '';
  };
  const say = (key: MessageKey | null) => { status = key ? { key } : null; render(); };
  onLocaleChange(render);
  render();

  void opened.then(saved => {
    if (saved.kind === 'resumable' && !game.hud.menu.started) resumable = saved.snapshot;
    if (saved.kind === 'readOnly') newer = true;
    if (saved.kind === 'unsupported') status = { key: 'save.runUnsupportedKept' };
    if (saved.kind === 'discarded') status = { key: 'save.runDiscarded' };
    render();
    // the title's first button is Continue while a run is saved (RUN-SAVE §16.7)
    if (resumable && document.activeElement === document.body) continueBtn.focus({ preventScroll: true });
    entryRead = true;
    if (!meditationPending) return;
    if (autosave.header !== null) {
      question('meditation');
      game.hud.menu.open('replace-save', play);
    } else enterMeditation();
  });

  /**
   * Rebuilds a saved run behind the spinner and starts play. A refused run never deletes the stored run (save-flow.ts):
   * after a refused Continue it stays until a new run saves over it; after a refused file, Continue is offered again.
   */
  const playSaved = async (s: RunSnapshot, origin: 'continue' | 'import'): Promise<boolean> => {
    const before = resumable;
    const runUnderWay = game.hud.menu.started;
    spinner.show();
    await nextPaint();
    const out = await resumeSaved(s, { game, autosave, origin, runUnderWay });
    spinner.hide();
    resumable = out.ok || origin === 'continue' || runUnderWay ? null : before;
    if (out.ok) {
      status = null;
      render();
      game.act('resume');
    } else {
      status = { key: origin === 'continue' ? 'save.runFailed' : 'save.fileRunFailed' };
      render();
      if (origin === 'continue') game.hud.menu.open('saves');
    }
    return out.ok;
  };

  continueBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (busy || !resumable || !entryRead) return;
    consumeEntry();
    busy = true;
    void playSaved(resumable, 'continue').finally(() => { busy = false; });
  });

  // Play over a stored run asks first: the new run's first save would replace it (RUN-SAVE §16.7). It asks whenever a
  // run is stored, also when it cannot be resumed (after a refused Continue), so a declined Play never loses it.
  play.addEventListener('click', e => {
    if (!entryRead) { e.stopPropagation(); return; }
    if (meditationPending) { e.stopPropagation(); question('meditation'); game.hud.menu.open('replace-save', play); return; }
    if (autosave.header === null || game.hud.menu.started) return;
    e.stopPropagation();
    pending = null;
    question('play');
    game.hud.menu.open('replace-save', play);
  });
  // a file's run, declined: nothing was written; back to the Save and load page
  replaceKeep?.addEventListener('click', e => {
    consumeEntry();
    if (!pending) return; // the Play question: its data-page-link goes home
    e.stopPropagation();
    pending = null;
    game.hud.menu.back();
    say('save.importKept');
  });
  playNew?.addEventListener('click', e => {
    e.stopPropagation();
    if (!entryRead) return;
    if (meditationPending && !pending) {
      if (busy) return;
      busy = true;
      autosave.allowReplacingOlder();
      void autosave.discard().then(() => {
        resumable = null;
        game.hud.menu.home();
        if (!enterMeditation()) game.act('resume');
      }).finally(() => { busy = false; });
      return;
    }
    if (pending) {
      // busy (an export or a rebuild in flight): the agreed file stays pending on this page, to be pressed again
      if (busy) return;
      const step = pending;
      pending = null;
      busy = true;
      game.hud.menu.back();
      void finishImport(step).finally(() => { busy = false; });
      return;
    }
    resumable = null;
    autosave.allowReplacingOlder();
    void autosave.discard();
    render();
    game.act('resume');
  });

  exportBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (busy) return;
    busy = true;
    void exportSave().finally(() => { busy = false; });
  });

  if (entry) game.hud.menu.whenLeft(['replace-save'], () => { if (!busy) consumeEntry(); });

  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = SAVE_ACCEPT;
  picker.hidden = true;
  overlay.appendChild(picker);
  importBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (busy) return;
    picker.value = '';
    picker.click();
  });
  picker.addEventListener('click', e => e.stopPropagation());
  picker.addEventListener('change', () => {
    const file = picker.files?.[0];
    if (!file || busy) return;
    busy = true;
    void importSave(file).finally(() => { busy = false; });
  });

  // the tab hidden or closed: a calm moment is saved and the writes in flight are flushed, best effort (RUN-SAVE §10)
  const leave = () => {
    if (game.hud.menu.started) autosave.saveNow(game);
    void autosave.flush();
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  addEventListener('pagehide', leave);

  async function exportSave() {
    try {
      // the menu is open: this moment is saved first when it is calm, so the file holds the run as it stands
      if (game.hud.menu.started) autosave.saveNow(game);
      const run = await autosave.savedRun();
      const bytes = await encodeSave({ meta: storedOr(deps.metaStore, () => recordOf(game.saveRecord)), photos: storedOr(deps.photoStore, () => game.album.cache), run: run ? runPart(run) : undefined });
      if (bytes.byteLength > FILE_LIMITS.maxBytes) { say('save.exportFailed'); return; }
      download(bytes, saveFileName(new Date()));
      say('save.exported');
    } catch (err) {
      console.error('[save] export failed', err);
      say('save.exportFailed');
    }
  }

  async function importSave(file: File) {
    try {
      if (file.size > FILE_LIMITS.maxBytes) { say('save.tooLarge'); return; }
      const decoded = await decodeSave(new Uint8Array(await file.arrayBuffer()));
      if (!decoded.ok) { say(`save.${decoded.reason}` as MessageKey); return; }
      const step = prepareImport(decoded, { game, autosave, runUnderWay: game.hud.menu.started });
      if (step.kind === 'done') { say(step.key); return; }
      if (step.ask) {
        // RUN-SAVE §11: the file's run would replace a run here, so the player answers first; nothing is written yet
        pending = step;
        question('import');
        say(null);
        game.hud.menu.open('replace-save', importBtn);
        return;
      }
      await finishImport(step);
    } catch (err) {
      console.error('[save] import failed', err);
      say('save.corrupt');
    }
  }

  /** Writes an import the player agreed to (or that asked nothing): the progress, the photos, then its run. */
  async function finishImport(step: Extract<ImportStep, { kind: 'ready' }>) {
    try {
      const out = applyImport(step, { game, metaStore: deps.metaStore, autosave, runUnderWay: game.hud.menu.started });
      if ('run' in out) await playSaved(out.run, 'import');
      else say(out.key);
    } catch (err) {
      console.error('[save] import failed', err);
      say('save.corrupt');
    }
  }
}

/** The record or album as its store holds it (parsed), or the tab's own when the store is empty or unreadable. */
function storedOr(store: MetaStore, fallback: () => unknown): unknown {
  try {
    const raw = store.read();
    const parsed: unknown = raw === null ? null : JSON.parse(raw);
    return isObj(parsed) ? parsed : fallback();
  } catch {
    return fallback();
  }
}

/** The tab's record as the store would hold it: the plain record, without the read-only mark. */
function recordOf(meta: Readonly<LoadedMeta>): unknown {
  const { readOnly: _readOnly, ...plain } = meta;
  return JSON.parse(JSON.stringify(plain));
}

function download(bytes: Uint8Array, name: string) {
  downloadBlob(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: SAVE_MIME }), name);
}
