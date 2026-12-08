// The player's near light (issue #619): one faint warm light the player carries in the dark, reaching about a block and no
// farther, off where the rooms' fires already light the spot. Its numbers come from the constants of player-light.ts.

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { pal } from '../src/content/palette';
import { LightCandidates } from '../src/render/dynamic-lights';
import {
  addPlayerLight, FIRE_SHADE, PLAYER_LIGHT_ENERGY, PLAYER_LIGHT_HEIGHT, PLAYER_LIGHT_HEX, PLAYER_LIGHT_RADIUS, PLAYER_LIGHT_TOKEN, playerLightEnergy,
} from '../src/render/player-light';
import { RoomLight, type LitRoom } from '../src/render/room-light';

/** The shader's falloff of one light at distance d (dynamic-lights.ts FRAGMENT_TERM): (1 − d²/R²)², 0 past R. */
function falloff(d: number, reach = PLAYER_LIGHT_RADIUS): number {
  const d2 = d * d, r2 = reach * reach;
  if (d2 >= r2) return 0;
  const t = 1 - d2 / r2;
  return t * t;
}

const room: LitRoom = { id: 7, floor: 0, x0: 0, z0: 0, x1: 12, z1: 12, y0: 0, y1: 5 };

describe('player near light: its numbers', () => {
  it('reaches about one block and no farther: strong at one block, nearly gone at two, zero at the radius', () => {
    expect(PLAYER_LIGHT_RADIUS).toBeGreaterThan(1);
    expect(PLAYER_LIGHT_RADIUS).toBeLessThan(3); // under a practice's 3 blocks
    expect(falloff(1)).toBeGreaterThanOrEqual(0.5);
    expect(falloff(2)).toBeLessThan(0.2);
    expect(falloff(PLAYER_LIGHT_RADIUS)).toBe(0);
    expect(falloff(PLAYER_LIGHT_RADIUS + 1)).toBe(0);
  });

  it('is slight: energy at most a friend\'s (0.3), under a practice\'s (0.55)', () => {
    expect(PLAYER_LIGHT_ENERGY).toBeGreaterThan(0);
    expect(PLAYER_LIGHT_ENERGY).toBeLessThanOrEqual(0.3);
  });

  it('is the player\'s warm light (light.hot), never a cold one', () => {
    expect(PLAYER_LIGHT_TOKEN).toBe('light.hot');
    expect(PLAYER_LIGHT_HEX).toBe(pal('light.hot'));
  });
});

describe('player near light: in the dark', () => {
  it('adds one candidate at the chest, with the constants\' radius, energy and colour', () => {
    const cand = new LightCandidates();
    expect(addPlayerLight(cand, 3, 10, 4, 0)).toBe(true);
    expect(cand.count).toBe(1);
    expect(cand.x[0]).toBe(3);
    expect(cand.y[0]).toBeCloseTo(10 + PLAYER_LIGHT_HEIGHT, 6);
    expect(cand.z[0]).toBe(4);
    expect(cand.radius[0]).toBe(PLAYER_LIGHT_RADIUS);
    expect(cand.energy[0]).toBeCloseTo(PLAYER_LIGHT_ENERGY, 6); // stored as Float32
    const c = new THREE.Color().setHex(pal('light.hot'));
    expect(cand.r[0]).toBeCloseTo(c.r, 6);
    expect(cand.g[0]).toBeCloseTo(c.g, 6);
    expect(cand.b[0]).toBeCloseTo(c.b, 6);
  });

  it('its energy is full where no fire reaches, and falls smoothly to nothing at FIRE_SHADE', () => {
    expect(playerLightEnergy(0)).toBeCloseTo(PLAYER_LIGHT_ENERGY, 9);
    expect(playerLightEnergy(FIRE_SHADE)).toBe(0);
    expect(playerLightEnergy(FIRE_SHADE * 3)).toBe(0);
    let last = Infinity;
    for (let i = 0; i <= 100; i++) {
      const e = playerLightEnergy((FIRE_SHADE * i) / 100);
      expect(e).toBeLessThanOrEqual(last + 1e-12);
      last = e;
    }
  });
});

describe('player near light: in a lit room', () => {
  it('a fire one block away lights the spot, so the near light adds no candidate', () => {
    const lights = new RoomLight(-1);
    lights.setFloor(0, [room]);
    const lamp = lights.addSource(room.id, 6.5, 2.5, 6.5);
    lamp.energy = 1;
    lights.update(6.5, 2.5, 7.5);
    const fire = lights.firelight(6.5, 2.5, 7.5);
    expect(fire).toBeGreaterThanOrEqual(FIRE_SHADE);
    const cand = new LightCandidates();
    expect(addPlayerLight(cand, 6.5, 1.5, 7.5, fire)).toBe(false);
    expect(cand.count).toBe(0);
  });

  it('a fire far off in the same room leaves the spot dark enough for the near light', () => {
    const lights = new RoomLight(-1);
    lights.setFloor(0, [room]);
    const lamp = lights.addSource(room.id, 0.5, 2.5, 0.5);
    lamp.energy = 1;
    lights.update(10, 2, 10);
    const fire = lights.firelight(10, 2, 10);
    expect(fire).toBeLessThan(FIRE_SHADE / 4);
    const cand = new LightCandidates();
    expect(addPlayerLight(cand, 10, 1, 10, fire)).toBe(true);
    expect(cand.energy[0]).toBeGreaterThan(PLAYER_LIGHT_ENERGY * 0.9);
  });

  it('a room with no fire held gives no fire light at all (the dark is the room\'s own)', () => {
    const lights = new RoomLight(-1);
    lights.setFloor(0, [room]);
    lights.update(6, 2, 6);
    expect(lights.firelight(6, 2, 6)).toBe(0);
  });
});
