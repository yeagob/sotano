import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AIR, MAT } from '../src/content/materials';
import { createBus } from '../src/game/events';
let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  ({ Game } = await import('../src/game/game'));
  vi.unstubAllGlobals();
}, 120000);

function rig(starT: number, neighbors: number, crush = 0) {
  const blocks = new Map<string, number>();
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  blocks.set(key(1, 1, 0), MAT.dirt);
  const adjacent = [[2,1,0],[1,2,0],[1,0,0],[1,1,1],[1,1,-1]];
  for (const [x,y,z] of adjacent.slice(0, neighbors)) blocks.set(key(x,y,z), MAT.dirt);
  const player = { starT, wishX: 1, wishZ: 0, body: { x: 0.7, y: 1, z: 0.5, hw: 0.3, h: 1.8, onGround: true } };
  const damageBlock = vi.fn((..._args: unknown[]) => true);
  const g = Object.assign(Object.create(Game.prototype), {
    player, world: { get: (x: number, y: number, z: number) => blocks.get(key(x,y,z)) ?? AIR, idx: (x:number,y:number,z:number) => x*10000+y*100+z },
    stats: { get: (s: string) => s === 'crush' ? crush : 0 }, bus: createBus(), damageBlock,
    particles: { burst: vi.fn() }, contactT: 0, breakFx: 0, breakSfx: 0, statuses: new Map(),
  }) as InstanceType<typeof Game>;
  const touch = () => (Game.prototype as unknown as { touchBlocks(dt: number): void }).touchBlocks.call(g, .25);
  const tread = () => (Game.prototype as unknown as { berserkTread(): void }).berserkTread.call(g);
  return { g, player, blocks, damageBlock, touch, tread };
}

describe('star and berserker loose blocks', () => {
  it.each([1, 2])('recognises a block with %i joined faces and rejects more', n => {
    expect(rig(30, n).g.looseBlock(1,1,0)).toBe(true);
    expect(rig(30, 3).g.looseBlock(1,1,0)).toBe(false);
  });
  it('star breaks a loose block ahead without touching the supporting floor', () => {
    const r = rig(30, 2); r.touch();
    expect(r.damageBlock).toHaveBeenCalledWith(1,1,0,1e6,'crush','contact',true,{x:-1,y:0,z:0});
    expect(r.damageBlock.mock.calls.some(c => (c[1] as number) < 1)).toBe(false);
  });
  it('an expired star does not break it, while normal contact practice still wears blocks', () => {
    const no = rig(0, 2); no.touch(); expect(no.damageBlock).not.toHaveBeenCalled();
    const practice = rig(0, 3, 8); practice.touch();
    expect(practice.damageBlock).toHaveBeenCalledWith(1,1,0,2,'crush','contact',true,{x:-1,y:0,z:0});
  });
  it('berserker breaks a two-face block', () => {
    const r = rig(0, 2); r.tread();
    expect(r.damageBlock).toHaveBeenCalledWith(1,1,0,999,'crush','berserker');
  });
});

describe('star: the block under the feet, the touch practice and jumps (#183)', () => {
  it('never touches the block the player stands on, even when one is there', () => {
    const r = rig(30, 2);
    r.blocks.set('0,0,0', MAT.dirt);
    r.touch();
    expect(r.damageBlock).toHaveBeenCalledWith(1,1,0,1e6,'crush','contact',true,{x:-1,y:0,z:0});
    expect(r.damageBlock.mock.calls.some(c => (c[1] as number) < 1)).toBe(false);
  });

  it('with the touch practice held, the practice alone decides: no instant break, the practice rate', () => {
    const r = rig(30, 2, 8); r.touch();
    expect(r.damageBlock.mock.calls.some(c => c[3] === 1e6)).toBe(false);
    expect(callsAt(r, 1, 1, 0)).toEqual([[1,1,0,2,'crush','contact',true,{x:-1,y:0,z:0}]]);
  });

  it('with the touch practice held, a firm block wears at the practice rate, once', () => {
    const r = rig(30, 3, 8); r.touch();
    expect(callsAt(r, 1, 1, 0)).toEqual([[1,1,0,2,'crush','contact',true,{x:-1,y:0,z:0}]]);
  });

  it('a jump into a loose block above breaks it while the star lasts', () => {
    const r = headRig(30); const lift = r.bump(5);
    expect(r.damageBlock).toHaveBeenCalledWith(0,2,0,1e6,'crush','head',true,{x:0,y:-1,z:0});
    expect(lift).toBeCloseTo(5 * 0.45);
  });

  it('a jump into the same block does nothing once the star has ended', () => {
    const r = headRig(0); const lift = r.bump(5);
    expect(r.damageBlock).not.toHaveBeenCalled();
    expect(lift).toBe(0);
  });
});

/** The damage calls aimed at one block: one entry per call, so a double effect shows as two. */
function callsAt(r: { damageBlock: { mock: { calls: unknown[][] } } }, x: number, y: number, z: number) {
  return r.damageBlock.mock.calls.filter(c => c[0] === x && c[1] === y && c[2] === z);
}

function headRig(starT: number) {
  const blocks = new Map<string, number>();
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  blocks.set(key(0,2,0), MAT.dirt);
  blocks.set(key(1,2,0), MAT.dirt);
  const player = { starT, body: { x: 0.7, y: 1, z: 0.5, hw: 0.3, h: 1.8, onGround: true } };
  const damageBlock = vi.fn((..._args: unknown[]) => true);
  const g = Object.assign(Object.create(Game.prototype), {
    player, world: { get: (x: number, y: number, z: number) => blocks.get(key(x,y,z)) ?? AIR, idx: (x:number,y:number,z:number) => x*10000+y*100+z },
    stats: { get: (s: string) => s === 'headbutt' ? -1 : 0 }, bus: createBus(), damageBlock, hud: { shake: vi.fn() },
  }) as InstanceType<typeof Game>;
  const bump = (speed: number) => (Game.prototype as unknown as { headBump(s: number): number }).headBump.call(g, speed);
  return { damageBlock, bump };
}



