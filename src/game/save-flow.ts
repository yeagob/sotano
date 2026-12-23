// The run-level steps of Continue and Load from file (issues #504, #497; RUN-SAVE §9.2, §11, §17). No DOM: save-menu.ts
// shows the spinner, the question and the status line; this module decides and writes, so a whole Game can test it.
// Two rules it keeps (sotano-persistence rules 10 to 13):
// - an import whose run replaces one here (a run saved, or a run under way) writes nothing until the player agrees:
//   prepareImport only plans, applyImport merges the progress and the photos, and is called after the answer;
// - a refused rebuild (Continue or a file's run) never deletes the stored run: the fallback run is started with
//   `keepSaved`, and the stored run is replaced only when a new run saves over it, after it has really started.

import type { MessageKey } from '../i18n';
import type { RunAutosave } from '../save/run-autosave';
import { withoutRetiredPotions } from '../save/retired-potions';
import { runFromPart } from '../save/run-part';
import type { ResumeResult, RunSnapshot } from '../save/run-snapshot';
import { planImport, type ImportPlan, type OkDecode } from '../save/transfer';
import type { Game } from './game';
import { saveMeta, type LoadedMeta, type MetaStore } from './meta';

/** The parts of the Game the flow uses. */
export type FlowGame = Pick<Game, 'saveRecord' | 'album' | 'adoptRecord' | 'resume' | 'newRun' | 'snapshot'>;

export type OkPlan = Extract<ImportPlan, { ok: true }>;

/**
 * The first step of a file import, which writes nothing:
 * - `done`: the file is refused whole (nothing is merged), with the line to show;
 * - `ready`: what applyImport will write, the file's run to start (null when it holds none to start), and whether the
 *   player is asked first (RUN-SAVE §11: a run is saved here, or one is under way).
 */
export type ImportStep =
  | { readonly kind: 'done'; readonly key: MessageKey }
  | { readonly kind: 'ready'; readonly plan: OkPlan; readonly run: RunSnapshot | null; readonly ask: boolean };

export function prepareImport(decoded: OkDecode, deps: { game: FlowGame; autosave: RunAutosave; runUnderWay: boolean }): ImportStep {
  const { game, autosave } = deps;
  const plan = planImport(decoded, {
    meta: game.saveRecord as LoadedMeta,
    photos: game.album.cache,
    hasRun: autosave.header !== null,
    runUnderWay: deps.runUnderWay,
    savedRun: autosave.newerHeader ?? autosave.header,
  });
  if (!plan.ok) return { kind: 'done', key: plan.reason === 'newer' ? 'save.newer' : 'save.readOnly' };
  const run = plan.run === 'replace' ? runFromPart(decoded.run) : null;
  // a run part that does not read whole replaces nothing, so nothing needs asking
  return { kind: 'ready', plan, run, ask: plan.needsQuestion && run !== null };
}

/**
 * The second step, after the player agreed (or nothing needed asking): the progress is merged with the store (never
 * lowered) and taken over by the tab, the photos become the union. Returns the run to start, or the line to show.
 * When the file's run would replace a run under way, that run is saved first, at this moment; when the moment is not
 * calm it cannot be saved, so nothing of the file is written and the run here and the stored run stay as they were.
 */
export function applyImport(step: Extract<ImportStep, { kind: 'ready' }>, deps: { game: FlowGame; metaStore: MetaStore; autosave: RunAutosave; runUnderWay: boolean }): { run: RunSnapshot } | { key: MessageKey } {
  const { game } = deps;
  if (step.run && deps.runUnderWay && !deps.autosave.saveNow(game)) return { key: 'save.importNotCalm' };
  const merged = saveMeta(step.plan.meta, deps.metaStore);
  if (merged) game.adoptRecord(merged);
  game.album.replace(step.plan.photos);
  if (step.run) return { run: step.run };
  const r = step.plan.run;
  return { key: r === 'replace' || r === 'runDiscarded' ? 'save.runDiscarded' : r === 'runNewer' ? 'save.runNewer' : r === 'localRunNewer' ? 'save.localRunNewer' : 'save.loadedProgress' };
}

/** Refusals `Game.resume` gives before it touches the world (`begin`): the run in memory is then as it was. */
const BEFORE_BEGIN: ReadonlySet<string> = new Set(['older', 'newer', 'invalid']);

/**
 * What a rebuild answered: the run is back (and is now the saved run), or it was refused. `touched`: the refusal came
 * after the world was regenerated, so the game holds a fallback run now; `restored`: that fallback is the stored run,
 * rebuilt in the place of the run under way (an import).
 */
export type ResumeOutcome = { readonly ok: true } | { readonly ok: false; readonly touched: boolean; readonly restored: boolean };

/**
 * Rebuilds a saved run (Continue, or a file's run once agreed). A refused rebuild never deletes the stored run:
 * - a run under way that cannot be saved now (not calm), under an import: nothing is tried, nothing changes;
 * - refused before `begin` (a version, an unknown id): nothing changed, in the game or in the store;
 * - refused after it (a fingerprint, the voxel log, the terrain, a throw): an import with a run under way rebuilds the
 *   stored run, which holds the run under way as of its last calm moment (saved just before); otherwise a new run is
 *   started that keeps the stored one, so the player still decides what replaces it.
 */
export async function resumeSaved(s: RunSnapshot, deps: { game: FlowGame; autosave: RunAutosave; origin: 'continue' | 'import'; runUnderWay: boolean }): Promise<ResumeOutcome> {
  const { game, autosave, origin, runUnderWay } = deps;
  // the run under way goes to the store first, at a calm moment, so a refused file brings it back; not calm, the file's
  // run is not tried at all (applyImport refuses this case before it writes anything)
  if (origin === 'import' && runUnderWay && !autosave.saveNow(game)) return { ok: false, touched: false, restored: false };
  const first = attempt(game, s);
  if (first.ok) {
    if (origin === 'import') autosave.allowReplacingOlder();
    autosave.adopt(withoutRetiredPotions(s));
    return { ok: true };
  }
  if (!first.touched) return { ok: false, touched: false, restored: false };
  if (origin === 'import' && runUnderWay) {
    const stored = await autosave.savedRun();
    if (stored && attempt(game, stored).ok) return { ok: false, touched: true, restored: true };
  }
  game.newRun(undefined, undefined, { keepSaved: true });
  return { ok: false, touched: true, restored: false };
}

function attempt(game: FlowGame, s: RunSnapshot): { ok: boolean; touched: boolean } {
  let r: ResumeResult;
  try {
    r = game.resume(s);
  } catch (err) {
    console.error('[save] resume failed', err);
    return { ok: false, touched: true };
  }
  return r.ok ? { ok: true, touched: true } : { ok: false, touched: !BEFORE_BEGIN.has(r.reason) };
}
