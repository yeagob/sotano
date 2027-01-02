// The run's autosave in a whole Game (issues #497, #504; RUN-SAVE §10): a checkpoint saves the calm run to the run
// store; a fresh Game continues it from what the store holds; a death and a new run delete it; the save record
// (achievements, mastery, the Roots' page) is never touched by saving, deleting or restoring a run. A real Game built in
// Node with the render, WebGL, the DOM, input and audio stubbed, as tests/save-game-roundtrip.test.ts does.

import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  const noop = () => undefined;
  // a 2D context that accepts every call (icons and textures draw into it)
  const ctx: unknown = new Proxy(function () { /* ctx */ }, {
    get: (_t, k) => (k === 'then' ? undefined : k === 'canvas' ? { width: 64, height: 64 } : k === 'measureText' ? () => ({ width: 1 }) : k === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }) : ctx),
    apply: () => ctx, set: () => true,
  });
  g.matchMedia ??= () => ({ matches: false, addEventListener: noop, removeEventListener: noop });
  g.devicePixelRatio ??= 1;
  g.addEventListener ??= noop;
  g.removeEventListener ??= noop;
  g.innerWidth ??= 800; g.innerHeight ??= 600;
  g.document ??= {
    addEventListener: noop, removeEventListener: noop,
    body: { classList: { add: noop, remove: noop, toggle: noop, contains: () => false } },
    createElement: () => ({ getContext: () => ctx, width: 64, height: 64, style: {}, classList: { add: noop, remove: noop }, addEventListener: noop, appendChild: noop, toDataURL: () => '' }),
    getElementById: () => null, querySelector: () => null,
  };
  g.requestAnimationFrame ??= noop;
});

const S = async () => (await import('./helpers/stub')).stubModule;
vi.mock('three', async (orig) => ({ ...(await orig<typeof import('three')>()), WebGLRenderer: (await import('./helpers/stub')).stub }));
vi.mock('../src/render/atlas', async () => (await S())());
vi.mock('../src/render/chakra-wall', async () => (await S())({ chakraWallBlocks: () => [] }));
vi.mock('../src/render/chunks', async () => (await S())({ OUTER_VIEW: 64, VOID_VIEW: 64 }));
vi.mock('../src/render/companion-view', async () => (await S())());
vi.mock('../src/render/debris-view', async () => (await S())());
vi.mock('../src/render/hands', async () => (await S())());
vi.mock('../src/render/mastery-stone', async () => (await S())());
vi.mock('../src/render/missile-view', async () => (await S())({ LOVE_BLAST: 0, MISSILE_TRAIL: 0 }));
vi.mock('../src/render/page-stone', async () => (await S())());
vi.mock('../src/render/particles', async () => (await S())());
vi.mock('../src/render/photo-board', async () => (await S())());
vi.mock('../src/render/photo-capture', async () => (await S())());
vi.mock('../src/render/tablets', async () => (await S())({ currentVoice: () => ({ lang: 'en' }), panelImages: { preloadPage: () => Promise.resolve() } }));
vi.mock('../src/render/wind-view', async () => (await S())());
vi.mock('../src/render/worm-view', async () => (await S())());
vi.mock('../src/sky/render/meditation-sky', async () => (await S())({ STAR_DIM: 0 }));
vi.mock('../src/input/input', async () => (await S())({ activeDevice: () => 'keyboard', onDeviceChange: () => undefined }));
vi.mock('../src/input/touch', async () => (await S())());
vi.mock('../src/input/fullscreen-button', async () => (await S())());
vi.mock('../src/game/hud', async () => (await S())());
vi.mock('../src/realms/spinner', async () => (await S())());
vi.mock('../src/audio/sfx', async () => (await S())());
vi.mock('../src/audio/music', async () => (await S())());
vi.mock('../src/audio/meditation', async () => (await S())());
vi.mock('../src/audio/meditation-voice', async () => (await S())({ clipUrl: () => '' }));
vi.mock('../src/audio/sky', async () => (await S())());
vi.mock('../src/game/book-download', async () => (await S())());
vi.mock('../src/game/illumination-finale', async () => (await S())());

import type { Game as GameT } from '../src/game/game';
import { ACHIEVEMENTS } from '../src/content/achievements';
import { CHAKRAS, CHAKRAS_ALL_ACHIEVEMENT, chakraAchievementId, chakraSynergyId } from '../src/content/chakras';
import { BASE_STATS } from '../src/core/stats';
import { mastery } from '../src/game/achievements';
import { defaultMeta, loadMeta, type MetaStore } from '../src/game/meta';
import { calmRefusal } from '../src/save/run-calm';
import { encodeSeed, GEN_VERSION } from '../src/core/seed';
import { RunAutosave } from '../src/save/run-autosave';
import { MemoryRunStore, type StoredRun } from '../src/save/run-store';
import type { CriticalRunStore } from '../src/save/run-critical';
import { decodeSave, encodeSave } from '../src/save/file';
import { runFromPart, runPart } from '../src/save/run-part';
import type { RunSnapshot } from '../src/save/run-snapshot';
import { applyImport, prepareImport, resumeSaved } from '../src/game/save-flow';
import { emptyCache } from '../src/game/polaroid';
import { PART_BY_ID } from '../src/content/parts';
import { dwellerFloorOf } from '../src/content/presences';
import { ITEMS, ITEM_BY_ID } from '../src/content/items';
import { DEITIES } from '../src/sky/creatures/deities';
import { Rng } from '../src/core/rng';
import { AIR, MAT } from '../src/content/materials';
import { POTIONS, type PotionId } from '../src/content/potions';
import { CROWN_STORY } from '../src/world/crown-wake';
import { ROOM_ID_STRIDE, SURFACE_Y, inRoomSpace, type RoomInfo } from '../src/world/floor';

type Any = any; // the tests reach the Game's private parts, as the other game tests do

function settle(g: GameT, max = 600): string | null {
  for (let i = 0; i < max; i++) {
    const why = calmRefusal(g.calmView());
    if (why === null) return null;
    g.step();
  }
  return calmRefusal(g.calmView());
}

/** A save record with three achievements and the Roots on page 3, in an in-memory store. */
function memoryRecord(): { store: MetaStore & { text: string | null } } {
  const meta = defaultMeta();
  meta.roots.page = 3;
  for (const def of ACHIEVEMENTS.slice(0, 3)) meta.achievements[def.id] = 1000;
  const store = { text: JSON.stringify(meta) as string | null, read() { return this.text; }, write(s: string) { this.text = s; } };
  return { store };
}

async function game(seed: string, store: MetaStore, runs: MemoryRunStore, generation?: number, critical?: CriticalRunStore) {
  const { Game } = await import('../src/game/game');
  const g = new Game({} as HTMLCanvasElement, seed, { meta: loadMeta(store), store }, false, generation);
  const autosave = new RunAutosave(runs, () => 7000, critical);
  const saved = await autosave.open();
  g.attachRunSave(autosave);
  return { g, autosave, saved };
}

const T = { timeout: 120000 };

function criticalJournal(): CriticalRunStore & { text: string | null } {
  return { text: null, read() { return this.text; }, write(text) { this.text = text; },
    clear(expected) { if (expected === undefined || this.text === expected) this.text = null; } };
}

class StalledRuns extends MemoryRunStore {
  stall = false;
  override async write(run: StoredRun): Promise<boolean> {
    if (this.stall) return false;
    return super.write(run);
  }
}


/** The record in the store still holds the three achievements and page 3 (a run may only add to it). */
function kept(store: MetaStore) {
  const record = loadMeta(store);
  for (const def of ACHIEVEMENTS.slice(0, 3)) expect(record.achievements[def.id]).toBe(1000);
  expect(mastery(record)).toBeGreaterThanOrEqual(3);
  expect(record.roots.page).toBe(3);
}

describe('the autosave in a whole Game (#497)', () => {
  it('preserves the unbounded saved G65 map and starts new runs with straight world edges', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const { g } = await game(encodeSeed(42), store, runs);
    const live = g as Any;
    expect(settle(g)).toBeNull();
    const fresh = g.snapshot(7000)!;
    expect(fresh.inputs.finiteExterior).toBe(true);
    const edge = live.dw.terrain.worldEdge;
    expect(edge).toBeDefined();
    expect(g.resume(fresh)).toEqual({ok:true});
    expect(live.dw.terrain.worldEdge).toEqual(edge);
    const input = {...fresh.inputs}; delete input.finiteExterior;
    live.resumeInputs = input; live.begin(input.seed, null, GEN_VERSION);
    expect(live.dw.terrain.worldEdge).toBeUndefined();
    // A previous player who walked beyond today's edge must not fall on Continue.
    const x = edge.maxX + 100, z = live.dw.terrain.cz;
    const y = live.dw.terrain.height(x,z) + live.dw.terrain.surfaceY + 1;
    g.player.spawnAt(x + .5, y, z + .5);
    expect(settle(g)).toBeNull();
    const previous = g.snapshot(7000)!;
    expect(previous.inputs).not.toHaveProperty('finiteExterior');
    expect(g.resume(previous)).toEqual({ok:true});
    expect(g.player.body.x).toBeCloseTo(x+.5); expect(g.player.body.y).toBeCloseTo(y);
    expect(live.dw.terrain.worldEdge).toBeUndefined();
    expect(g.snapshot(7000)?.world.fingerprints).toEqual(previous.world.fingerprints);
    g.newRun(42); expect(live.dw.terrain.worldEdge).toEqual(edge);
  });

  it('continues a pre-unique Acceptance run with all earned containers, while Rebirth carries only one', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const { g } = await game(encodeSeed(42), store, runs);
    expect(settle(g)).toBeNull();
    const legacy = g.snapshot(7000)!;
    legacy.practices.items.push('acceptance', 'acceptance');
    legacy.player.hp = 28; // five earned containers, some health missing
    expect(g.resume(legacy)).toEqual({ ok: true });
    expect(g.inventory.copyCount('acceptance')).toBe(2);
    expect(g.maxHp).toBe(40);
    expect(g.player.hp).toBe(28); // pickup healing never runs on Continue
    expect(g.grant('acceptance')).toBe(false);
    expect(g.player.hp).toBe(28);
    expect((g as Any).pools.isTaken('acceptance')).toBe(true);
    expect(settle(g)).toBeNull();
    const again = g.snapshot(8000)!;
    expect(again.practices.items.filter(i => i === 'acceptance')).toHaveLength(2);
    expect(g.resume(again)).toEqual({ ok: true });
    expect(g.player.hp).toBe(28);
    g.newRun(42, g.inventory.serialize(true));
    expect(g.inventory.copyCount('acceptance')).toBe(1);
    expect(g.maxHp).toBe(32);
    expect(g.grant('acceptance')).toBe(false);
  });

  it('keeps the legacy branch lottery, copies and Continue; new branch gifts are unique and Rebirth retains only legitimate gifts', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const { g, autosave } = await game(encodeSeed(42), store, runs);
    const live = g as Any, ids = ['ledge-grab', 'wall-jump', 'wall-slide'];
    expect(settle(g)).toBeNull();
    const initial = g.snapshot(7000)!;
    expect(initial.inputs.branchMobilityOnly).toBe(true);
    expect(initial.inputs.wallSlideBranchOnly).toBe(true);
    expect(initial.practices.pools.reservedIds.filter(id => ids.includes(id))).toEqual([]);
    const branchGifts = () => live.branchGifts.filter((p: Any) => ids.includes(p.item?.id));
    const places = branchGifts().map((p: Any) => [p.item.id, p.x, p.y, p.z]);
    expect(places).toHaveLength(3);
    for (const p of branchGifts()) {
      g.player.spawnAt(p.x, p.y, p.z);
      live.touchPickups();
      expect(p.taken).toBe(true);
      expect(g.inventory.copyCount(p.item.id)).toBe(1);
      expect(g.inventory.gain(p.item.id)).toBeNull();
    }
    const carry = g.inventory.serialize(true);
    g.newRun(42, carry);
    for (const id of ids) expect(g.inventory.copyCount(id)).toBe(1);
    expect(settle(g)).toBeNull();
    const newSave = g.snapshot(7000)!;
    expect(g.resume(newSave)).toEqual({ ok: true });
    expect(g.inventory.copyCount('wall-jump')).toBe(1);

    // Rebuild the exact predecessor inputs (no flag), as Continue does.
    const input = { ...initial.inputs };
    delete input.wallSlideBranchOnly;
    live.resumeInputs = input;
    live.begin(input.seed, null, GEN_VERSION);
    expect(live.runItemById.get('wall-slide').pools).toEqual({ treasure: 1 });
    expect(live.runItemById.get('wall-jump').pools).toEqual({ unlock: 1 });
    for (const id of ids) g.give(id);
    expect(settle(g)).toBeNull();
    const middle = g.snapshot(7000)!;
    expect(middle.inputs).not.toHaveProperty('wallSlideBranchOnly');
    expect(g.resume(middle)).toEqual({ ok: true });
    expect(g.snapshot(7000)?.practices.pools).toEqual(middle.practices.pools);
    g.newRun(42, g.inventory.serialize(true));
    expect(g.inventory.copyCount('wall-slide')).toBe(0);
    expect(g.inventory.copyCount('wall-jump')).toBe(1);
    delete input.branchMobilityOnly;
    live.resumeInputs = input;
    live.begin(input.seed, null, GEN_VERSION);
    expect(branchGifts().map((p: Any) => [p.item.id, p.x, p.y, p.z])).toEqual(places);
    expect(live.runItemById.get('wall-jump').pools).toEqual({ treasure: 1 });
    for (const id of ids) { g.give(id); g.give(id); }
    g.give('fartlek');
    expect(settle(g)).toBeNull();
    const legacy = g.snapshot(7000)!;
    expect(legacy.inputs).not.toHaveProperty('branchMobilityOnly');
    expect(autosave.saveNow(g)).toBe(true);
    await autosave.flush();
    const savedId = (await runs.readHeader())!.runId;
    expect(await resumeSaved(legacy, { game: g, autosave, origin: 'continue', runUnderWay: false })).toEqual({ ok: true });
    expect((await runs.readHeader())!.runId).toBe(savedId);
    for (const id of ids) expect(g.inventory.copyCount(id)).toBe(id === 'wall-slide' ? 1 : 2);
    expect(g.snapshot(7000)?.practices.pools).toEqual(legacy.practices.pools);
    g.newRun(42, g.inventory.serialize(true));
    for (const id of ids) expect(g.inventory.copyCount(id)).toBe(0);
    expect(g.inventory.copyCount('fartlek')).toBe(1);
    expect(branchGifts().map((p: Any) => [p.item.id, p.x, p.y, p.z])).toEqual(places);
    expect(settle(g)).toBeNull();
    expect(g.snapshot(7000)?.inputs.branchMobilityOnly).toBe(true);
    expect(g.snapshot(7000)?.inputs.wallSlideBranchOnly).toBe(true);
  });

  it('checkpoints all six actual branch rewards on acquisition, then the hall and crown, without duplicates on immediate Continue', T, async () => {
    const { BRANCH_PRACTICES }=await import('../src/world/branches');
    const { store }=memoryRecord(),runs=new StalledRuns(),journal=criticalJournal();
    let current=await game(encodeSeed(42),store,runs,GEN_VERSION,journal),live=current.g as Any;
    expect(settle(current.g)).toBeNull();
    expect(current.autosave.saveNow(current.g)).toBe(true);
    await current.autosave.flush();
    const anchors=live.branchGifts.map((p:Any)=>({id:p.item.id,x:p.x,y:p.y,z:p.z}));
    expect(anchors.map((p:Any)=>p.id)).toEqual(BRANCH_PRACTICES);
    runs.stall=true;
    async function collect(p:Any) {
      expect(p&&!p.taken).toBeTruthy();
      const id=p.item.id, previous=current.g.inventory.copyCount(id), at=[p.x,p.y,p.z];
      current.g.player.spawnAt(p.x,p.y,p.z);
      live.stream();
      const view=current.g.calmView.bind(current.g);
      vi.spyOn(current.g,'calmView').mockImplementation(()=>({...view(),window:true,onGround:false,intentions:1}));
      live.touchPickups();
      expect(p.taken).toBe(true);
      live.updateLoop(0);
      live.autosave(0,'prompt');
      const next=await game(encodeSeed(77),store,runs,GEN_VERSION,journal);
      if(next.saved.kind!=='resumable') throw new Error('tree milestone missing: '+id);
      expect(await resumeSaved(next.saved.snapshot,{game:next.g,autosave:next.autosave,origin:'continue',runUnderWay:false})).toEqual({ok:true});
      expect(next.g.inventory.copyCount(id)).toBe(previous+1);
      expect(next.g.pickups.list.some(q=>!q.taken&&q.item?.id===id&&q.x===at[0]&&q.y===at[1]&&q.z===at[2])).toBe(false);
      current=next;live=current.g as Any;
    }
    for(const a of anchors) await collect(live.branchGifts.find((p:Any)=>!p.taken&&p.item.id===a.id));
    expect(BRANCH_PRACTICES.every(id=>current.g.inventory.copyCount(id)===1)).toBe(true);
    expect(live.branchesAll).toBe(true);
    const hall=live.pickups.list.find((p:Any)=>p.item?.id==='walk-slow'&&!p.taken);
    await collect(hall);
    await collect(live.leavesGift);
    expect(current.g.inventory.copyCount('triple-jump')).toBe(1);
    expect(current.g.inventory.copyCount('walk-slow')).toBe(1);
  });

  it('retains the swapped branch pickup identity after Continue and checkpoints its actual collection', T, async () => {
    const {store}=memoryRecord(),runs=new StalledRuns(),journal=criticalJournal();
    const first=await game(encodeSeed(42),store,runs,GEN_VERSION,journal),live=first.g as Any;
    expect(settle(first.g)).toBeNull();
    const original=live.branchGifts.find((p:Any)=>p.item.id==='double-jump');
    const b=first.g.player.body;
    const ordinary=live.pickups.add('item',b.x,b.y,b.z,-1,original.item);
    expect(live.treeMilestonePickup(ordinary)).toBe(false);
    live.pickups.take(ordinary);
    expect(first.g.grant('double-jump')).toBe(true);
    live.swapHeldBranchGifts();
    const swap=live.branchGifts.find((p:Any)=>p.x===original.x&&p.y===original.y&&p.z===original.z);
    expect(swap.item.id).not.toBe('double-jump');
    expect(first.autosave.saveNow(first.g)).toBe(true);
    await first.autosave.flush();
    const next=await game(encodeSeed(77),store,runs,GEN_VERSION,journal);
    if(next.saved.kind!=='resumable')throw new Error('swap save missing');
    expect(await resumeSaved(next.saved.snapshot,{game:next.g,autosave:next.autosave,origin:'continue',runUnderWay:false})).toEqual({ok:true});
    const restored=next.g as Any, pickup=restored.branchGifts.find((p:Any)=>!p.taken&&p.x===swap.x&&p.y===swap.y&&p.z===swap.z);
    expect(pickup?.item.id).toBe(swap.item.id);
    runs.stall=true;
    next.g.player.spawnAt(pickup.x,pickup.y,pickup.z);restored.stream();
    restored.touchPickups();restored.autosave(0,'prompt');
    const final=await game(encodeSeed(88),store,runs,GEN_VERSION,journal);
    if(final.saved.kind!=='resumable')throw new Error('swapped branch milestone missing');
    expect(final.saved.snapshot.practices.items).toContain(swap.item.id);
    expect(final.saved.snapshot.things.pickups.some(q=>q.item===swap.item.id&&q.x===swap.x&&q.y===swap.y&&q.z===swap.z)).toBe(false);
  });

  it('Continues a pre-tier-three Rapport run without changing reservations', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const { g } = await game(encodeSeed(42), store, runs);
    const live = g as Any;
    expect(settle(g)).toBeNull();
    const initial = g.snapshot(7000)!;
    expect(initial.inputs.rapportTierThree).toBe(true);
    expect(live.runItemById.get('rapport').quality).toBe(3);
    const inputs = { ...initial.inputs };
    delete inputs.rapportTierThree;
    live.resumeInputs = inputs;
    live.begin(inputs.seed, null, GEN_VERSION);
    expect(live.runItemById.get('rapport').quality).toBe(2);
    expect(settle(g)).toBeNull();
    const legacy = g.snapshot(7000)!;
    expect(legacy.inputs).not.toHaveProperty('rapportTierThree');
    expect(g.resume(legacy)).toEqual({ ok: true });
    expect(live.runItemById.get('rapport').quality).toBe(2);
    expect(g.snapshot(7000)?.practices.pools).toEqual(legacy.practices.pools);
    g.newRun(42);
    expect(settle(g)).toBeNull();
    expect(g.snapshot(7000)?.inputs.rapportTierThree).toBe(true);
    expect(live.runItemById.get('rapport').quality).toBe(3);
  });

  it('Continues the old Roots exit with its original pedestal and saves the new layout per run', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const { g, autosave } = await game(encodeSeed(42), store, runs);
    const gameInternals = g as Any;
    const site = () => {
      const f = gameInternals.floors.get(0);
      const p = f.pedestals.find((p: Any) => p.room === f.hole.room);
      return { p, hole: f.hole };
    };
    expect(settle(g)).toBeNull();
    const fresh = g.snapshot(7000)!;
    expect(fresh.inputs.rootsExitAltarBehind).toBe(true);
    const newSite = site();
    expect(newSite.p.z).toBeGreaterThan(newSite.hole.z);
    const legacy = { ...fresh.inputs };
    delete legacy.rootsExitAltarBehind;
    // Build the old layout from the same saved inputs, the same path a real old Continue uses.
    gameInternals.resumeInputs = legacy;
    gameInternals.begin(legacy.seed, null, GEN_VERSION);
    expect(settle(g)).toBeNull();
    const old = g.snapshot(7000)!;
    expect(old.inputs).not.toHaveProperty('rootsExitAltarBehind');
    const oldSite = site();
    expect(oldSite.hole.size).toBe(2);
    expect(newSite.hole).toEqual({ ...oldSite.hole, x: oldSite.hole.x - 1, z: oldSite.hole.z - 1, size: 3 });
    expect(oldSite.p.z).toBeLessThan(oldSite.hole.z);
    expect(autosave.saveNow(g)).toBe(true);
    await autosave.flush();
    const original = (await runs.readHeader())!.runId;
    expect(await resumeSaved(old, { game: g, autosave, origin: 'continue', runUnderWay: false })).toEqual({ ok: true });
    expect(site()).toEqual(oldSite);
    expect((await runs.readHeader())!.runId).toBe(original);
    g.newRun(legacy.seed);
    expect(settle(g)).toBeNull();
    expect(g.snapshot(7000)?.inputs.rootsExitAltarBehind).toBe(true);
    expect(site()).toEqual(newSite);
    expect(g.resume(fresh)).toEqual({ ok: true });
    expect(site()).toEqual(newSite);
  });

  it('keeps six profiled powers on New game, earns the seventh, and Continues an earlier inventory with the seven (#1136)', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const profile = loadMeta(store);
    for (const c of CHAKRAS.slice(0, -1)) profile.achievements[chakraAchievementId(c)] = 1000;
    profile.achievements['chakra.all-in-run'] = 999;
    store.write(JSON.stringify(profile));
    const first = await game(encodeSeed(42), store, runs);
    const active = (g: GameT) => g.inventory.synergiesActive.map(s => s.id).filter(id => id.startsWith('chakra_'));
    expect(active(first.g)).toEqual(CHAKRAS.slice(0, -1).map(chakraSynergyId));
    expect(first.g.inventory.serialize()).toEqual([]);
    expect(first.g.stats.get('moveSpeed')).toBeCloseTo(BASE_STATS.moveSpeed * 1.15);
    expect(first.g.stats.get('luck')).toBeCloseTo(BASE_STATS.luck + 2);
    expect(first.g.stats.get('invuln')).toBe(BASE_STATS.invuln);

    expect(settle(first.g)).toBeNull();
    expect(first.autosave.saveNow(first.g)).toBe(true);
    await first.autosave.flush();
    const crown = ITEMS.filter(d => d.tags?.includes('crown') && !d.harmful && !d.onGain && !d.weapon && !d.stats?.some(m => m.stat === 'invuln')).slice(0, 4);
    expect(crown).toHaveLength(4);
    for (const d of crown) first.g.give(d.id);
    expect(active(first.g)).toEqual(CHAKRAS.map(chakraSynergyId));
    expect(first.g.stats.get('invuln')).toBeCloseTo(BASE_STATS.invuln * 1.5);
    const earned = loadMeta(store).achievements[CHAKRAS_ALL_ACHIEVEMENT];
    expect(earned).toBeGreaterThan(0);
    expect(loadMeta(store).achievements['climb.boss-current']).toBeUndefined();
    expect(loadMeta(store).achievements['chakra.all-in-run']).toBe(999);

    const next = await game(encodeSeed(44), store, runs);
    if (next.saved.kind !== 'resumable') throw Error('earlier pre-Crown snapshot should be offered as Continue');
    expect(next.saved.snapshot.practices.items).toEqual([]);
    expect(await resumeSaved(next.saved.snapshot, { ...next, game: next.g, origin: 'continue', runUnderWay: false })).toEqual({ ok: true });
    expect(next.g.inventory.serialize()).toEqual([]);
    expect(active(next.g)).toEqual(CHAKRAS.map(chakraSynergyId));
    expect(next.g.stats.get('invuln')).toBeCloseTo(BASE_STATS.invuln * 1.5);
    next.g.newRun(encodeSeed(9));
    expect(next.g.inventory.serialize()).toEqual([]);
    expect(active(next.g)).toEqual(CHAKRAS.map(chakraSynergyId));
    expect(loadMeta(store).achievements[CHAKRAS_ALL_ACHIEVEMENT]).toBe(earned);
  });

  it('calls the real run’s worm in ordinary dunes, not in the Void-facing margin (#895)', T, async () => {
    const { store } = memoryRecord();
    const { g } = await game(encodeSeed(9), store, new MemoryRunStore());
    const t = g.dw.terrain!, w = g.worm!, b = g.player.body;
    function put(z: number) {
      b.x = t.cx + .5; b.z = t.cz + z + .5;
      b.y = t.groundAt(Math.floor(b.x), Math.floor(b.z)) + 1; b.onGround = true;
    }
    put(1300);
    w.walked = w.waitNeeded;
    (g as Any).wormBefore(1 / 60);
    expect(w.state).toBe('hidden');
    expect(w.walked).toBe(0);
    put(1380);
    expect(t.deepAt(b.x,b.z)).toBe(false);
    w.walked = w.waitNeeded;
    (g as Any).wormBefore(1 / 60);
    expect(w.state).toBe('telegraph');
    expect(Math.hypot(w.emerge[0] - b.x, w.emerge[1] - b.z)).toBeCloseTo(24);
  });

  it('imports a v50 file: its progress merges and its run wakes at the foot of the tree of the current generation (#1292)', T, async () => {
    const { readFileSync } = await import('node:fs');
    const decoded = await decodeSave(readFileSync('tests/fixtures/stations-v50.rootsave'));
    if (!decoded.ok) throw Error('historical fixture must decode');
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const first = await game(encodeSeed(9), store, runs);
    const step = prepareImport(decoded, { game: first.g, autosave: first.autosave, runUnderWay: false });
    if (step.kind !== 'ready') throw Error('the v50 file must still merge its progress');
    expect(step.plan.run).toBe('replace');
    expect(step.run!.header.genVersion).toBe(GEN_VERSION);
    expect(applyImport(step, { game: first.g, metaStore: store, autosave: first.autosave, runUnderWay: false })).toEqual({ run: step.run });
    expect(await resumeSaved(step.run!, { game: first.g, autosave: first.autosave, origin: 'import', runUnderWay: false })).toEqual({ ok: true });
    expect(first.g.seedLabel).toMatch(new RegExp(`v${GEN_VERSION}$`));
    expect((first.g as Any).realm).toBe('dungeon');
    expect(first.g.player.body.y).toBe(SURFACE_Y + 1);
    await first.autosave.flush();
    expect((await runs.read())!.header).toMatchObject({ genVersion: GEN_VERSION, runId: step.run!.header.runId });
  });

  it('checkpoints a tame ride only after dismount and safe exit, keeping tame state on Continue', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const { g, autosave } = await game(encodeSeed(42), store, runs);
    expect(settle(g)).toBeNull();
    const x = g as Any, w = x.worm;
    w.state = 'cruise'; w.tamed = true; w.warmth = 5; w.rodeTame = true;
    const old = { ...g.player.body };
    g.player.body.x = w.cx; g.player.body.z = w.cz;
    expect(g.calmView().boss).toBe(true);
    Object.assign(g.player.body, old);
    w.rider = { seg: 0 };
    expect(g.calmView().boss).toBe(true);
    w.rider = null;
    expect(g.calmView().boss).toBe(false);
    expect(autosave.saveNow(g)).toBe(true);
    expect(w.state).toBe('cruise'); // do not despawn it in the current world
    await autosave.flush();
    const saved = await autosave.savedRun();
    expect(saved?.header.genVersion).toBe(GEN_VERSION);
    expect(saved?.extra.worm).toMatchObject({ state: 'hidden', tamed: true, warmth: 5, rodeTame: true });
    const h = await game(encodeSeed(9), store, runs);
    if (!saved) throw Error('tame checkpoint was lost');
    expect(h.g.resume(saved)).toEqual({ ok: true });
    expect((h.g as Any).worm).toMatchObject({ state:'hidden', tamed:true, warmth:5, rodeTame:true });
    const resumed = (h.g as Any).worm, body = h.g.player.body;
    body.x = resumed.cx; body.y = h.g.dw.terrain!.groundAt(resumed.cx,resumed.cz)+1; body.z = resumed.cz; body.onGround = true;
    const before = h.g.player.hp;
    const appearances = resumed.appearances;
    const rewarded = resumed.rewarded;
    for (let i = 0; i < 4200; i++) {
      body.x = resumed.cx + Math.sin(i / 60) * 2;
      body.y = h.g.dw.terrain!.groundAt(body.x, body.z) + 1;
      (h.g as Any).wormBefore(1 / 60);
      expect(resumed.visible).toBe(false);
    }
    expect(resumed.state).toBe('hidden');
    expect(resumed.appearances).toBe(appearances);
    expect(resumed.rewarded).toBe(rewarded);
    expect(h.g.player.hp).toBe(before);
    expect(resumed.hits).toEqual([]); // no blow from a tame worm (#648: the old leap's strike is gone)
  });

  it('no save, no Continue; a checkpoint saves; a fresh Game continues the saved run; progress is untouched', T, async () => {
    const { store } = memoryRecord();
    const runs = new MemoryRunStore();
    const first = await game('ABCD-EFGH', store, runs);
    expect(first.saved).toEqual({ kind: 'none' });
    expect(settle(first.g)).toBeNull();
    // a room's checkpoint, then the frame's autosave at a calm moment of play
    first.autosave.request();
    (first.g as Any).autosave(0.5, 'play');
    await first.autosave.flush();
    const header = await runs.readHeader();
    expect(header).not.toBeNull();
    expect(header!.savedAt).toBe(7000);
    // saving a run never lowers the save record (the run itself only adds firsts as it plays)
    kept(store);

    // close the tab, open it again: Continue offers the run, and the resumed run is the saved one
    const second = await game('ZZZZ-ZZZZ', store, runs);
    expect(second.saved.kind).toBe('resumable');
    if (second.saved.kind !== 'resumable') return;
    const snap = second.saved.snapshot;
    expect(second.g.resume(snap)).toEqual({ ok: true });
    expect(second.g.seedLabel).toBe(first.g.seedLabel);
    expect(Buffer.from(second.g.dw.data).equals(Buffer.from(first.g.dw.data))).toBe(true);
    expect(second.g.snapshot(7000)).toEqual(snap);
    // achievements, mastery and the Roots' page survive the restore, in the tab and in the store
    const record = second.g.saveRecord;
    for (const def of ACHIEVEMENTS.slice(0, 3)) expect(record.achievements[def.id]).toBe(1000);
    expect(mastery(record)).toBe(3);
    expect(record.roots.page).toBe(3);
    expect(second.g.rootsMastery).toBe(snap.inputs.mastery);
    kept(store);
  });

  it('starts every new run in the crown once the Ego is transcended, and Continue keeps its place (#1382)', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore(), seed = encodeSeed(77);
    const floors = (g: GameT) => (g as Any).tree.storyAt(g.player.body.y);
    const plain = await game(seed, store, runs);
    expect(plain.g.player.body.y).toBeLessThan(SURFACE_Y);
    const home = [...plain.g.floors.get(0)!.rooms];
    const meta = loadMeta(store);
    meta.achievements['ego.only-love-is-real'] = 1000;
    store.write(JSON.stringify(meta));
    plain.g.newRun(seed);
    expect(plain.g.player.body.y).toBeLessThan(SURFACE_Y);
    meta.achievements['sun.illumination'] = 1000;
    delete meta.achievements['climb.surface'];
    store.write(JSON.stringify(meta));

    const { g, autosave } = await game(seed, store, runs), live = g as Any;
    expect(floors(g)).toBe(CROWN_STORY);
    expect(g.floors.get(0)!.rooms).toEqual(home);
    const { x, y, z } = g.player.body;
    expect(settle(g)).toBeNull();
    for (let i = 0; i < 120; i++) g.step();
    expect(Math.hypot(g.player.body.x - x, g.player.body.y - y, g.player.body.z - z)).toBeLessThan(0.1);
    expect(loadMeta(store).achievements['climb.crown']).toBeUndefined();
    expect(loadMeta(store).achievements['climb.surface']).toBeUndefined();
    expect(loadMeta(store).firsts?.floors).toContain('tree.canopy');

    autosave.request();
    live.autosave(0.5, 'play');
    await autosave.flush();
    const next = await game('ZZZZ-ZZZZ', store, runs);
    if (next.saved.kind !== 'resumable') throw new Error('The run in the crown did not save');
    expect(next.g.resume(next.saved.snapshot)).toEqual({ ok: true });
    expect(floors(next.g)).toBe(CROWN_STORY);
    next.g.step();
    expect(loadMeta(store).achievements['climb.crown']).toBeUndefined();

    const [hx, hy, hz] = g.floors.get(0)!.spawn;
    live.teleport(hx, hy, hz);
    g.step();
    live.teleport(x, y, z);
    g.step();
    expect(loadMeta(store).achievements['climb.crown']).toBeGreaterThan(0);

    g.newRun();
    expect(floors(g)).toBe(CROWN_STORY);
    for (let i = 1; i <= 12; i++) {
      g.newRun(encodeSeed(1000 + i));
      expect(floors(g), `seed ${1000 + i}`).toBe(CROWN_STORY);
    }
  });

  it('awards The Path of Peace only to a run that never switched to negative', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const seed = encodeSeed(77), { g } = await game(seed, store, runs), live = g as Any;
    const earned = () => loadMeta(store).achievements['ending.peace'];
    expect(settle(g)).toBeNull();
    const peaceful = g.snapshot(7000)!;
    const older = structuredClone(peaceful);
    delete older.story.flags.peaceful;
    live.togglePolarity();
    live.togglePolarity();
    expect(live.polarity).toBe('positive');
    const switched = g.snapshot(7000)!;
    live.illuminate(30);
    expect(loadMeta(store).achievements['sun.illumination']).toBeGreaterThan(0);
    for (const run of [older, switched]) {
      expect(g.resume(run)).toEqual({ ok: true });
      live.illuminate(30);
      expect(earned()).toBeUndefined();
    }
    expect(g.resume(peaceful)).toEqual({ ok: true });
    live.egoBase = peaceful;
    live.egoPhase = { version: 1, phase: 'cave' };
    expect(live.egoSnapshot().story.flags.peaceful).toBe(true);
    live.togglePolarity();
    expect(live.egoSnapshot().story.flags.peaceful).toBe(false);
    live.egoBase = live.egoPhase = null;
    g.newRun(seed);
    live.illuminate(30);
    expect(earned()).toBeGreaterThan(0);
  });

  it('unlocks Lucid Dream and grants it once on the next played new run', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const seed = encodeSeed(77), { g } = await game(seed, store, runs);
    const live = g as Any;
    const rootsGift = () => live.pickups.list.some((p: Any) => p.item?.id === 'luciddream' && !p.taken && p.room === live.startRoom().id);
    expect(live.startInputs.lucidUnlocked).toBe(false);
    expect(rootsGift()).toBe(false);
    live.keeper.debugRun = true;
    live.illuminate(30);
    expect(loadMeta(store).achievements['sun.illumination']).toBeUndefined();
    g.newRun(seed);

    expect(settle(g)).toBeNull();
    const preSunRun = g.snapshot(7000);
    if (!preSunRun) throw new Error('Pre-Sun run did not save');
    live.illuminate(30);
    expect(loadMeta(store).achievements['sun.illumination']).toBeGreaterThan(0);
    expect(live.startInputs.lucidUnlocked).toBe(false);
    const next = await game(encodeSeed(42), store, new MemoryRunStore());
    expect(next.g.resume(preSunRun)).toEqual({ ok: true });
    expect((next.g as Any).startInputs.lucidUnlocked).toBe(false);
    (next.g as Any).grantAwakeningGift('play');
    expect(next.g.inventory.has('luciddream')).toBe(false);
    expect(loadMeta(store).awakeningGiftClaimed).toBeUndefined();
    g.newRun(seed);
    expect(live.startInputs.lucidUnlocked).toBe(true);
    expect(rootsGift()).toBe(false);
    expect(g.inventory.has('luciddream')).toBe(false);
    live.grantAwakeningGift('paused');
    expect(loadMeta(store).awakeningGiftClaimed).toBeUndefined();
    expect(settle(g)).toBeNull();
    live.grantAwakeningGift('play');
    expect(g.inventory.copyCount('luciddream')).toBe(1);
    expect(loadMeta(store).awakeningGiftClaimed).toBe(true);
    live.grantAwakeningGift('play');
    expect(g.inventory.copyCount('luciddream')).toBe(1);
    g.newRun(seed);
    live.grantAwakeningGift('play');
    expect(g.inventory.has('luciddream')).toBe(false);
  });

  it('Lucid Dream reacts only to a successful key pickup, chains +2 and starts fresh at expiry', T, async () => {
    const { store } = memoryRecord();
    const { g } = await game(encodeSeed(77), store, new MemoryRunStore());
    const live = g as Any;
    g.grant('luciddream');
    g.collect('bomb', 1);
    g.collect('heart', 1);
    g.collect('key', 0);
    expect(g.phaseLeft).toBe(0);
    live.bus.on('pickupCollect', { source: 'cancel-key', priority: 100, fn: (e: Any) => { if (e.kind === 'key') e.cancelled = true; } });
    expect(g.collect('key', 1)).toBe(false);
    expect(g.phaseLeft).toBe(0);
    live.bus.offSources(new Set(['cancel-key']));
    expect(g.collect('key', 1)).toBe(true);
    expect(g.phaseLeft).toBe(3);
    live.tickStatuses(1);
    g.collect('key', 1);
    expect(g.phaseLeft).toBe(7);
    g.collect('key', 1);
    expect(g.phaseLeft).toBe(14);
    expect(live.phasePeak).toBe(14);
    live.tickStatuses(15);
    expect(g.phaseLeft).toBe(0);
    g.grant('luciddream');
    g.collect('key', 1);
    expect(g.phaseLeft).toBe(5);
    g.collect('key', 1);
    g.collect('key', 1);
    expect(g.phaseLeft).toBe(21);
  });

  it('continues a Panda victory without duplicating an intervening dungeon pickup or replaying its claimed gift', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const first = await game(encodeSeed(42), store, runs, GEN_VERSION);
    const live = first.g as Any;
    const enterSky = (g: Any) => {
      const p = g.skyRealm().plans.tree.deck;
      g.passRealm({ to: 'sky', at: [p.x, p.y, p.z], float: true });
    };
    expect(settle(first.g)).toBeNull();

    const ordinary = ITEM_BY_ID.get('kiai')!;
    const b = first.g.player.body;
    const original = live.pickups.add('item', b.x, b.y, b.z + 1, live.room, ordinary);
    const count = (g: Any, id: string) => g.inventory.items.filter((p: Any) => p.def.id === id).length;
    expect(first.autosave.saveNow(first.g)).toBe(true);
    await first.autosave.flush();
    const baseline = (await first.autosave.savedRun())!;
    expect(baseline.things.pickups.some(q => q.item === ordinary.id)).toBe(true);
    expect(live.absorbPickup(original)).toBe(true);
    expect(count(live, ordinary.id)).toBe(1);

    enterSky(live);
    const sky = live.sky;
    const panda = sky.creatures.deityOf('panda');
    const k = panda.actor;
    first.g.player.spawnAt(k.body.x + 1, k.body.y, k.body.z);
    sky.creatures.update(.01, 1);
    for (let i = 0; i < DEITIES.panda.hits / 15; i++) sky.creatures.touch(k.id, 'positive', true, k.body, 'intent');
    const giftId = DEITIES.panda.won.gift!;
    expect(live.pickups.list.some((q: Any) => q.item?.id === giftId)).toBe(true);
    await first.autosave.flush();
    const won = (await first.autosave.savedRun())!;
    expect(won.story.lists.cloudWins).toEqual(['panda']);
    expect(won.story.flags.cloudResume).toBe(true);
    expect(won.things.pickups.some(q => q.item === ordinary.id)).toBe(false);
    expect(won.practices.items).toContain(ordinary.id);

    const second = await game(encodeSeed(77), store, runs);
    expect(second.saved.kind).toBe('resumable');
    if (second.saved.kind !== 'resumable') throw new Error('Panda victory not saved');
    expect(await resumeSaved(second.saved.snapshot, { game: second.g, autosave: second.autosave, origin: 'continue', runUnderWay: false })).toEqual({ ok: true });
    const continued = second.g as Any;
    expect(continued.inSky).toBe(true);
    expect(count(continued, ordinary.id)).toBe(1);
    expect(continued.stash.pickups.list.some((q: Any) => q.item?.id === ordinary.id && !q.taken)).toBe(false);
    expect(continued.sky.plans.floors.map((f: Any) => f.animal)).toEqual(['panda', 'koala']);
    continued.sky.update(.01);
    const gift = continued.pickups.list.find((q: Any) => q.item?.id === giftId);
    expect(gift.flying).toBe(false);
    expect(continued.world.base(Math.floor(gift.x), gift.y - 1, Math.floor(gift.z))).not.toBe(0);
    continued.player.spawnAt(gift.x, gift.y, gift.z);
    continued.touchPickups();
    expect(gift.taken).toBe(true);
    await second.autosave.flush();

    const third = await game(encodeSeed(77), store, runs);
    if (third.saved.kind !== 'resumable') throw new Error('Panda gift not saved');
    expect(third.saved.snapshot.story.lists.cloudGifts).toEqual([giftId]);
    expect(await resumeSaved(third.saved.snapshot, { game: third.g, autosave: third.autosave, origin: 'continue', runUnderWay: false })).toEqual({ ok: true });
    const gifted = third.g as Any;
    expect(count(gifted, ordinary.id)).toBe(1);
    expect(gifted.pickups.list.some((q: Any) => q.item?.id === ordinary.id)).toBe(false);
    expect(count(gifted, giftId)).toBe(1);
    expect(gifted.inSky).toBe(true);
    gifted.sky.update(.01);
    expect(gifted.pickups.list.some((q: Any) => q.item?.id === giftId)).toBe(false);
  });

  it('restores a real Horse victory and its claimed gift on reload even when IndexedDB has not committed', T, async () => {
    const { store }=memoryRecord(), runs=new StalledRuns(), journal=criticalJournal();
    const first=await game(encodeSeed(42),store,runs,GEN_VERSION,journal), live=first.g as Any;
    expect(settle(first.g)).toBeNull();
    expect(first.autosave.saveNow(first.g)).toBe(true);
    await first.autosave.flush();
    expect(first.g.grant('kiai')).toBe(true);
    live.cloudWins=['panda','koala','elephant','lion'];
    const deck=live.skyRealm().plans.tree.deck;
    live.passRealm({to:'sky',at:[deck.x,deck.y,deck.z],float:true});
    await first.autosave.flush();
    expect(live.takePractice()).toBe('kiai');
    runs.stall=true;
    const horse=live.sky.creatures.deityOf('horse'), actor=horse.actor;
    first.g.player.spawnAt(actor.body.x+10,actor.body.y,actor.body.z);
    live.sky.creatures.update(.01,5);
    for(let i=0;i<DEITIES.horse.hits/15;i++) live.sky.creatures.touch(actor.id,'positive',true,actor.body,'intent');
    expect(horse.won).toBe(true);
    expect(journal.text).not.toBeNull();
    const after=await game(encodeSeed(77),store,runs,GEN_VERSION,journal);
    if(after.saved.kind!=='resumable') throw new Error('horse victory lost');
    expect(after.saved.snapshot.story.lists.cloudWins).toEqual(['panda','koala','elephant','lion','horse']);
    expect(after.saved.snapshot.story.flags.cloudResume).toBe(true);
    expect(after.saved.snapshot.practices.items).not.toContain('kiai');
    expect(await resumeSaved(after.saved.snapshot,{game:after.g,autosave:after.autosave,origin:'continue',runUnderWay:false})).toEqual({ok:true});
    const continued=after.g as Any;
    expect(continued.inSky).toBe(true);
    expect(continued.sky.creatures.deityOf('horse').won).toBe(true);
    const {cloudPracticeLanding}=await import('../src/sky/floors/cloud-sanctuaries');
    const landing=cloudPracticeLanding(5),b=continued.player.body;
    expect(Math.hypot(b.x-landing.x,b.y-landing.y,b.z-landing.z)).toBeLessThan(5);
    expect(continued.world.solid(Math.floor(b.x),Math.floor(b.y)-1,Math.floor(b.z))).toBe(true);
    continued.sky.update(.01);
    const gift=continued.pickups.list.find((p:Any)=>p.item?.id==='triple-jump'&&!p.taken);
    expect(gift).toBeTruthy();
    continued.player.spawnAt(gift.x,gift.y,gift.z);
    continued.touchPickups();
    expect(gift.taken).toBe(true);
    const last=await game(encodeSeed(88),store,runs,GEN_VERSION,journal);
    if(last.saved.kind!=='resumable') throw new Error('horse gift lost');
    expect(last.saved.snapshot.story.lists.cloudGifts).toContain('triple-jump');
    expect(await resumeSaved(last.saved.snapshot,{game:last.g,autosave:last.autosave,origin:'continue',runUnderWay:false})).toEqual({ok:true});
    expect(last.g.inventory.copyCount('triple-jump')).toBe(1);
    const restored=last.g as Any;
    restored.sky.update(.01);
    expect(restored.pickups.list.some((p:Any)=>p.item?.id==='triple-jump'&&!p.taken)).toBe(false);
    runs.stall=false;
    await first.autosave.flush(); await after.autosave.flush(); await last.autosave.flush();
  });

  it('unseals a completed room and checkpoints its cleared state and rewards for Continue', T, async () => {
    const { store } = memoryRecord();
    const runs = new MemoryRunStore();
    const { g, autosave } = await game(encodeSeed(42), store, runs);
    expect(settle(g)).toBeNull();
    expect(autosave.saveNow(g)).toBe(true);
    await autosave.flush();
    const baseline = await autosave.savedRun();
    expect(baseline).not.toBeNull();

    const live = g as Any;
    live.activate(1);
    const room = [...live.rooms.values()].find((r: Any) => r.floor === 1 && r.enemies.length > 0 && r.type !== 'boss' && r.type !== 'challenge');
    expect(room).toBeDefined();
    const st = live.roomState.get(room.id);
    // Stand in the room and let the real combat update seal it; script only the wave/kill timing.
    g.player.spawnAt(room.hx + 6.5, room.y0 + 1, room.hz + 3.5);
    g.player.body.onGround = true;
    live.room = g.player.room = room.id;
    live.depth = live.groundBand = live.maxDepth = room.floor;
    live.visited.add(room.id);
    live.updateCombat(0);
    expect(st).toMatchObject({ started: true, sealed: true, cleared: false });
    expect(calmRefusal(g.calmView())).toBe('sealed');
    expect(autosave.saveNow(g)).toBe(false); // pause / hide cannot replace the checkpoint in combat
    expect(await autosave.savedRun()).toEqual(baseline);
    st.wave = st.waves.length - 1;
    const priorPickups = new Set(live.pickups.list);
    g.bus.on('roomClear', { priority: 10, source: 'test', fn: ev => { ev.drops = ['bomb', 'key']; } });
    live.updateCombat(0);

    // Normal completion clears the logical seal as well as physically opening the doors.
    expect(st).toMatchObject({ cleared: true, sealed: false });
    expect(calmRefusal(g.calmView())).toBeNull();
    const loot = live.pickups.list.filter((p: Any) => !priorPickups.has(p) && !p.taken);
    expect(loot).toHaveLength(2);
    const bomb = loot.find((p: Any) => p.type === 'bomb');
    const key = loot.find((p: Any) => p.type === 'key');
    const startingBombs = g.player.bombs;
    expect(live.absorbPickup(bomb)).toBe(true);
    expect(g.player.bombs).toBe(startingBombs + 1);
    expect(key.flying).toBe(true);
    const atLoot = (p: { x: number; y: number; z: number; room: number }) =>
      p.room === room.id && p.x === key.x && p.y === key.y && p.z === key.z;
    // No room-enter, menu or timed event requested this save: it came from the final room clear.
    live.autosave(0.5, 'play');
    await autosave.flush();
    const written = await autosave.savedRun();
    expect(written?.rooms).toMatchObject({ room: room.id, depth: room.floor, maxDepth: room.floor });
    expect(written?.rooms.rooms).toContainEqual({ id: room.id, cleared: true, started: true });
    expect(written?.player.bombs).toBe(startingBombs + 1);
    expect(written?.things.pickups.filter(atLoot)).toEqual([
      expect.objectContaining({ type: 'key', x: key.x, y: key.y, z: key.z }),
    ]);

    const reloaded = await game('ZZZZ-ZZZZ', store, runs);
    expect(reloaded.saved.kind).toBe('resumable');
    if (reloaded.saved.kind !== 'resumable') return;
    expect(await resumeSaved(reloaded.saved.snapshot, { game: reloaded.g, autosave: reloaded.autosave, origin: 'continue', runUnderWay: false })).toEqual({ ok: true });
    const restored = reloaded.g as Any;
    expect(restored.roomState.get(room.id)).toMatchObject({ cleared: true, started: true, sealed: false });
    expect(reloaded.g.player.bombs).toBe(startingBombs + 1);
    expect(restored.pickups.list.filter((p: Any) => atLoot(p) && !p.taken)).toEqual([
      expect.objectContaining({ type: 'key', x: key.x, y: key.y, z: key.z }),
    ]);
    kept(store);
  });

  it('rolls one eligible drink during a normal clear, including with Follow the Omens', T, async () => {
    const { store } = memoryRecord();
    const { g } = await game(encodeSeed(42), store, new MemoryRunStore());
    const live = g as Any;
    live.activate(1);
    const room = [...live.rooms.values()].find((r: RoomInfo) => r.floor === 1 && r.type === 'normal' && r.enemies.length)! as RoomInfo;
    g.inventory.gain('omens');
    const fork = live.rng.fork.bind(live.rng);
    vi.spyOn(live.rng, 'fork').mockImplementation((...path: unknown[]) => {
      const r: Rng = fork(...path);
      if (path[0] === 'floor' && path[3] === room.id % ROOM_ID_STRIDE && path[4] === 'clear') {
        if (path[5] === 'potion') vi.spyOn(r, 'chance').mockReturnValue(true);
        else vi.spyOn(r, 'next').mockReturnValue(0);
      }
      return r;
    });
    const former = new Set(g.pickups.list);
    const clear = vi.fn();
    g.bus.on('roomClear', { priority: 300, source: 'test', fn: clear });
    const st = live.roomState.get(room.id);
    g.player.spawnAt(room.hx + 6.5, room.y0 + 1, room.hz + 3.5);
    st.started = true; st.wave = st.waves.length - 1;
    live.updateCombat(0);
    const drops = g.pickups.list.filter(p => !former.has(p) && !p.taken);
    expect(drops).toHaveLength(1);
    expect(drops[0]).toMatchObject({ type: 'flask', room: room.id });
    const potion = (drops[0].carried as { potion: PotionId }).potion;
    expect(POTIONS[potion].tier).toBeLessThan(3);
    expect(POTIONS[potion].meal).toBeFalsy();
    expect(clear).toHaveBeenCalledTimes(1);
    expect(clear.mock.calls[0][0]).toMatchObject({ drops: [], potion });
  });

  it('repairs and rerolls only the first owned return to each cleared room, even through Continue', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const { g, autosave } = await game(encodeSeed(42), store, runs);
    const live = g as Any;
    live.activate(1);
    const candidates = [...g.rooms.values()].filter(r => r.floor === 1 && r.type === 'normal' && r.enemies.length);
    expect(candidates.length).toBeGreaterThanOrEqual(2);
    const [a, b] = candidates;
    const go = (game: GameT, r: RoomInfo) => {
      const runtime = game as Any, spot = runtime.spawnCells(r).cells.find(({ x, z }: { x: number; z: number }) => inRoomSpace(r, x, z));
      expect(spot).toBeDefined();
      game.player.spawnAt(spot.x, r.y0, spot.z);
      game.player.body.onGround = true;
      runtime.trackPlace(0);
      expect(game.room).toBe(r.id);
    };
    const clear = vi.fn();
    g.bus.on('roomClear', { priority: 300, source: 'test', fn: clear });
    const marked = (runtime: Any, room: RoomInfo) => runtime.roomState.get(room.id).revisited;
    const originalFork = live.rng.fork.bind(live.rng);
    vi.spyOn(live.rng, 'fork').mockImplementation((...path: unknown[]) => {
      const r: Rng = originalFork(...path);
      if (path[0] === 'floor' && (path[4] === 'clear' || path[4] === 'revisit')) {
        const empty = path[4] === 'clear' ? path[3] === a.id % ROOM_ID_STRIDE : path[3] === b.id % ROOM_ID_STRIDE;
        if (path[5] === 'potion') vi.spyOn(r, 'chance').mockReturnValue(path[4] === 'revisit');
        else vi.spyOn(r, 'next').mockReturnValue(empty ? .95 : 0);
      }
      return r;
    });
    const originalDrop = new Set(g.pickups.list);
    const got = () => g.pickups.list.filter(p => !originalDrop.has(p) && !p.taken);
    const finish = (r: RoomInfo) => {
      const st = live.roomState.get(r.id);
      st.started = true; st.wave = st.waves.length - 1;
      live.updateCombat(0);
      expect(st.cleared).toBe(true);
    };
    go(g, a);
    const luck = live.stats.get('luck');
    g.inventory.gain('gratitude');
    expect(live.stats.get('luck')).toBe(luck);
    expect(ITEM_BY_ID.get('gratitude')).toMatchObject({ quality: 3, stackable: false });
    g.inventory.gain('gratitude');
    expect(g.inventory.items.filter(it => it.def.id === 'gratitude')).toHaveLength(1);
    go(g, b);
    go(g, a);
    expect(marked(live, a)).toBeUndefined(); // a first visit or an uncleared return cannot spend it
    finish(a);
    expect(got()).toHaveLength(0); // the original roll failed
    go(g, b);
    finish(b);
    expect(got()).toHaveLength(1); // the original roll succeeded
    const safeCells = (r: RoomInfo) => live.spawnCells(r).cells.filter(({ x, z }: { x: number; z: number }) =>
      inRoomSpace(r, x, z) && !g.doors.inDoorway(Math.floor(x), r.y0, Math.floor(z)) &&
      !g.pickups.list.some(p => Math.floor(p.x) === Math.floor(x) && Math.floor(p.z) === Math.floor(z)));
    const chosen = safeCells(a).slice(0, 4);
    expect(chosen).toHaveLength(4);
    const [entry, breakHere, looseHere, pickupHere] = chosen;
    const cell = (spot: { x: number; z: number }, room: RoomInfo) => [Math.floor(spot.x), room.y0, Math.floor(spot.z)] as const;
    const origin = cell(breakHere, a);
    g.dw.set(...origin, MAT.stone);
    expect(g.breakBlock(...origin, 'intent', 'test')).toBe(true);
    const rubble = [...g.debris.dislodgedFrom.keys()].at(-1)!;
    expect(g.debris.dislodgedFrom.get(rubble)).toEqual(origin);
    g.debris.pos.set([looseHere.x, a.y0 + .5, looseHere.z], rubble * 3);
    const other = safeCells(b)[1];
    const outside = g.debris.spawn(MAT.stone, other.x, b.y0 + .5, other.z);
    const guarded = g.debris.spawn(MAT.stone, pickupHere.x, a.y0 + .5, pickupHere.z);
    const oldPickup = g.pickups.add('key', pickupHere.x, a.y0 + .15, pickupHere.z, a.id, null);
    const occupied = g.debris.spawn(MAT.crate, entry.x, a.y0 + .5, entry.z);
    // Fix the feet position at the occupied test cell while using the real room-entry hook.
    g.player.spawnAt(entry.x, a.y0, entry.z);
    g.player.body.onGround = true;
    live.trackPlace(0);
    expect(g.room).toBe(a.id);
    expect(marked(live, a)).toBe(true);
    expect(g.dw.get(...origin)).toBe(MAT.stone);
    expect(g.debris.isAlive(rubble)).toBe(false);
    expect(g.debris.isAlive(outside)).toBe(true);
    expect(g.debris.isAlive(guarded)).toBe(true);
    expect(g.debris.isAlive(occupied)).toBe(true);
    expect(g.dw.get(...cell(pickupHere, a))).toBe(AIR);
    expect(g.dw.get(...cell(entry, a))).toBe(AIR);
    expect(oldPickup.x).toBe(pickupHere.x);
    expect(got().filter(p => p.type === 'flask')).toHaveLength(1);
    expect(clear).toHaveBeenCalledTimes(2);
    go(g, b);
    expect(marked(live, b)).toBe(true); // the failed reroll is also spent
    expect(got().filter(p => p.type === 'flask')).toHaveLength(1);
    const n = got().length;
    go(g, a); go(g, b);
    expect(got()).toHaveLength(n);
    expect(clear).toHaveBeenCalledTimes(2);
    expect(calmRefusal(g.calmView())).toBeNull();
    expect(autosave.saveNow(g)).toBe(true);
    await autosave.flush();
    const written = await autosave.savedRun();
    expect(written?.rooms.rooms).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: a.id, revisited: true }),
      expect.objectContaining({ id: b.id, revisited: true }),
    ]));
    const reloaded = await game('ZZZZ-ZZZZ', store, runs);
    expect(reloaded.saved.kind).toBe('resumable');
    if (reloaded.saved.kind !== 'resumable') throw new Error('the written run should be loadable');
    expect(reloaded.g.resume(reloaded.saved.snapshot)).toEqual({ ok: true });
    const restored = reloaded.g as Any;
    expect(reloaded.g.dw.get(...origin)).toBe(MAT.stone);
    expect(marked(restored, a)).toBe(true);
    expect(marked(restored, b)).toBe(true);
    const noReuse = vi.spyOn(restored, 'rollCombatReward');
    go(reloaded.g, restored.rooms.get(a.id));
    expect(noReuse).not.toHaveBeenCalled();
    const legacy = structuredClone(reloaded.saved.snapshot);
    for (const room of legacy.rooms.rooms) delete room.revisited;
    legacy.practices.items.push('gratitude'); // formerly stackable copies should collapse harmlessly
    const parsedLegacy = runFromPart(runPart(legacy));
    expect(parsedLegacy).not.toBeNull();
    expect(reloaded.g.resume(parsedLegacy!)).toEqual({ ok: true });
    expect(marked(restored, a)).toBeUndefined();
    expect(reloaded.g.inventory.items.filter(it => it.def.id === 'gratitude')).toHaveLength(1);
  });

  it('requests a challenge checkpoint only when the final wave and its reward are complete', T, async () => {
    const { store } = memoryRecord();
    const runs = new MemoryRunStore();
    const { g, autosave } = await game(encodeSeed(42), store, runs);
    expect(settle(g)).toBeNull();
    const live = g as Any;
    for (let floor = 1; floor <= 9 && ![...live.rooms.values()].some((r: Any) => r.type === 'challenge'); floor++) live.carve(floor);
    const room = [...live.rooms.values()].find((r: Any) => r.type === 'challenge');
    expect(room).toBeDefined();
    const request = vi.spyOn(autosave, 'request');
    const challenge = { entries: 1, wave: 1, active: true, done: false, queue: [], next: 0, wasInside: false };
    live.challenges.set(room.id, challenge);
    g.player.spawnAt(room.hx + 6.5, room.y0 + 1, room.hz + 3.5);
    g.bus.on('roomClear', { priority: 10, source: 'test', fn: ev => { ev.drops = ['key']; } });

    live.updateChallenges(0);
    expect(challenge).toMatchObject({ wave: 2, active: true, done: false });
    expect(request).not.toHaveBeenCalled();
    live.autosave(0.5, 'play');
    expect(await autosave.savedRun()).toBeNull();

    challenge.wave = 3;
    challenge.queue.length = 0;
    live.updateChallenges(0);
    expect(challenge).toMatchObject({ active: false, done: true });
    expect(request).toHaveBeenCalledOnce();
    live.autosave(0.5, 'play');
    const written = await autosave.savedRun();
    expect(written?.rooms.challenges).toContainEqual({ room: room.id, entries: 1, done: true });
    expect(written?.things.pickups.filter(p => p.room === room.id && p.type === 'key')).toHaveLength(2);
  });


  it('checkpoints an overcome boss and its pedestal reward without a new room entry', T, async () => {
    const { store } = memoryRecord();
    const runs = new MemoryRunStore();
    const { g, autosave } = await game(encodeSeed(42), store, runs);
    expect(settle(g)).toBeNull();
    const live = g as Any;
    live.activate(1);
    const floor = live.floors.get(1);
    const room = floor.rooms.find((r: Any) => r.type === 'boss');
    const pedestal = floor.pedestals.find((p: Any) => p.boss);
    expect(pedestal?.item).toBeTruthy();
    live.enterBossRoom(room);
    live.bossRooms.get(1).spawned = true;
    expect(calmRefusal(g.calmView())).toBe('boss');
    expect(autosave.saveNow(g)).toBe(false);
    expect(await autosave.savedRun()).toBeNull();

    const request = vi.spyOn(autosave, 'request');
    live.bossDown(1, 'destroyed');
    live.bossDown(1, 'destroyed');
    expect(request).toHaveBeenCalledOnce();
    live.autosave(0.5, 'play');
    const checkpoint = await autosave.savedRun();
    expect(checkpoint?.rooms.rooms).toContainEqual(expect.objectContaining({ id: room.id, cleared: true }));
    expect(checkpoint?.rooms.bosses).toContainEqual(expect.objectContaining({ floor: 1, spawned: true, defeated: true }));
    expect(checkpoint?.things.pickups).toContainEqual(expect.objectContaining({ type: 'item', room: room.id, item: pedestal.item }));
  });


  it.each(['destroyed','converted'] as const)('saves boss %s with a practice banner and last intention in flight, then the reward once', T, async how => {
    const {store}=memoryRecord(),runs=new StalledRuns(),journal=criticalJournal();
    const first=await game(encodeSeed(42),store,runs,GEN_VERSION,journal),g=first.g,live=g as Any;
    expect(settle(g)).toBeNull();
    expect(first.autosave.saveNow(g)).toBe(true);
    await first.autosave.flush();
    live.activate(1);
    const floor=live.floors.get(1),r=floor.rooms.find((v:Any)=>v.type==='boss');
    g.player.spawnAt(r.hx+6.5,r.y0+1,r.hz+3.5);
    live.enterBossRoom(r);
    live.updateBossRoom(1,live.bossRooms.get(1),2);
    live.updateOmens(4);
    const boss=live.enemies.list.find((e:Any)=>e.alive&&e.spec.kind==='boss');
    expect(boss).toBeTruthy();boss.spawning=0;
    g.player.spawnAt(r.hx+6.5,r.y0+1,r.hz+3.5);
    live.room=g.player.room=r.id;
    live.depth=live.groundBand=live.maxDepth=1;
    const view=g.calmView.bind(g);
    vi.spyOn(g,'calmView').mockImplementation(()=>({...view(),onGround:false,window:true,intentions:1}));
    runs.stall=true;
    for(let i=0;i<2000&&boss.alive&&boss.faction!=='self';i++)
      live.intentTouch(boss.id,boss.maxHp/4,0,0,'intent','intent',how==='converted'?'positive':'negative',true);
    expect(live.bossRooms.get(1).defeated).toBe(true);
    live.bus.flush();
    live.autosave(0,'prompt');
    const before=await game(encodeSeed(77),store,runs,GEN_VERSION,journal);
    if(before.saved.kind!=='resumable') throw new Error('boss milestone missing');
    expect(before.saved.snapshot.rooms.bosses).toContainEqual(expect.objectContaining({floor:1,defeated:true,rewarded:true}));
    expect(await resumeSaved(before.saved.snapshot,{game:before.g,autosave:before.autosave,origin:'continue',runUnderWay:false})).toEqual({ok:true});
    const next=before.g as Any;
    const gift=next.pickups.list.find((p:Any)=>!p.taken&&p.room===r.id&&p.type==='item');
    expect(gift).toBeTruthy();
    const id=gift.item.id;
    expect(next.absorbPickup(gift)).toBe(true);
    next.autosave(0,'prompt');
    const last=await game(encodeSeed(88),store,runs,GEN_VERSION,journal);
    if(last.saved.kind!=='resumable') throw new Error('boss reward milestone missing');
    expect(last.saved.snapshot.practices.items).toContain(id);
    expect(last.saved.snapshot.things.pickups.some(q=>q.item===id&&q.room===r.id)).toBe(false);
  });

  it('saves an authored castle practice and removes its ground pickup exactly once, despite a banner', T, async () => {
    const {store}=memoryRecord(),runs=new StalledRuns(),journal=criticalJournal();
    const first=await game(encodeSeed(42),store,runs,GEN_VERSION,journal),g=first.g,live=g as Any;
    expect(settle(g)).toBeNull();
    expect(first.autosave.saveNow(g)).toBe(true);
    await first.autosave.flush();
    const p=live.pickups.list.find((q:Any)=>q.outerRewardId?.startsWith('ice:')&&!q.taken);
    expect(p).toBeTruthy();
    runs.stall=true;
    g.player.spawnAt(p.x,p.y,p.z);
    const view=g.calmView.bind(g);
    vi.spyOn(g,'calmView').mockImplementation(()=>({...view(),window:true,onGround:false,intentions:1}));
    expect(live.absorbPickup(p)).toBe(true);
    live.autosave(0,'prompt');
    const next=await game(encodeSeed(77),store,runs,GEN_VERSION,journal);
    if(next.saved.kind!=='resumable') throw new Error('castle milestone missing');
    expect(await resumeSaved(next.saved.snapshot,{game:next.g,autosave:next.autosave,origin:'continue',runUnderWay:false})).toEqual({ok:true});
    expect(next.g.inventory.copyCount(p.item.id)).toBe(1);
    expect(next.g.pickups.list.some(q=>q.outerRewardId===p.outerRewardId&&!q.taken)).toBe(false);
  });

  it('a death deletes the saved run, and the save record stays', T, async () => {
    const { store } = memoryRecord();
    const runs = new MemoryRunStore();
    const { g, autosave } = await game('ABCD-EFGH', store, runs);
    expect(settle(g)).toBeNull();
    expect(autosave.saveNow(g)).toBe(true);
    await autosave.flush();
    expect(await runs.read()).not.toBeNull();
    (g as Any).finishDeath('test', 'world');
    await autosave.flush();
    await Promise.resolve();
    expect(await runs.read()).toBeNull();
    // the dead body is never saved again
    autosave.request();
    expect(autosave.saveNow(g)).toBe(false);
    kept(store);
    // the next game offers no Continue
    expect((await new RunAutosave(runs).open()).kind).toBe('none');
  });

  it('a new run deletes the saved run', T, async () => {
    const { store } = memoryRecord();
    const runs = new MemoryRunStore();
    const { g, autosave } = await game('ABCD-EFGH', store, runs);
    expect(settle(g)).toBeNull();
    expect(autosave.saveNow(g)).toBe(true);
    await autosave.flush();
    g.newRun('ZZZZ-ZZZZ');
    await autosave.flush();
    await new Promise(r => setTimeout(r, 0));
    expect(await runs.read()).toBeNull();
  });

  it('an older header over a body that disagrees is not offered, and its bytes stay behind the replace question (#944, #1283)', T, async () => {
    const { store } = memoryRecord();
    const runs = new MemoryRunStore();
    const { g, autosave } = await game('ABCD-EFGH', store, runs);
    expect(settle(g)).toBeNull();
    expect(autosave.saveNow(g)).toBe(true);
    await autosave.flush();
    const stored = (await runs.read())!;
    await runs.write({ header: { ...stored.header, genVersion: GEN_VERSION - 1 }, bytes: stored.bytes });
    expect((await new RunAutosave(runs).open()).kind).toBe('unsupported');
    expect(await runs.read()).not.toBeNull();
  });

  it('a file whose run replaces the run under way asks first: declining changes nothing, accepting replaces it (#504)', T, async () => {
    const { store } = memoryRecord();
    const runs = new MemoryRunStore();
    const { g, autosave } = await game('ABCD-EFGH', store, runs);
    // the file: this seed's run, and progress the local record lacks
    expect(settle(g)).toBeNull();
    const fileRun = g.snapshot(7000)!;
    const extra = ACHIEVEMENTS[5].id;
    const fileMeta = defaultMeta();
    fileMeta.achievements[extra] = 500;
    const decoded = await decodeSave(await encodeSave({ meta: fileMeta, photos: emptyCache(), run: runPart(fileRun) }));
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    // the run here: another seed, under way and saved
    g.newRun('ZZZZ-ZZZZ');
    expect(settle(g)).toBeNull();
    expect(autosave.saveNow(g)).toBe(true);
    await autosave.flush();
    const localLabel = g.seedLabel;
    const localId = (await runs.readHeader())!.runId;
    expect(localId).not.toBe(fileRun.header.runId);
    const recordText = store.read();

    // a saved run alone asks too; a run under way asks
    expect(prepareImport(decoded, { game: g, autosave, runUnderWay: false })).toMatchObject({ kind: 'ready', ask: true });
    const step = prepareImport(decoded, { game: g, autosave, runUnderWay: true });
    expect(step).toMatchObject({ kind: 'ready', ask: true });
    if (step.kind !== 'ready') return;

    // declined: the question wrote nothing, so the run, the stored run and the record are as they were
    await autosave.flush();
    expect(store.read()).toBe(recordText);
    expect(g.saveRecord.achievements[extra]).toBeUndefined();
    expect(g.seedLabel).toBe(localLabel);
    expect((await runs.readHeader())!.runId).toBe(localId);

    // accepted: the progress is merged (never lowered) and the file's run replaces the run here, in play and in the store
    const out = applyImport(step, { game: g, metaStore: store, autosave, runUnderWay: true });
    expect('run' in out).toBe(true);
    if (!('run' in out)) return;
    expect(await resumeSaved(out.run, { game: g, autosave, origin: 'import', runUnderWay: true })).toEqual({ ok: true });
    await autosave.flush();
    expect(g.seedLabel).toBe(fileRun.header.seedLabel);
    expect((await runs.readHeader())!.runId).toBe(fileRun.header.runId);
    expect(loadMeta(store).achievements[extra]).toBe(500);
    kept(store);
  });

  it('a refused rebuild never deletes the stored run (Continue and a file, before and after the world is rebuilt)', T, async () => {
    const { store } = memoryRecord();
    const runs = new MemoryRunStore();
    const { g, autosave } = await game('ABCD-EFGH', store, runs);
    expect(settle(g)).toBeNull();
    expect(autosave.saveNow(g)).toBe(true);
    await autosave.flush();
    const snap = g.snapshot(7000)!;
    const storedId = (await runs.readHeader())!.runId;
    const label = g.seedLabel;
    const storedStill = async () => {
      await autosave.flush();
      await new Promise(r => setTimeout(r, 0));
      expect((await runs.readHeader())?.runId).toBe(storedId);
      expect(autosave.header?.runId).toBe(storedId);
    };

    // refused before the world is touched (an id this build does not know): nothing changes
    const unknown: RunSnapshot = { ...snap, practices: { ...snap.practices, items: ['no-such-practice'] } };
    expect(await resumeSaved(unknown, { game: g, autosave, origin: 'continue', runUnderWay: false })).toEqual({ ok: false, touched: false, restored: false });
    expect(g.seedLabel).toBe(label);
    await storedStill();

    // refused after it (a floor's fingerprint differs): a fresh run stands in, and the stored run stays
    expect(snap.world.fingerprints.length).toBeGreaterThan(0);
    const differs: RunSnapshot = { ...snap, world: { ...snap.world, fingerprints: snap.world.fingerprints.map(f => (f + 1) >>> 0) } };
    expect(await resumeSaved(differs, { game: g, autosave, origin: 'continue', runUnderWay: false })).toEqual({ ok: false, touched: true, restored: false });
    await storedStill();

    // a file's run refused over a run under way: the stored run (the run under way, saved first) is rebuilt
    expect(g.resume(snap)).toEqual({ ok: true });
    expect(await resumeSaved(differs, { game: g, autosave, origin: 'import', runUnderWay: true })).toEqual({ ok: false, touched: true, restored: true });
    expect(g.seedLabel).toBe(label);
    await storedStill();
  });
  it("a file's run over a run under way that is not calm writes nothing: the run and the stored run stay (#504)", T, async () => {
    const { store } = memoryRecord();
    const runs = new MemoryRunStore();
    const { g, autosave } = await game('ABCD-EFGH', store, runs);
    expect(settle(g)).toBeNull();
    const fileRun = g.snapshot(7000)!;
    const extra = ACHIEVEMENTS[5].id;
    const fileMeta = defaultMeta();
    fileMeta.achievements[extra] = 500;
    const decoded = await decodeSave(await encodeSave({ meta: fileMeta, photos: emptyCache(), run: runPart(fileRun) }));
    if (!decoded.ok) throw new Error('decode');
    g.newRun('ZZZZ-ZZZZ');
    expect(settle(g)).toBeNull();
    expect(autosave.saveNow(g)).toBe(true);
    await autosave.flush();
    const localLabel = g.seedLabel;
    const localId = (await runs.readHeader())!.runId;
    const recordText = store.read();
    const step = prepareImport(decoded, { game: g, autosave, runUnderWay: true });
    if (step.kind !== 'ready') throw new Error('step');

    // the moment is not calm (a fight, a fall): the run under way cannot be saved, so the file is not applied
    const calm = vi.spyOn(g, 'snapshot').mockReturnValue(null);
    expect(applyImport(step, { game: g, metaStore: store, autosave, runUnderWay: true })).toEqual({ key: 'save.importNotCalm' });
    expect(await resumeSaved(step.run!, { game: g, autosave, origin: 'import', runUnderWay: true })).toEqual({ ok: false, touched: false, restored: false });
    calm.mockRestore();
    await autosave.flush();
    expect(store.read()).toBe(recordText);
    expect(g.saveRecord.achievements[extra]).toBeUndefined();
    expect(g.seedLabel).toBe(localLabel);
    expect((await runs.readHeader())!.runId).toBe(localId);
    expect(autosave.header?.runId).toBe(localId);
  });
});

/** The real Game and its action dispatcher with just the display surface replaced in Node. */
function cartographerDialog(g: GameT) {
  const live = g as Any;
  const clear = () => { hud.bannerOpen = false; hud.presenceOfferOpen = false; hud.presenceChoiceOpen = false; };
  const hud = {
    bannerOpen: false, presenceOfferOpen: false, presenceChoiceOpen: false,
    closePresenceOffer: vi.fn(clear),
    confirmBanner: vi.fn(clear),
    presenceOfferCard: vi.fn((..._args: unknown[]) => { clear(); hud.bannerOpen = hud.presenceOfferOpen = true; }),
    presenceChoiceCard: vi.fn((..._args: unknown[]) => { clear(); hud.bannerOpen = hud.presenceChoiceOpen = true; }),
    presenceCard: vi.fn((..._args: unknown[]) => { clear(); hud.bannerOpen = true; }),
    toast: vi.fn(),
  };
  Object.setPrototypeOf(hud, live.hud);
  live.hud = hud;
  live.input = Object.setPrototypeOf({ modal: false }, live.input);
  return hud;
}

async function cartographerGame() {
  const { store } = memoryRecord(), runs = new MemoryRunStore();
  const first = await game(encodeSeed(42), store, runs), g = first.g as Any;
  expect(settle(first.g)).toBeNull();
  const floor = dwellerFloorOf(g.rng, 'cartographer');
  for (let k = 1; k <= floor; k++) { g.carve(k); g.activate(k); }
  const enemy = g.enemies.list.find((e: Any) => e.def === 'cartographer');
  expect(enemy).toBeDefined();
  const room = g.rooms.get(enemy.room);
  const approach = (at = g, actor = enemy) => {
    at.player.spawnAt(actor.body.x + 0.8, actor.body.y, actor.body.z);
    at.player.body.onGround = true;
    at.room = at.player.room = room.id;
    at.depth = at.groundBand = at.maxDepth = floor;
    at.visited.add(room.id);
    at.updatePresences();
  };
  const leave = (at = g, actor = enemy) => {
    at.player.spawnAt(actor.body.x + 3, actor.body.y, actor.body.z);
    at.player.body.onGround = true;
    at.room = -99;
    at.updatePresences();
  };
  return { ...first, live: g, hud: cartographerDialog(first.g), enemy, floor, room, store, runs, approach, leave };
}

const shell = PART_BY_ID.get('panic.flesh')!;
const silk = PART_BY_ID.get('critic.mind')!;
const otherMind = [...PART_BY_ID.values()].find(p => p.kind === 'mind' && p.id !== silk.id)!;
const GIVE = 'presence-offer-accept', KEEP = 'presence-offer-decline';

describe('the Cartographer offers, returns to play, and saves discoveries (#570)', () => {
  for (const [first, second, firstKind, missing] of [[shell, silk, 'shell', 'silk'], [silk, shell, 'silk', 'shell']] as const) {
    it(`continues after ${firstKind}, and reveals the secret only when ${missing} is given, even after Continue`, T, async () => {
      const { g, live, hud, autosave, approach, leave, store, runs, floor } = await cartographerGame();
      g.player.hand = [first];
      approach();
      expect(live.pendingPresenceOffer?.carried).toBe(first);
      g.act(GIVE);
      expect(hud.toast).not.toHaveBeenCalledWith('presence.offer.stale');
      expect(g.player.hand).toEqual([]);
      expect(g.secretRevealed).toBe(false);
      expect(live.starMarks.secret).toBeUndefined();
      expect(hud.presenceCard).toHaveBeenLastCalledWith('presence.cartographer.name', [`presence.cartographer.secret.${missing}`]);
      live.updatePresences();
      expect(hud.presenceOfferOpen || hud.presenceChoiceOpen || live.input.modal).toBe(false);
      expect(autosave.saveNow(g)).toBe(false); // wait until the player dismisses the reply
      hud.confirmBanner();
      live.updatePresences();
      expect(hud.bannerOpen).toBe(false);
      live.autosave(0.1, 'play');
      const committed = await autosave.savedRun();
      expect(committed?.story.lists.secretGiven).toEqual([firstKind]);
      expect(committed?.player.hand).toEqual([]);

      const restored = await game(encodeSeed(7), store, runs);
      expect(restored.saved.kind).toBe('resumable');
      if (restored.saved.kind !== 'resumable') return;
      expect(restored.g.resume(restored.saved.snapshot)).toEqual({ ok: true });
      const resumed = restored.g as Any;
      const resumedHud = cartographerDialog(restored.g);
      const enemy = resumed.enemies.list.find((e: Any) => e.def === 'cartographer' && e.alive);
      expect(enemy).toBeDefined();
      leave(resumed, enemy);
      approach(resumed, enemy);
      expect(resumedHud.presenceChoiceCard.mock.lastCall?.slice(0, 3)).toEqual(['presence.cartographer.name', 'presence.cartographer.question', ['presence.cartographer.opt.map']]);
      restored.g.act(KEEP);
      resumed.updatePresences();
      expect(resumedHud.bannerOpen).toBe(false);
      leave(resumed, enemy);
      restored.g.player.hand = [second];
      approach(resumed, enemy);
      restored.g.act(GIVE);
      expect(restored.g.player.hand).toEqual([]);
      expect(restored.g.secretRevealed).toBe(true);
      const secret = resumed.floors.get(floor).secret;
      expect(resumed.starMarks.secret).toEqual({ floor, gx: secret.gx, gz: secret.gz });
      expect(resumedHud.presenceCard).toHaveBeenLastCalledWith('presence.cartographer.name', ['presence.cartographer.secret.revealed', 'presence.cartographer.secret.dig'], expect.anything());
      resumedHud.confirmBanner();
      restored.g.act(GIVE); // a stray duplicate click takes nothing
      resumed.updatePresences();
      expect(resumedHud.bannerOpen).toBe(false);
    });
  }

  it('lets Keep and a changed offering exit, then takes just the two named parts together on a fresh approach', T, async () => {
    const { g, live, hud, approach, leave, store, runs, autosave } = await cartographerGame();
    const duplicate = PART_BY_ID.get('avoidance.flesh')!;
    g.player.hand = [duplicate, silk, shell];
    approach();
    expect(hud.presenceOfferCard.mock.lastCall?.at(1)).toEqual([shell, silk]);
    g.act(KEEP);
    live.updatePresences();
    expect(hud.bannerOpen || live.input.modal).toBe(false);
    expect(g.player.hand).toEqual([duplicate, silk, shell]);
    leave();
    approach();
    g.player.hand[1] = otherMind; // the offered second slot changed before Give
    g.act(GIVE);
    live.updatePresences();
    expect(hud.toast).toHaveBeenLastCalledWith('presence.offer.stale');
    expect(hud.bannerOpen || live.input.modal).toBe(false);
    expect(g.player.hand).toEqual([duplicate, otherMind, shell]);
    expect(g.secretRevealed).toBe(false);
    leave();
    g.player.hand[1] = silk;
    approach();
    g.act(GIVE);
    expect(g.player.hand).toEqual([duplicate]);
    expect(g.secretRevealed).toBe(true);
    hud.confirmBanner();
    live.autosave(0.1, 'play');
    const committed = await autosave.savedRun();
    expect(committed?.story.lists.secretGiven).toEqual(['shell', 'silk']);
    const restored = await game(encodeSeed(7), store, runs);
    expect(restored.saved.kind).toBe('resumable');
    if (restored.saved.kind !== 'resumable') return;
    expect(restored.g.resume(restored.saved.snapshot)).toEqual({ ok: true });
    expect((restored.g as Any).starMarks.secret).toEqual(live.starMarks.secret);
  });

  it('lets the ordinary map explain a missing cost without reopening and preserves an unfinished secret after charting', T, async () => {
    const { g, live, hud, enemy, approach, leave, room } = await cartographerGame();
    g.player.hand = [shell];
    approach();
    g.act(GIVE);
    hud.confirmBanner();
    leave();
    approach();
    g.act('presence-choice-0');
    expect(hud.presenceCard).toHaveBeenLastCalledWith('presence.cartographer.name', ['presence.cartographer.map.need']);
    live.updatePresences();
    expect(hud.presenceChoiceOpen || live.input.modal).toBe(false);
    hud.confirmBanner();
    live.updatePresences();
    expect(hud.bannerOpen).toBe(false);
    leave();
    g.player.hand = [otherMind];
    approach();
    g.act(GIVE);
    expect(live.starMarks.charted.has(room.id)).toBe(true);
    expect(g.secretRevealed).toBe(false);
    expect(enemy.alive).toBe(true);
    hud.confirmBanner();
    leave();
    g.player.hand = [silk];
    approach();
    g.act(GIVE);
    expect(g.secretRevealed).toBe(true);
    expect(g.player.hand).toEqual([]);
    expect(hud.presenceOfferOpen).toBe(false);
  });
});

it('does not wake Resistance in a dug pocket above the arena, but does on a real entry', T, async () => {
  const {store} = memoryRecord();
  const {g} = await game(encodeSeed(42), store, new MemoryRunStore());
  const live = g as Any;
  live.activate(1);
  const floor = live.floors.get(1);
  const room = floor.rooms.find((r: Any) => r.type === 'boss');
  const boss = floor.boss;
  expect(boss).toBe('resistance');
  const upper = live.floors.get(0);
  const y = upper.spawn[1] - 4;
  const sample = [...room.open.entries()].find(([i, value]) => {
    if (!value) return false;
    const x=room.x0 + i % room.w, z=room.z0 + Math.floor(i / room.w);
    return live.roomAt(x+.5,y+.1,z+.5)?.id === room.id && !live.world.solid(x,room.y0,z);
  })!;
  expect(sample).toBeTruthy();
  const x = room.x0 + sample[0] % room.w + .5;
  const z = room.z0 + Math.floor(sample[0] / room.w) + .5;
  expect(y).toBeGreaterThanOrEqual(room.y0+room.height);
  live.player.spawnAt(upper.spawn[0],upper.spawn[1],upper.spawn[2]);
  live.trackPlace(0);
  const top = { x, y, z };
  // An isolated breach cut into the separator, not into the actual arena.
  for(let dy=0;dy<3;dy++) live.world.set(Math.floor(x),y+dy,Math.floor(z),0);
  expect(live.solid(Math.floor(x),y,Math.floor(z))).toBe(false);
  Object.assign(live.player.body,top);
  live.trackPlace(0);
  for (let i=0;i<30;i++) live.trackPlace(.05);
  for (let i=0;i<80;i++) live.updateOmens(.05);
  const bar: Any = {data:null, bossBar(v:Any){this.data=v;}};
  live.hud = new Proxy(live.hud, { get: (target, key) => key === 'bossBar' ? bar.bossBar.bind(bar) : Reflect.get(target, key) });
  live.syncBossBar();
  expect(live.room).not.toBe(room.id);
  expect(live.bossRooms.has(1)).toBe(false);
  expect(bar.data).toBeNull();
  Object.assign(live.player.body, { x, y: room.y0, z });
  live.falling = true;
  live.trackPlace(0);
  expect(live.bossRooms.has(1)).toBe(false);
  live.falling = false;
  live.trackPlace(0);
  expect(live.bossRooms.has(1)).toBe(true);
  for (let i=0;i<30;i++) live.trackPlace(.05);
  for (let i=0;i<80;i++) live.updateOmens(.05);
  live.syncBossBar();
  expect(live.enemies.list.some((e: Any) => e.alive && e.def === 'resistance' && e.room === room.id)).toBe(true);
  expect(bar.data?.name).toBeTruthy();
});


describe('tree labs save round trip', () => {
  it('keeps both unlimited laboratories, including on Continue', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const first = await game(encodeSeed(42), store, runs);
    const a = first.g as Any;
    a.growStory(0); a.growStory(5);
    const coords = [a.tree.laboratory(0), a.tree.laboratory(5)];
    expect(coords.every(Boolean)).toBe(true);
    for (const c of coords) {
      const lab = a.labs.get(a.stationKey(c.x, c.y, c.z));
      expect(lab.unlimited).toBe(true);
      lab.bulb.push(1);
    }
    expect(settle(first.g)).toBeNull();
    const snapshot = first.g.snapshot(4444)!;
    expect(snapshot.header.genVersion).toBe(GEN_VERSION);
    const second = await game(encodeSeed(42), store, new MemoryRunStore());
    expect(second.g.resume(snapshot)).toEqual({ ok: true });
    const b = second.g as Any;
    for (const c of coords) expect(b.labs.get(b.stationKey(c.x,c.y,c.z))).toMatchObject({ unlimited: true, bulb: [1], brews: 3 });
    const encoded = await encodeSave({ meta: second.g.saveRecord, run: runPart(second.g.snapshot(5555)!) });
    const decoded = await decodeSave(encoded);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) expect(runFromPart(decoded.run)?.header.genVersion).toBe(GEN_VERSION);
  });
});

describe('opening the pause card saves the run (#996)', () => {
  it('a pause opened from play saves the active run; resume works; each new pause saves again', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const first = await game(encodeSeed(42), store, runs);
    const g = first.g as Any;
    expect(settle(first.g)).toBeNull();
    g.autosave(0.1, 'play'); // the entry checkpoint of the new run is saved here
    await first.autosave.flush();
    const write = vi.spyOn(runs, 'write');
    g.autosave(0.1, 'play'); // play alone does not save
    await first.autosave.flush();
    expect(write).not.toHaveBeenCalled();
    g.autosave(0.1, 'paused');
    await first.autosave.flush();
    expect(write).toHaveBeenCalledTimes(1);
    expect(await runs.readHeader()).not.toBeNull();
    // resume: the frame goes back to play, the world and the record are untouched
    g.autosave(0.1, 'play');
    expect(g.autosaveCtx).toBe('play');
    expect(write).toHaveBeenCalledTimes(1);
    g.autosave(0.1, 'paused');
    await first.autosave.flush();
    expect(write).toHaveBeenCalledTimes(2);
    kept(store);
  });

  it('entering pause from a prompt or the inventory does not save; entering it from play does', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const first = await game(encodeSeed(42), store, runs);
    const g = first.g as Any;
    expect(settle(first.g)).toBeNull();
    g.autosave(0.1, 'play'); // the entry checkpoint of the new run is saved here
    await first.autosave.flush();
    const write = vi.spyOn(runs, 'write');
    for (const from of ['prompt', 'inventory'] as const) {
      g.autosave(0.1, 'play');
      g.autosave(0.1, from);
      g.autosave(0.1, 'paused');
      await first.autosave.flush();
      expect(write).not.toHaveBeenCalled();
    }
    g.autosave(0.1, 'play');
    g.autosave(0.1, 'paused');
    await first.autosave.flush();
    expect(write).toHaveBeenCalledTimes(1);
    kept(store);
  });

  it('a failing save never blocks the pause card', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const first = await game(encodeSeed(42), store, runs);
    const g = first.g as Any;
    expect(settle(first.g)).toBeNull();
    const write = vi.spyOn(runs, 'write').mockRejectedValue(new Error('quota'));
    g.autosave(0.1, 'play');
    expect(() => g.autosave(0.1, 'paused')).not.toThrow();
    await expect(first.autosave.flush()).resolves.toBeUndefined();
    expect(write).toHaveBeenCalled();
    expect(g.autosaveCtx).toBe('paused');
  });

  it('a death never saves, even when the pause card opens from the death screen', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const first = await game(encodeSeed(42), store, runs);
    const g = first.g as Any;
    expect(settle(first.g)).toBeNull();
    g.autosave(0.1, 'play'); // the entry checkpoint of the new run is saved here
    await first.autosave.flush();
    await runs.remove();
    const write = vi.spyOn(runs, 'write');
    g.autosave(0.1, 'dead');
    g.autosave(0.1, 'paused');
    await first.autosave.flush();
    expect(write).not.toHaveBeenCalled();
    expect(await runs.readHeader()).toBeNull();
  });

  it('no run attached means no save and no error on pause', T, async () => {
    const { store } = memoryRecord(), runs = new MemoryRunStore();
    const { Game } = await import('../src/game/game');
    const g = new Game({} as HTMLCanvasElement, encodeSeed(42), { meta: loadMeta(store), store }, false) as Any;
    expect(settle(g)).toBeNull();
    expect(() => { g.autosave(0.1, 'play'); g.autosave(0.1, 'paused'); }).not.toThrow();
    expect(await runs.readHeader()).toBeNull();
  });
});
