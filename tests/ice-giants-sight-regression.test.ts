import { describe, it, expect, vi } from 'vitest';
import { IceGiants } from '../src/entities/ice-giants';

describe('giant pursuit over small terrain', () => {
  it('can see past a low ledge from its tall head and keep following', () => {
    const world = { ground: () => 30, solid: (x:number,y:number,z:number) => y < 30 || (z === -1597 && x >= -44 && x <= -40 && y < 33), step:vi.fn(),strike:vi.fn(),shatter:vi.fn() };
    const squad = new IceGiants(0,0,world,17,5);
    for (const other of squad.guards.slice(1)) other.state='shattered';
    const guard=squad.guards[0], player={x:-42,y:30,z:-1580};
    for (let i=0;i<60;i++) squad.tick(.05,player);
    expect(guard.engagedFor).toBeGreaterThan(1.7);
    expect(guard.z).toBeGreaterThan(guard.homeZ+0.5);
  });
});

describe('cohort sight respects real cover', () => {
  it('lets several wardens stay engaged past low obstructions, and makes them disengage behind a tall wall', () => {
    let wall=false;
    const world={ground:()=>30, solid:(_x:number,y:number,z:number)=>y<30 || (z===-1597 && y<33) || (wall && z===-1590 && y<70),step:vi.fn(),strike:vi.fn(),shatter:vi.fn()};
    const squad=new IceGiants(0,0,world,19,10), player={x:0,y:30,z:-1580};
    for(let i=0;i<80;i++) squad.tick(.05,player);
    // These guards are in range and have direct sight from above the low ridge.
    const group=squad.guards.filter(g=>g.id===0 || g.id===1 || g.id===2 || g.id===3);
    expect(group.filter(g=>g.engagedFor>0).length).toBeGreaterThanOrEqual(3);
    const behind=group.filter(g=>g.z < -1590);
    expect(behind.length).toBeGreaterThan(0);
    wall=true;
    for(let i=0;i<60;i++) squad.tick(.05,player);
    expect(behind.filter(g=>g.engagedFor>0)).toHaveLength(0);
  });
});
