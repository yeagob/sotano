import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Enemies, type EnemyHost } from '../src/entities/enemies';
import { PRESENCE_BY_ID } from '../src/content/presences';
import type { Actor } from '../src/entities/actors';

// The Gardener waits on the surface with room -1: no room holds it (game.ts spawnGardener). The room lookup of the
// game answers undefined for that id. Every frame of the world runs Enemies.update, so an update that reads the
// room of a roomless presence throws, and the rest of the frame (debris, cracks) never runs. Regression for the
// hotfix that made the leash skip a roomless enemy.
describe('presences with no room', () => {
  const host = (): EnemyHost => ({
    solid: () => false, worldVersion: () => 1, actors: () => [] as Actor[], actor: () => undefined,
    room: (id: number) => (id === 0 ? { id: 0, x0: 0, y0: 0, z0: 0, w: 13, d: 7, hx: 0, hz: 0 } : undefined),
    elemVersion: () => 0, pickupsIn: () => [],
    hazard: () => null, contact: () => {}, practices: () => [], health: () => 48, bombs: () => 0, placeBomb: () => {}, projectileHit: () => {}, projectileBlock: () => false,
    smash: () => false, burst: () => {}, died: () => {}, particles: () => {}, hurtActor: () => {},
    affectActor: () => {}, arena: () => {}, summon: () => {}, cue: () => {}, quake: () => {}, drop: () => {},
  } as unknown as EnemyHost);

  it('the Gardener updates for many frames without throwing, and stays where it was placed', () => {
    const en = new Enemies(new THREE.Scene(), host());
    const def = PRESENCE_BY_ID.get('gardener')!;
    const e = en.spawn(def, 9, -1, 40.5, 150, 56.5, 1, def.speed, 0, new Set(['presence']));
    e.faction = 'neutral';
    e.spawning = 0;
    for (let i = 0; i < 120; i++) expect(() => en.update(1 / 60)).not.toThrow();
    expect(e.alive).toBe(true);
    expect(e.body.x).toBeCloseTo(40.5, 3);
    expect(e.body.z).toBeCloseTo(56.5, 3);
  });
});
