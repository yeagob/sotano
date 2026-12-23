import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Player } from '../src/entities/player';
import { MAT } from '../src/content/materials';
import { Rng } from '../src/core/rng';
import { StatSheet } from '../src/core/stats';
import { createBus } from '../src/game/events';
import catharsis, { VOLATILE } from '../src/content/items/catharsis';
import grounding from '../src/content/items/grounding';
import { SYNERGIES } from '../src/content/synergies';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';

vi.mock('../src/audio/sfx', () => { const silent = new Proxy({}, { get: () => () => {} }); return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: silent, unlockAudio: () => {} }; });
let Game: typeof import('../src/game/game').Game;
beforeAll(async () => { vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); ({ Game } = await import('../src/game/game')); vi.unstubAllGlobals(); }, 60000);
function rig(polarity: 'positive'|'negative') {
  const player = new Player(); player.hand = [MAT.dirt]; player.body = { x: 5.5, y: 1, z: 5.5, vx: 0, vy: 0, vz: 0, hw: .3, h: 1.8, onGround: false };
  const bus = createBus(); const stats = new StatSheet(); const symbolicBomb = vi.fn();
  const api = { bus, stats: () => stats.all, defer: (fn: () => void) => bus.defer(fn), heal: () => {}, collect: () => true, damagePlayer: () => {}, rng: () => new Rng(1), message: () => {}, toast: () => {}, explode: vi.fn(), symbolicBomb } as unknown as HostApi;
  const inv = new Inventory(new Map([[catharsis.id,catharsis],[grounding.id,grounding]]), SYNERGIES, stats, () => bus, () => api); inv.gain('catharsis'); inv.gain('grounding');
  const g: any = Object.assign(Object.create(Game.prototype), {player, bus, stats, polarity, solid: () => false, hud: {toast() {}}, hands: {placed() {}} });
  g.debris = g.newDebris();
  return {g,player,symbolicBomb};
}
function impact(g:any, i:number) { g.onDebrisImpact(i, 1, 1, 1, 8); }

describe('Symbolic Act: provenance through real Game paths', () => {
  it.each(['positive','negative'] as const)('only a real hand throw arms a %s explosion', polarity => {
    const {g,symbolicBomb} = rig(polarity); g.throwTop(); const i=0;
    expect(g.debris.handThrown[i]).toBe(1); expect(g.debris.tags[i]?.has(VOLATILE)).toBe(true);
    impact(g,i); expect(symbolicBomb).toHaveBeenCalledTimes(1); expect(symbolicBomb.mock.calls[0][6]).toBe(polarity); expect(g.debris.isAlive(i)).toBe(false);
  });
  it.each(['positive','negative'] as const)('a kicked stale-tagged cube cannot explode (%s)', polarity => {
    const {g,player,symbolicBomb} = rig(polarity); const i=g.debris.spawn(MAT.dirt,5.6,1.3,5.5);
    g.debris.cooldown[i]=0; g.debris.tags[i]=new Set([VOLATILE]); g.debris.handThrown[i]=1; player.hand=Array.from({ length: Math.floor(g.stats.get('carry')) }, () => MAT.dirt);
    g.touchDebris(); expect(g.debris.kicked[i]).toBe(1); expect(g.debris.handThrown[i]).toBe(0); impact(g,i); expect(symbolicBomb).not.toHaveBeenCalled();
  });
  it('a real thrown cube explodes after the debris physics hits the ground', () => {
    const {g,symbolicBomb}=rig('negative'); g.solid = (_x:number,y:number,_z:number) => y < 0; g.debris = g.newDebris(); g.throwTop();
    for (let frame=0; frame<300 && symbolicBomb.mock.calls.length===0; frame++) g.debris.update(1/60);
    expect(symbolicBomb).toHaveBeenCalledTimes(1);
  });
  it('external push invalidates old hand provenance and prevents blast propagation', () => {
    const {g,symbolicBomb}=rig('negative'); g.throwTop(); const i=0;
    g.debris.push(i,2,2,0); expect(g.debris.handThrown[i]).toBe(0); impact(g,i); expect(symbolicBomb).not.toHaveBeenCalled();
  });
  it('a stale tagged loose cube and a reused slot cannot detonate', () => {
    const {g,symbolicBomb}=rig('negative'); const i=g.debris.spawn(MAT.dirt,5,1,5); g.debris.tags[i]=new Set([VOLATILE]); impact(g,i); expect(symbolicBomb).not.toHaveBeenCalled();
    g.debris.handThrown[i]=1; g.debris.remove(i); const j=g.debris.spawn(MAT.dirt,5,1,5); expect(g.debris.handThrown[j]).toBe(0);
  });
});
