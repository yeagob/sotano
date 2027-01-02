import type { observeBoot } from './render/frame-sampler';
import { Game } from './game/game';
import { browserStore, defaultMeta, loadMeta, localStore, noStore } from './game/meta';
import { PHOTOS_KEY } from './game/polaroid';
import { ITEMS } from './content/items';
import { MAT } from './content/materials';
import { GEN_VERSION, sharedGeneration } from './core/seed';
import { setLocale, t } from './i18n';
import { initDom } from './i18n/dom';
import { initLanding } from './game/landing';
import { initEgoJournalSettings } from './game/ego-journal-settings';
import { initSaveMenu } from './game/save-menu';
import { meditationEntryRequested, withoutMeditationEntry } from './game/meditation-entry';
import { startNews } from './game/news-panel';
import { IndexedDbRunStore } from './save/run-store';
import { RunAutosave } from './save/run-autosave';
import { initAchievementsPage } from './game/achievements-page';
import { initBestiaryPage } from './game/bestiary-page';
import { isolatedEgoOn, testBenchOn } from './debug/test-bench';
import { mountFpsCounter, type FpsCounter } from './debug/fps-counter';
import type { HeartKind } from './content/heart-art';

import { prepareBootAtlas } from './render/atlas';
import { bootScreen, paintBootStage } from './realms/boot-screen';

export async function boot(screen: ReturnType<typeof bootScreen>, timing?: ReturnType<typeof observeBoot>) {
  initDom(); // language first: everything below may show text
  screen.describe(document.documentElement.lang === "es");
  const version = document.getElementById('version');
  if (version) version.textContent = APP_VERSION;
  const params = new URLSearchParams(location.search);
  // ?gallery: deterministic art captures instead of the game (docs/art/DECISIONS.md §12.5)
  if (params.has('gallery')) {
    const { runGallery } = await import('./debug/gallery');
    runGallery(params);
    document.getElementById('loading')?.classList.add('hide');
    return;
  }
  await prepareBootAtlas();
  screen.complete('atlas');
  timing?.mark('atlas');
  await paintBootStage();
  // the save record is read once here; the game writes it through the browser's store (SAVE.md)
  const egoAvailable=import.meta.env.DEV || EGO_TEST_PREVIEW;
  const egoScratch=isolatedEgoOn(params,egoAvailable);
  const meditationEntry = !egoScratch && meditationEntryRequested(params);
  if (meditationEntry) document.body.classList.add('meditation-entry-pending');
  const photoStore = egoScratch ? noStore : localStore(PHOTOS_KEY);
  const save = egoScratch
    ? {meta:defaultMeta(),store:noStore,photos:noStore}
    : {meta:loadMeta(browserStore),store:browserStore,photos:photoStore};
  // ?seed=ABCD-EFGH replays a run; without it every run is new
  const seed = params.get('seed'), v = params.get('v');
  const gen = sharedGeneration(seed, v);
  const game = new Game(document.getElementById('game') as HTMLCanvasElement, seed ?? undefined, save, false, gen, egoScratch);
  screen.complete('world');
  timing?.mark('world');
  initLanding(game);
  let dreamt = Promise.resolve();
  if (!egoScratch) initEgoJournalSettings();
  else for(const key of ['saves','journal'])document.querySelector<HTMLElement>(`[data-page-link="${key}"]`)?.remove();
  // the run save (RUN-SAVE §10, issues #497, #504): IndexedDB, one slot; never in the sandbox, the lab or a sky debug start
  if (!egoScratch && !params.has('sandbox') && !params.has('sky')) {
    const autosave = new RunAutosave(new IndexedDbRunStore());
    const opened = autosave.open();
    game.attachRunSave(autosave);
    // #839: a saved run keeps the live title backdrop; no second Game or WebGL context rebuilds it before Continue
    initSaveMenu({ game, autosave, metaStore: browserStore, photoStore }, opened, meditationEntry ? {
      enter: () => game.openMeditationEntry(),
      consume: () => {
        document.body.classList.remove('meditation-entry-pending');
        history.replaceState(history.state, '', withoutMeditationEntry(new URL(location.href)));
      },
    } : undefined);
    if (!meditationEntry && (!navigator.webdriver || params.has('dream'))) dreamt = game.enableDream();
  }
  // the menu's Achievements section reads the same record the game keeps (issue #503); it never writes it
  initAchievementsPage(game.hud.menu, save.meta);
  initBestiaryPage(game.hud.menu, save.meta, game);
  // ?sky: the run starts on the sky's deck (docs/architecture/SKY.md §15; R2 adds the floors)
  if (params.has('sky')) game.debugSky();
  if (egoAvailable && params.get('sky') === 'ascent') {
    const climb = setInterval(() => { if (game.debugAscent()) clearInterval(climb); }, 250);
  }
  // ?sandbox[=scenario]: the creative room; &lab runs the scenario's script and prints its report
  // (docs/architecture/SANDBOX.md)
  let sb: Record<string, unknown> | null = null;
  if (params.has('sandbox')) {
    const { sandboxConsole } = await import('./sandbox/console');
    sb = sandboxConsole(game, params.get('sandbox') || 'blank', params.has('lab'));
    if (params.has('lab')) { document.getElementById('loading')?.classList.add('hide'); return; }
  }
  if (v && Number(v) !== gen) game.hud.toast('toast.seedVersion', { v, build: GEN_VERSION });

  // debug shortcuts in the browser console
  const debugCommand = <A extends unknown[], R>(command: (...args: A) => R) => (...args: A): R => {
    game.markDebugCommand();
    return command(...args);
  };
  const quality = game.quality;
  if (quality) {
    const reset = () => quality.invalidate(true);
    document.addEventListener('visibilitychange', reset);
    window.addEventListener('blur', reset);
    window.addEventListener('focus', reset);
    window.addEventListener('pagehide', reset);
    window.addEventListener('pageshow', reset);
  }
  const S = {
    ...(quality && { quality, bootTiming: timing }),
    game,
    give: debugCommand((id: string) => game.give(id)),
    items: ITEMS.map(i => i.id),
    stats: () => game.stats.all,
    restart: (s?: string) => game.newRun(s),
    seed: () => game.seedLabel,
    hold: debugCommand((...keys: string[]) => { game.player.hand = keys.map(k => MAT[k]).filter(Boolean); }),
    keys: debugCommand((n: number = 1) => { game.collect('key', n); }),
    bombs: debugCommand((n: number = 1) => { game.collect('bomb', n); }),
    heal: debugCommand((n: number = 6) => { game.heal(n * 4, 'console'); }),   // half-hearts
    hurt: debugCommand((n: number = 1) => { game.damagePlayer(n, 'item', 'console', 'world'); }),
    heart: debugCommand((kind: HeartKind = 'red') => {
      const b = game.player.body, f = game.player.forward;
      game.pickups.add('heart', b.x + f.x * 1.5, b.y + 0.5, b.z + f.z * 1.5, game.room, null, 0.3, null, kind);
    }),
    god: debugCommand((on = true) => { game.player.invulnT = on ? 1e9 : 0; }),
    lose: debugCommand((id: string) => { game.inventory.lose(id); game.hud.setItems(game.inventory.items.map(i => i.def)); }),
    floor: debugCommand(() => game.nextFloor()),
    enemies: () => game.enemies.list.map(e => `${e.id}:${e.def} hp ${e.hp} ${e.faction}`),
    /** Turns the nearest projection into an ally (debug for factions). */
    charm: debugCommand(() => {
      const b = game.player.body;
      let best = null as (typeof game.enemies.list)[number] | null, bd = Infinity;
      for (const e of game.enemies.list) {
        const d = Math.hypot(e.body.x - b.x, e.body.z - b.z);
        if (e.alive && e.faction !== 'self' && d < bd) { best = e; bd = d; }
      }
      if (best) game.setFaction(best, 'self', 'console');
      return best ? `${best.id}:${best.def} is now an ally` : 'no projection';
    }),
    room: () => game.rooms.get(game.room),
    hooks: () => game.bus.dump(),
    synergies: () => game.inventory.synergiesActive.map(s => s.id),
    tp: debugCommand((x: number, y: number, z: number) => game.player.spawnAt(x, y, z)),
    debug: (on = true) => { game.hud.showDebug = on; },
    trace: (on = true) => { game.bus.trace = on; },
    /** Opens the Sanctuary without a Boundary, to review it: S.sanctuary(60) runs its clock 60 times faster. */
    sanctuary: debugCommand((rate: number = 1) => game.openSanctuary(o => console.log(`sanctuary: ${o}`), rate)),
    /** The Roots' page the next run starts on (debug, in memory, never saved): S.roots(3), then S.restart(); S.roots(null) reads the save again. */
    roots: debugCommand((page: number | null) => game.setRootsPage(page)),
    /** The Roots' mastery level the next runs start with (debug, in memory, never saved): S.mastery(36), then S.restart(). */
    mastery: debugCommand((level: number) => game.setMastery(level)),
    /** Forgets the Roots in the save: page 1, no achievements, no counts; the staircase stays (SAVE §4). Returns false where refused (the sandbox, a newer build's record). */
    meta: { reset: () => game.forgetRoots() },
    /** Switch language without saving the choice ('en', 'es'). */
    lang: (code: string) => setLocale(code),
    /** The sandbox's console (only with ?sandbox): S.sb.help(). */
    sb,
  };
  (window as any).S = S;
  // ?test: the test bench, a panel to skip floors, hold god mode and read the guide (docs/testing/TEST-BENCH.md)
  // the always-on FPS counter, also only with ?test (docs/testing/TEST-BENCH.md)
  const fpsCounter: FpsCounter | null = mountFpsCounter(params);
  if (testBenchOn(params)) {
    const { mountEgoTestExit, mountTestPanel } = await import('./debug/test-panel');
    if(egoScratch){
      mountEgoTestExit();
      mountTestPanel(game,S,egoAvailable,{pause:open=>game.setEgoTestPanel(open),encounter:()=>game.debugEgoEncounter()});
    }else mountTestPanel(game,S,egoAvailable);
  }

  timing?.stop();
  if (quality && timing) quality.bootRate = timing.fastest;
  let last = performance.now();
  // The title has live input and a rendered frame before the early overlay is removed.
  await new Promise<void>((resolve, reject) => requestAnimationFrame(now => {
    try { game.frame(Math.max(0, now - last) / 1000); last = now; resolve(); }
    catch (error) { reject(error); }
  }));
  screen.complete('frame');
  timing?.mark('frame');
  document.getElementById('loading')?.classList.add('hide');
  // the menu is on screen: the news of this release, if it has any switched on (docs/design/built/feel/NEWS.md)
  if (!meditationEntry && !egoScratch && !params.has('sandbox') && !params.has('sky')) {
    void dreamt.then(() => startNews((id, o) => game.hud.openNews(id, o), { build: APP_VERSION, preview: import.meta.env.DEV || EGO_TEST_PREVIEW ? params.get('news') : null }));
  }

  const loop = (now: number) => {
    requestAnimationFrame(loop);
    const dt = (now - last) / 1000;
    last = now;
    const start = quality ? performance.now() : 0;
    try {
      quality?.begin();
      game.frame(dt);
      if (quality) quality.end(dt * 1000, performance.now() - start, game.enemies.list.length + game.pickups.list.length);
    } catch (err) {
      quality?.invalidate();
      console.error('[frame] failed', err);
    }
    fpsCounter?.frame(dt);
  };
  requestAnimationFrame(loop);
}

export function bootFailure(error: unknown): string {
  const detail = error instanceof Error ? error.message : String(error);
  return /WebGLRenderer|WebGL context/i.test(detail) ? t('app.webglFailed') : t('app.failed', { error: detail });
}
