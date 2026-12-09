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
    expect(r.damageBlock).toHaveBeenCalledWith(1,1,0,1e6,'crush','contact');
    expect(r.damageBlock.mock.calls.some(c => (c[1] as number) < 1)).toBe(false);
  });
  it('an expired star does not break it, while normal contact practice still wears blocks', () => {
    const no = rig(0, 2); no.touch(); expect(no.damageBlock).not.toHaveBeenCalled();
    const practice = rig(0, 3, 8); practice.touch();
    expect(practice.damageBlock).toHaveBeenCalledWith(1,1,0,2,'crush','contact');
  });
  it('berserker breaks a two-face block', () => {
    const r = rig(0, 2); r.tread();
    expect(r.damageBlock).toHaveBeenCalledWith(1,1,0,999,'crush','berserker');
  });
});



