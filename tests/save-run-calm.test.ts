// The save point (RUN-SAVE §4): a run is saved only at a calm moment. The rule is pure (save/run-calm.ts); the Game's
// view of its state (Game.calmView) and its refusal (Game.snapshot returns null) run here on a stand-in object that
// holds only what they read, as other game tests do (a Game needs WebGL and the DOM).

import { beforeAll, describe, expect, it, vi } from 'vitest';
import { calmRefusal, isCalm, type CalmView } from '../src/save/run-calm';

vi.hoisted(() => {
  const g = globalThis as { matchMedia?: unknown };
  g.matchMedia ??= () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined });
});

const calm = (): CalmView => ({
  sandbox: false, debug: false, readOnly: false, dead: false, realm: 'dungeon', sanctuaryOpen: false, onGround: true,
  inElement: false, falling: false, roomSealed: false, fighting: false, challenge: false, boss: false, bombs: 0, intentions: 0,
  missiles: 0, projectiles: 0, blasts: 0, delayed: 0, window: false, rite: false, timeScale: 1,
});

describe('the calm rule (pure)', () => {
  it('a quiet moment in the dungeon is calm', () => {
    expect(calmRefusal(calm())).toBeNull();
    expect(isCalm(calm())).toBe(true);
  });

  const cases: [Partial<CalmView>, string][] = [
    [{ sandbox: true }, 'sandbox'], [{ debug: true }, 'debug'], [{ readOnly: true }, 'readOnly'], [{ dead: true }, 'dead'],
    [{ realm: 'sky' }, 'realm'], [{ realm: 'dimension' }, 'realm'], [{ sanctuaryOpen: true }, 'sanctuary'], [{ onGround: false }, 'airborne'],
    [{ inElement: true }, 'element'], [{ falling: true }, 'falling'], [{ roomSealed: true }, 'sealed'], [{ fighting: true }, 'fighting'],
    [{ challenge: true }, 'challenge'], [{ boss: true }, 'boss'], [{ bombs: 1 }, 'bomb'], [{ intentions: 2 }, 'intention'],
    [{ missiles: 1 }, 'missile'], [{ projectiles: 3 }, 'projectile'], [{ blasts: 1 }, 'blast'], [{ delayed: 1 }, 'delayed'],
    [{ window: true }, 'window'], [{ rite: true }, 'rite'], [{ timeScale: 0.5 }, 'timeScale'],
  ];
  for (const [change, reason] of cases) {
    it(`refuses: ${reason} (${JSON.stringify(change)})`, () => {
      expect(calmRefusal({ ...calm(), ...change })).toBe(reason);
    });
  }
});

describe('Game.calmView and Game.snapshot on a stand-in', () => {
  let Game: typeof import('../src/game/game').Game;
  beforeAll(async () => {
    ({ Game } = await import('../src/game/game'));
  }, 30000);

  type RoomFlags = { cleared: boolean; started: boolean; sealed: boolean };
  /** The fields calmView reads, at a calm moment of a live run. */
  function standIn(over: Record<string, unknown> = {}) {
    return Object.assign(Object.create(Game.prototype), {
      roomState: new Map<number, RoomFlags>([[1, { cleared: true, started: true, sealed: false }]]),
      sandbox: null, runDebug: false, meta: { readOnly: false },
      player: { dead: false, body: { onGround: true } }, dimension: null, realm: 'dungeon',
      hud: { sanctuaryOpen: false, bannerOpen: false, tollOpen: false },
      playerIn: new Set(), falling: false, serpentFalling: false, omens: [], challenges: new Map(), bossRooms: new Map(),
      debris: { fuse: new Float32Array(4) }, bombBlast: new Map(), intents: { count: 0 }, missiles: { list: [] },
      enemies: { pressure: () => ({ hazards: 0, projectiles: 0 }) }, blasts: { pending: 0 }, spits: [], returning: null,
      pendingPresenceOffer: null, pendingPresenceChoice: null, pendingRebirth: false, vigil: { asking: false, walking: false }, rite: { active: false }, photo: null,
      restartT: 0, expelT: 0, revealT: -1, gate: { busy: false }, kairos: { stopped: false }, burningDue: 0, illuminated: false,
      timeScale: 1, worm: null,
      ...over,
    }) as InstanceType<typeof Game>;
  }

  it('reads a calm moment as calm', () => {
    expect(calmRefusal(standIn().calmView())).toBeNull();
  });

  const refused: [string, Record<string, unknown>, string][] = [
    ['a sealed room', { roomState: new Map([[1, { cleared: false, started: true, sealed: true }]]) }, 'sealed'],
    ['a fight under way', { roomState: new Map([[1, { cleared: false, started: true, sealed: false }]]) }, 'fighting'],
    ['a live bomb', { debris: { fuse: Float32Array.from([0, 2.5]) } }, 'bomb'],
    ['a debug override', { runDebug: true }, 'debug'],
    ['the sandbox', { sandbox: { id: 'scenario' } }, 'sandbox'],
    ['the lab (a sandbox run stepped by the lab)', { sandbox: { id: 'lab' }, paused: true }, 'sandbox'],
    ['a read-only record', { meta: { readOnly: true } }, 'readOnly'],
    ['a delayed action', { spits: [{ t: 1, run: () => undefined }] }, 'delayed'],
    ['a boss awake', { bossRooms: new Map([[1, { spawned: true, defeated: false }]]) }, 'boss'],
    ['a banner', { hud: { sanctuaryOpen: false, bannerOpen: true, tollOpen: false } }, 'window'],
    ['the sky', { realm: 'sky' }, 'realm'],
    ['slowed time', { timeScale: 0.5 }, 'timeScale'],
    ['the worm up', { worm: { calm: false } }, 'boss'],
  ];
  for (const [what, over, reason] of refused) {
    it(`snapshot is refused: ${what}`, () => {
      const g = standIn(over);
      expect(calmRefusal(g.calmView())).toBe(reason);
      expect(g.snapshot()).toBeNull();
    });
  }
});
