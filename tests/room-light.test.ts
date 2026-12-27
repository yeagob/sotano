// The room light (owner, 2026-12-06): its corners, its moods by floor, the rooms it holds, and the tutorial hologram's light: two faces that meet at a seam take the
// same light on both sides of it, a cube in the open keeps the mesher's face shade, and the hologram's rim is brightest
// and falls off inward.

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { FACES } from '../src/world/mesher';
import {
  bentNormal, FLOOR_MOODS, MAX_ROOMS, moodOf, nearestRooms, RoomLight, roomDistance, roomWeight, ROOM_FADE, softShade, ROOM_BEND, type LitRoom,
} from '../src/render/room-light';
import { brightnessMultiplier, EVEN_AMBIENT, lightSourceScale } from '../src/render/brightness';
import { FLICKER_DEPTH, FLICKER_LENGTH, FLICKER_PERIOD, GRAIN_DEPTH, GRAIN_RATE, HOLO_FACE, HOLO_RIM, holoFlicker, holoLight, SCAN_DEPTH, SWEEP_PERIOD } from '../src/render/panel-holo';

type V = [number, number, number];
const bounds: [number, number, number, number] = [10, 20, 18, 30]; // x0, z0, x1, z1
const Y0 = 5, Y1 = 10;
const close = (a: V, b: V) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, 6));

describe('room light corners', () => {
  it('softShade is the mesher’s baked shade on every cardinal face', () => {
    for (const f of FACES) expect(softShade(f.n as V)).toBeCloseTo(f.shade, 6);
  });

  it('two walls meeting at a corner bend to the same normal and shade on the seam', () => {
    const seam: V = [10, 7, 20]; // the x0 wall meets the z0 wall
    const west = bentNormal([1, 0, 0], seam, bounds, Y0, Y1);
    const north = bentNormal([0, 0, 1], seam, bounds, Y0, Y1);
    close(west, north);
    expect(softShade(west)).toBeCloseTo(softShade(north), 6);
  });

  it('a wall meeting the floor and the ceiling is continuous on both seams', () => {
    for (const y of [Y0, Y1]) {
      const p: V = [10, y, 25];
      const wall = bentNormal([1, 0, 0], p, bounds, Y0, Y1);
      const flat = bentNormal(y === Y0 ? [0, 1, 0] : [0, -1, 0], p, bounds, Y0, Y1);
      close(wall, flat);
    }
  });

  it('a face far from every room surface keeps its own normal (a cube in the open keeps its form)', () => {
    const middle: V = [14, Y0 + ROOM_BEND + 0.5, 25];
    for (const f of FACES) close(bentNormal(f.n as V, middle, bounds, Y0, Y1), f.n as V);
  });

  it('every zone has its own mood, darker than the first study (0.18) but never black', () => {
    const seen = new Set<string>();
    for (const m of FLOOR_MOODS) {
      expect(m.ambient).toBeLessThan(0.18);
      expect(m.ambient).toBeGreaterThanOrEqual(0.05);
      expect(m.reach).toBeGreaterThan(0.5);
      seen.add(`${m.ambient}/${m.fire}/${m.reach}`);
    }
    expect(seen.size).toBe(FLOOR_MOODS.length);
    expect(moodOf(0).ambient).toBe(0.098); // the Roots: the owner's level of 2026-12-06 (0.18, 0.15, 0.13, then a quarter less)
    expect(moodOf(9)).toBe(FLOOR_MOODS[5]);
  });
});

describe('room light selection', () => {
  const room = (id: number, x0: number, floor = 1): LitRoom => ({ id, floor, x0, z0: 0, x1: x0 + 10, z1: 6, y0: 0, y1: 5 });

  it('holds the rooms nearest the eye, nearest first, never more than the shader can', () => {
    const rooms = Array.from({ length: 20 }, (_, i) => room(i, i * 12));
    const out: LitRoom[] = [];
    nearestRooms(rooms, 40, 2, 3, out);
    expect(out.length).toBe(MAX_ROOMS);
    expect(out[0]!.id).toBe(3); // the eye stands inside room 3 (x 36 to 46)
    for (let i = 1; i < out.length; i++) {
      expect(roomDistance(out[i]!, 40, 2, 3)).toBeGreaterThanOrEqual(roomDistance(out[i - 1]!, 40, 2, 3));
    }
  });

  it('is the same every frame for the same eye, and reuses its output array', () => {
    const rooms = Array.from({ length: 12 }, (_, i) => room(i, (i % 4) * 12, i));
    const out: LitRoom[] = [];
    const first = nearestRooms(rooms, 5, 2, 3, out).map(r => r.id);
    expect(nearestRooms(rooms, 5, 2, 3, out)).toBe(out);
    expect(out.map(r => r.id)).toEqual(first);
  });

});

describe('room light continuity', () => {
  it('never jumps when a room enters or leaves the held set: the eye walks a row of rooms (owner, 2026-12-06)', () => {
    // twenty rooms in a row, 10 blocks apart, the eye walking past all of them in small steps
    const rooms: LitRoom[] = Array.from({ length: 20 }, (_, i) => ({ id: i, floor: 1, x0: i * 10, z0: 0, x1: i * 10 + 7, z1: 7, y0: 0, y1: 5 }));
    const weights = (x: number) => {
      const near = nearestRooms(rooms, x, 1.6, 3.5, [], MAX_ROOMS + 1);
      const out = near.length > MAX_ROOMS ? roomDistance(near.pop()!, x, 1.6, 3.5) : Infinity;
      const w = new Map<number, number>();
      for (const r of near) w.set(r.id, roomWeight(roomDistance(r, x, 1.6, 3.5), out));
      return w;
    };
    const step = 0.05;
    let last = weights(-20);
    let biggest = 0;
    for (let x = -20 + step; x < 220; x += step) {
      const now = weights(x);
      for (const r of rooms) biggest = Math.max(biggest, Math.abs((now.get(r.id) ?? 0) - (last.get(r.id) ?? 0)));
      last = now;
    }
    // a room's weight moves at most twice a step's share of the fade per step (its distance and the first left out's
    // both move): continuous, no switch on or off
    expect(biggest).toBeLessThanOrEqual(2 * step / ROOM_FADE + 1e-9);
    // and the room the eye stands in is held in full
    expect(weights(53.5).get(5)).toBe(1);
  });
});

describe('room light brightness (issue #906)', () => {
  // one room of the Roots (floor 0), the eye inside it, one torch in its middle
  const room: LitRoom = { id: 900, floor: 0, x0: 0, z0: 0, x1: 10, z1: 10, y0: 0, y1: 6 };
  const TORCH = { x: 5, y: 2, z: 5 };
  /** A room light at the brightness, updated once with the eye inside the room. */
  function litAt(brightness: number): RoomLight {
    const rl = new RoomLight(-1);
    rl.setFloor(0, [room]);
    rl.brightness = brightness;
    const torch = rl.addSource(room.id, TORCH.x, TORCH.y, TORCH.z);
    torch.energy = 1;
    rl.update(5, 3, 5);
    return rl;
  }
  /** The uniforms the blocks' patch hands to the shader, read back from a stub shader. */
  function uniformsOf(rl: RoomLight) {
    const material = new THREE.MeshBasicMaterial();
    rl.attach(material, true);
    const shader = {
      uniforms: {},
      vertexShader: '#include <begin_vertex>',
      fragmentShader: '#include <color_fragment>\n#include <opaque_fragment>',
    } as unknown as THREE.WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
    return shader.uniforms as unknown as { rlMood: { value: THREE.Vector4 }; rlSources: { value: THREE.Vector4[] } };
  }

  it('is the floor’s own ambient at the default, and times 1 + value / 100 otherwise', () => {
    expect(uniformsOf(litAt(0)).rlMood.value.x).toBeCloseTo(FLOOR_MOODS[0]!.ambient, 12);
    expect(uniformsOf(litAt(15)).rlMood.value.x).toBeCloseTo(FLOOR_MOODS[0]!.ambient * 1.15, 12);
    expect(uniformsOf(litAt(-50)).rlMood.value.x).toBeCloseTo(FLOOR_MOODS[0]!.ambient * 0.5, 12);
  });

  it('gives every floor the same even ambient on mobile and its own mood again on PC', () => {
    const rl = new RoomLight(-1);
    rl.even = true;
    for (const floor of [0, 5, 9]) {
      const even = new RoomLight(-1);
      even.setFloor(floor, [{ ...room, floor }]);
      even.update(5, 3, 5);
      expect(uniformsOf(even).rlMood.value.x).toBeCloseTo(EVEN_AMBIENT, 12);
    }
    rl.even = false;
    expect(uniformsOf(litAt(0)).rlMood.value.x).toBeCloseTo(FLOOR_MOODS[0]!.ambient, 12);
  });

  it('dims the torch as the room gets brighter, and switches it off at the threshold', () => {
    expect(uniformsOf(litAt(0)).rlSources.value[0]!.w).toBeCloseTo(1, 12);
    const dim = uniformsOf(litAt(15)).rlSources.value[0]!.w;
    expect(dim).toBeGreaterThan(0);
    expect(dim).toBeCloseTo(lightSourceScale(brightnessMultiplier(15)), 12);
    expect(uniformsOf(litAt(40)).rlSources.value[0]!.w).toBe(0);
  });

  it('gives the same falling emission to the firelight the player’s near light reads, and none past the threshold', () => {
    const lit = litAt(0), dim = litAt(15), off = litAt(40);
    const at = { x: 5, y: 2.5, z: 6 };
    const full = lit.firelight(at.x, at.y, at.z);
    expect(full).toBeGreaterThan(0);
    expect(dim.firelight(at.x, at.y, at.z) / full).toBeCloseTo(lightSourceScale(brightnessMultiplier(15)), 12);
    expect(off.firelight(at.x, at.y, at.z)).toBe(0);
  });

  it('keeps the rooms and torches it holds whatever the brightness: it changes light, not the world', () => {
    expect(litAt(50).sourceCount).toBe(1);
    expect(litAt(-50).sourceCount).toBe(1);
  });
});

describe('tutorial hologram light', () => {
  it('is brightest at the rim and falls off smoothly to the centre', () => {
    expect(holoLight(0)).toBeCloseTo(HOLO_FACE + HOLO_RIM, 6);
    let last = holoLight(0);
    for (let d = 10; d <= 240; d += 10) {
      const l = holoLight(d);
      expect(l).toBeLessThan(last);
      last = l;
    }
    expect(holoLight(240)).toBeGreaterThan(HOLO_FACE);
  });

  it('never washes the page out, and its motion is slow and shallow (no flash, art ledger: under 3 Hz)', () => {
    expect(HOLO_FACE + HOLO_RIM).toBeLessThanOrEqual(1);
    expect(SCAN_DEPTH).toBeLessThanOrEqual(0.08);
    expect(1 / SWEEP_PERIOD).toBeLessThan(3);
  });
  it('flickers once per cycle, softly, under 3 Hz, never a flash', () => {
    expect(FLICKER_DEPTH).toBeLessThanOrEqual(0.15);
    expect(GRAIN_DEPTH).toBeLessThanOrEqual(0.05);
    expect(GRAIN_RATE).toBeLessThan(3);
    // one hump of FLICKER_LENGTH is half a sine period: its frequency stays under 3 Hz
    expect(1 / (2 * FLICKER_LENGTH)).toBeLessThan(3);
    for (const phase of [0, 0.37, 0.81]) {
      for (let cycle = 0; cycle < 20; cycle++) {
        let humps = 0, on = false, peak = 0;
        for (let t = cycle * FLICKER_PERIOD; t < (cycle + 1) * FLICKER_PERIOD; t += 0.01) {
          const e = holoFlicker(t - phase * FLICKER_PERIOD, phase);
          peak = Math.max(peak, e);
          if (e > 0 && !on) humps++;
          on = e > 0;
        }
        expect(humps).toBe(1);
        expect(peak).toBeLessThanOrEqual(1);
        expect(peak).toBeGreaterThan(0.95);
      }
    }
  });
});
