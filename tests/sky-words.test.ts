// The deities' words at their defeat (issue #359, docs/design/built/sky/guardians/README.md "Words"): each deity
// speaks a short ecological monologue once, on the existing Presence card (host.card), after its gift, without a duplicate toast;
// every line exists in English and Spanish.

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { ActorRegistry } from '../src/entities/actors';
import { EN } from '../src/i18n/locales/en';
import { ES } from '../src/i18n/locales/es';
import type { Body } from '../src/physics/voxel-collide';
import { DEITIES } from '../src/sky/creatures/deities';
import { DEITY_WORDS, WORDS_LINES } from '../src/sky/creatures/deities/words';
import { Puff } from '../src/sky/creatures/puff';
import { SkyCreatures } from '../src/sky/creatures/system';
import {
  ANIMALS, type CreatureDeps, type DeityDef, type DeityModel, type FloorGraph, type HindranceRunnerApi, type Place,
  type SkyEffectsApi, type SkyFloorPlan, type SkyHost, type TowerKnockApi,
} from '../src/sky/types';

const DT = 0.1;
const SEAT = { x: 0, y: 10, z: 0 };

/** A test deity on the machine, with a host that logs every toast, gift and card, in order. */
function rig(won: DeityDef['won']) {
  const calls: string[] = [];
  const cards: { name: string; lines: readonly string[] }[] = [];
  const player: Body = { x: 6, y: 10, z: 0, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: true };
  const host = {
    time: () => 0,
    player: () => ({ body: player, eye: { x: 0, y: 0, z: 0 }, aim: { x: 1, y: 0, z: 0 }, hand: [], push() {}, slow() {}, hold() {}, carry() {} }),
    fork: (...path: (string | number)[]) => new Rng(path.length * 7 + 1),
    fx: () => {},
    cue: () => {},
    toast: (k: string) => { calls.push(`toast:${k}`); },
    gift: (id: string) => { calls.push(`gift:${id}`); },
    card: (name: string, lines: readonly string[]) => { calls.push(`card:${name}`); cards.push({ name, lines }); },
    bar: () => {},
  } as unknown as SkyHost;
  const actors = new ActorRegistry();
  actors.setRealm('sky');
  const runner = { start: () => 1 } as unknown as HindranceRunnerApi;
  const deps: CreatureDeps = {
    actors, runner, effects: {} as SkyEffectsApi, puff: new Puff(host), knock: {} as TowerKnockApi,
    spirit: { update() {}, canDrain: () => true, drain: () => true, contact: () => true },
  };
  const seat: Place = { id: 0, kind: 'seat', x: SEAT.x, y: SEAT.y, z: SEAT.z, w: 3, d: 3, tag: 0 };
  const graph: FloorGraph = { places: [seat], links: [] };
  const plan = {
    index: 1, animal: 'panda', y0: 0, y1: 30, shapes: [], graph, seat, spawns: [], nests: [], route: [], gate: { x: 0, z: 0, r: 2 }, platforms: [],
  } as unknown as SkyFloorPlan;
  const model: DeityModel = { body: [], head: [], hw: 0.5, h: 1, progress: () => {} };
  const def: DeityDef = {
    animal: 'panda', floor: 1, hits: 360, telegraph: 1, recover: 1, rest: [1, 1, 1], sight: 10, hover: 0, teleport: false,
    attacks: [], ally: { act: 'sit', every: 4, cap: 30 }, knock: 'nudge', won, model,
  };
  const creatures = new SkyCreatures(new THREE.Group(), host, deps);
  const actor = creatures.spawnDeity(def, plan);
  const step = (n = 1) => { for (let i = 0; i < n; i++) creatures.update(DT, 1); };
  const touch = (n: number) => {
    for (let i = 0; i < n; i++) creatures.touch(actor.id, 'positive', true, { x: 0.5, y: 11, z: 0.5 }, 'intent');
  };
  return { calls, cards, actor, step, touch };
}

describe('a deity speaks at its defeat', () => {
  it('shows its words once, on a Presence card, after its gift, without a duplicate toast', () => {
    const r = rig({ toast: 'sky.panda.won', gift: 'self-distancing', words: DEITY_WORDS.panda, play: () => {} });
    r.step();
    r.touch(23);
    expect(r.cards).toEqual([]);
    r.touch(1);
    expect(r.actor.state).toBe('Won');
    expect(r.calls).toEqual(['gift:self-distancing', 'card:sky.panda.name']);
    expect(r.cards).toEqual([{ name: 'sky.panda.name', lines: DEITY_WORDS.panda.lines }]);
    // more touches and time after the win never open the card again
    r.touch(10);
    r.step(50);
    expect(r.cards).toHaveLength(1);
  });

  it('a deity with no words opens no card', () => {
    const r = rig({ toast: null, play: () => {} });
    r.step();
    r.touch(24);
    expect(r.actor.state).toBe('Won');
    expect(r.cards).toEqual([]);
  });
});

describe('the five monologues', () => {
  it('every deity has its own words, and its gift still comes with them', () => {
    for (const a of ANIMALS) {
      expect(DEITIES[a].won.words).toBe(DEITY_WORDS[a]);
      expect(DEITIES[a].won.gift).toBeTruthy();
      expect(DEITY_WORDS[a].name).toBe(`sky.${a}.name`);
    }
  });

  it('is three to five lines each, every line its own', () => {
    expect(WORDS_LINES).toBeGreaterThanOrEqual(3);
    expect(WORDS_LINES).toBeLessThanOrEqual(5);
    const all = ANIMALS.flatMap(a => DEITY_WORDS[a].lines);
    for (const a of ANIMALS) expect(DEITY_WORDS[a].lines).toHaveLength(WORDS_LINES);
    expect(new Set(all).size).toBe(all.length);
  });

  it('every name and line exists, non-empty, in English and Spanish, and they differ', () => {
    for (const a of ANIMALS) {
      for (const key of [DEITY_WORDS[a].name, ...DEITY_WORDS[a].lines]) {
        const en = EN.messages[key], es = ES.messages[key];
        expect(typeof en === 'string' && en.trim().length > 0, `${key} en`).toBe(true);
        expect(typeof es === 'string' && es.trim().length > 0, `${key} es`).toBe(true);
        expect(es, key).not.toBe(en);
      }
    }
  });

  it('carry the air, the water and the earth in plain words', () => {
    const text = (a: (typeof ANIMALS)[number]) => DEITY_WORDS[a].lines.map(k => EN.messages[k] as string).join(' ').toLowerCase();
    expect(text('horse')).toContain('air');
    expect(text('koala')).toContain('air');
    expect(text('elephant')).toContain('water');
    expect(text('lion')).toMatch(/soil|earth/);
    expect(text('panda')).toContain('forest');
  });

  it('the game shows host.card on the existing Presence card type, not a new pop-up', () => {
    const game = readFileSync(new URL('../src/game/game.ts', import.meta.url), 'utf8');
    expect(game).toContain('card: (name, lines) => this.hud.presenceCard(name, lines)');
    const skill = readFileSync(new URL('../.claude/skills/sotano-popups/SKILL.md', import.meta.url), 'utf8');
    expect(skill).toContain('| **Presence card** | `#banner` | `presenceCard(');
  });
});
