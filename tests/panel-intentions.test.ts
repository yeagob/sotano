import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { panelMount, panelSurfaceContains } from '../src/render/panel-layout';
import { Intents, intentFromStats, type IntentHooks } from '../src/combat/intents';
import { BASE_STATS } from '../src/core/stats';

describe('projected panel hit', () => {
  it.each(['north', 'south'] as const)('recognises the face of the %s panel and not nearby stone or its reverse', side => {
    const m = panelMount('roots-hall', side, 0, 0, 0);
    const n = side === 'north' ? 1 : -1;
    expect(panelSurfaceContains(m, side, m.x, m.y, m.z - n * 0.02, n)).toBe(true);
    expect(panelSurfaceContains(m, side, m.x + m.w, m.y, m.z, n)).toBe(false);
    expect(panelSurfaceContains(m, side, m.x, m.y + m.h, m.z, n)).toBe(false);
    expect(panelSurfaceContains(m, side, m.x, m.y, m.z, -n)).toBe(false);
    expect(panelSurfaceContains(m, side, m.x, m.y, m.z + 1, n)).toBe(false);
  });
  it.each(['positive', 'negative'] as const)('intercepts a %s projectile before it damages the wall', polarity => {
    const hits: string[] = [];
    const hooks: IntentHooks = {
      solid: (x, y, z) => x === 3 && y === 0 && z === 0,
      hitBlock: () => { hits.push('wall'); return false; },
      hitPanel: (point, normal, spec) => { expect(point.x).toBe(3); expect(normal.x).toBe(-1); hits.push(spec.polarity); return true; },
      tier: () => 0, debrisAt: () => -1, hitDebris: () => {}, enemyAt: () => -1, hitEnemy: () => {},
      splash: () => {}, hit: () => {}, nearestBlock: () => null, nearestEnemy: () => null,
    };
    const intents = new Intents(new THREE.Scene(), hooks);
    intents.fire(intentFromStats(BASE_STATS, polarity), new THREE.Vector3(.5,.5,.5), new THREE.Vector3(1,0,0), new THREE.Vector3());
    for (let i = 0; i < 80; i++) intents.update(1 / 60);
    expect(hits).toEqual([polarity]);
    expect(intents.count).toBe(0);
  });
});
