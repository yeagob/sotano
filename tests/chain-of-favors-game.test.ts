import { beforeAll, describe, it, expect, vi } from 'vitest';
let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try { ({ Game } = await import('../src/game/game')); } finally { vi.unstubAllGlobals(); }
}, 60_000);
import { AIR, MAT, mat } from '../src/content/materials';
import { ITEM_BY_ID } from '../src/content/items';
import { StatSheet } from '../src/core/stats';
import { createBus } from '../src/game/events';
import { Inventory } from '../src/items/inventory';
import type { HostApi } from '../src/items/types';

describe('Chain of Favors through the real damage pipeline', () => {
  it('uses the original hardness for mixed armored targets, without double applying copies', () => {
    const bus = createBus(), stats = new StatSheet();
    const cells = new Map<string, number>([['1,0,0', MAT.obsidian], ['2,0,0', MAT.obsidian], ['3,0,0', MAT.obsidian], ['0,0,1', MAT.obsidian]]);
    const damaged = new Map<any, number>();
    const key = (x:number,y:number,z:number) => [x,y,z].join(',');
    const world = {
      damaged, inside: () => true,
      get: (x:number,y:number,z:number) => cells.get(key(x,y,z)) ?? AIR,
      damageKey: key,
      hp: (x:number,y:number,z:number) => damaged.get(key(x,y,z)) ?? mat(cells.get(key(x,y,z)) ?? AIR).hp,
    };
    const game = Object.assign(Object.create(Game.prototype), { world, bus });
    const api = {
      bus, stats: () => stats.all, message: () => {},
      materialAt: world.get,
      damageBlock: (x:number,y:number,z:number,amount:number,kind:'crush',source:string) =>
        game.damageBlock(x,y,z,amount,kind,source),
    } as unknown as HostApi;
    const inv = new Inventory(ITEM_BY_ID, [], stats, () => bus, () => api);
    inv.gain('habitstack'); inv.gain('habitstack');
    bus.emit('blockBreak',{x:0,y:0,z:0,material:MAT.stone,kind:'intent',source:'intent',spawnDebris:false, face:{x:0,y:0,z:1}});
    bus.flush();
    expect(damaged.get('1,0,0')).toBeCloseTo(mat(MAT.obsidian).hp - 9);
    expect(damaged.get('2,0,0')).toBeCloseTo(mat(MAT.obsidian).hp - 6);
    expect(damaged.has('3,0,0')).toBe(false);
    expect(damaged.has('0,0,1')).toBe(false);
  });
  it('passes the struck face through the actual damage and break events without spreading depth', () => {
    const bus = createBus(), stats = new StatSheet();
    const cells = new Map<string, number>();
    const damaged = new Map<any, number>();
    const key = (x:number,y:number,z:number) => [x,y,z].join(',');
    for(let x=-2;x<=2;x++) for(let y=-2;y<=2;y++) for(let z=-2;z<=2;z++) cells.set(key(x,y,z),MAT.dirt);
    const world = {
      damaged, inside: () => true,
      get: (x:number,y:number,z:number) => cells.get(key(x,y,z)) ?? AIR,
      set: (x:number,y:number,z:number,id:number) => {if(id===AIR) cells.delete(key(x,y,z));else cells.set(key(x,y,z),id);},
      damageKey: key,
      hp: (x:number,y:number,z:number) => damaged.get(key(x,y,z)) ?? mat(cells.get(key(x,y,z)) ?? AIR).hp,
    };
    cells.set('0,0,0', MAT.stone);
    const game = Object.assign(Object.create(Game.prototype), {world,bus,breakFx:Infinity,breakSfx:Infinity,
      chunks:{remeshNow:()=>{}},debris:{wake:()=>{},spawn:()=>0}});
    const api = {bus,stats:()=>stats.all,message:()=>{},materialAt:world.get,
      damageBlock:(x:number,y:number,z:number,amount:number,kind:'crush',source:string)=>game.damageBlock(x,y,z,amount,kind,source,false)} as unknown as HostApi;
    const inv = new Inventory(ITEM_BY_ID,[],stats,()=>bus,()=>api);
    inv.gain('habitstack');
    expect(game.damageBlock(0,0,0,1e6,'intent','intent',false,{x:0,y:1,z:0})).toBe(true);
    bus.flush();
    const broken=[...Array.from({length:5},(_,i)=>i-2).flatMap(x=>Array.from({length:5},(_,i)=>i-2).flatMap(y=>Array.from({length:5},(_,i)=>i-2).map(z=>[x,y,z] as const)))].filter(p=>!cells.has(key(...p)));
    expect(broken).toHaveLength(9);
    expect(broken.every(([x,y,z])=>y===0 && Math.abs(x)<=1 && Math.abs(z)<=1)).toBe(true);
  });

});
