// The menu's Continue, Save and Load (issues #504, #497; docs/design/not-built/progression/RUN-SAVE.md §11, §12).
// - Continue leads the title only while a run of this build is saved whole (RunAutosave.open says so). It rebuilds that
//   run behind the spinner and starts play. Play then asks first, because a new run replaces the saved one.
// - Save to file downloads one `.rootsave` file: the save record, the photos and the saved run (file.ts envelope).
// - Load from file opens the system's file picker. The file's progress is merged into this one (never lowered); its run,
//   if any, replaces the saved run and starts at once. The page's line says so before the picker opens.
// Every outcome is written in the page's status line (an Inline hint): toasts are hidden while the menu shows.

import { locale, onLocaleChange, t, type MessageKey, type Params } from '../i18n';
import { pageSpinner } from '../realms/spinner';
import { decodeSave, encodeSave, FILE_LIMITS } from '../save/file';
import type { RunAutosave, SavedRun } from '../save/run-autosave';
import { runFromPart, runPart, SAVE_ACCEPT, SAVE_MIME, saveFileName } from '../save/run-part';
import type { RunSnapshot } from '../save/run-snapshot';
import { planImport } from '../save/transfer';
import type { Game } from './game';
import { saveMeta, type LoadedMeta, type MetaStore } from './meta';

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

export function initSaveMenu(deps: SaveMenuDeps, opened: Promise<SavedRun>): void {
  const { game, autosave } = deps;
  const overlay = document.getElementById('overlay');
  const continueBtn = document.getElementById('continue-run');
  const play = document.getElementById('play');
  const playNew = document.getElementById('play-new');
  const exportBtn = document.getElementById('save-export');
  const importBtn = document.getElementById('save-import');
  const runLine = document.getElementById('save-run');
  const statusLine = document.getElementById('save-status');
  if (!overlay || !continueBtn || !play || !exportBtn || !importBtn) return;
  const spinner = pageSpinner();

  let resumable: RunSnapshot | null = null;
  let newer = false;
  let status: { key: MessageKey; params?: Params } | null = null;
  let busy = false;

  const render = () => {
    const show = resumable !== null && !game.hud.menu.started;
    continueBtn.hidden = !show;
    if (show) overlay.dataset.savedRun = ''; else delete overlay.dataset.savedRun;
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
    if (saved.kind === 'discarded') status = { key: 'save.runDiscarded' };
    render();
    // the title's first button is Continue while a run is saved (RUN-SAVE §16.7)
    if (resumable && document.activeElement === document.body) continueBtn.focus({ preventScroll: true });
  });

  /** Rebuilds a saved run behind the spinner and starts play. A refused run leaves a fresh run and says why. */
  const playSaved = async (s: RunSnapshot): Promise<boolean> => {
    spinner.show();
    await nextPaint();
    let ok = false;
    try {
      ok = game.resume(s).ok;
    } catch (err) {
      console.error('[save] resume failed', err);
    }
    if (!ok) game.newRun(); // a refused save is deleted by the new run (RUN-SAVE §9.2)
    spinner.hide();
    resumable = null;
    if (ok) {
      autosave.adopt(s);
      status = null;
      render();
      game.act('resume');
    } else {
      status = { key: 'save.runDiscarded' };
      render();
      game.hud.menu.open('saves');
    }
    return ok;
  };

  continueBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (busy || !resumable) return;
    busy = true;
    void playSaved(resumable).finally(() => { busy = false; });
  });

  // Play over a saved run asks first: the new run's first save would replace it (RUN-SAVE §16.7)
  play.addEventListener('click', e => {
    if (!resumable || game.hud.menu.started) return;
    e.stopPropagation();
    game.hud.menu.open('replace-save', play);
  });
  playNew?.addEventListener('click', e => {
    e.stopPropagation();
    resumable = null;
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
      const plan = planImport(decoded, {
        meta: game.saveRecord as LoadedMeta,
        photos: game.album.cache,
        hasRun: autosave.header !== null,
        runUnderWay: game.hud.menu.started,
        savedRun: autosave.newerHeader ?? autosave.header,
      });
      if (!plan.ok) { say(plan.reason === 'newer' ? 'save.newer' : 'save.readOnly'); return; }
      // the progress: merged with the store (never lowered) and taken over by this tab; the photos: the union
      const merged = saveMeta(plan.meta, deps.metaStore);
      if (merged) game.adoptRecord(merged);
      game.album.replace(plan.photos);
      if (plan.run === 'replace') {
        const s = runFromPart(decoded.run);
        if (!s) { say('save.runDiscarded'); return; }
        await playSaved(s);
        return;
      }
      say(plan.run === 'runNewer' ? 'save.runNewer' : plan.run === 'runDiscarded' ? 'save.runDiscarded' : plan.run === 'localRunNewer' ? 'save.localRunNewer' : 'save.loadedProgress');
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
  const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: SAVE_MIME }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.hidden = true;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
