import { describe, it, expect, vi } from 'vitest';
import { WARDEN_PACE, wardenFootstepShake, IceGiant, IceGiants, WARDEN_CELLS, WARDEN_CORE_HALF_WIDTH, WARDEN_HEIGHT, wardenBeamTiming, wardenSquadSize, wardenVoxelHardness, wardenLegSnapshotCap, WARDEN_TERRITORY, WARDEN_STANCE_LIMIT, isWardenSquadSize, WARDEN_MAX_SQUAD, type Point3 } from '../src/entities/ice-giants';
import { IceGiantsView } from '../src/render/ice-giants-view';
import { Group, InstancedMesh, Scene, Vector3 } from 'three';
import { BASE_STATS } from '../src/core/stats';
import { Intents, intentFromStats } from '../src/combat/intents';
import { dashDisplacement, DASH_TIME } from '../src/entities/dash';
import { boxHits, moveBody } from '../src/physics/voxel-collide';
function setup(seed?: number) {
  const world = { ground: () => 30, solid: (_x: number, y: number, _z: number) => y < 30, step: vi.fn(), strike: vi.fn(), shatter: vi.fn(), cue: vi.fn() };
  const squad = new IceGiants(0, 0, world, seed, 3), guard = squad.guards[0];
  const player = { x: guard.x, y: 30, z: guard.z + 1 };
  squad.tick(.016, player);
  return { world, squad, guard, player };
}
function at(p: Point3, s: IceGiants, mine: boolean) { return s.touch(p.x, p.y, p.z, mine ? 1000 : 0); }
describe('ice castle wardens', () => {
  it('clears audible aggro on retreat within the loaded ice rectangle despite culled cached timers', () => {
    const { squad, guard, player } = setup();
    for (const other of squad.guards.slice(1)) other.state = 'shattered';
    expect(squad.active).toBe(true);
    expect(squad.engagedAt(player)).toBe(true);
    const retreat = { x: guard.x < 0 ? 170 : -170, y: player.y, z: player.z };
    squad.tick(.016, retreat);
    expect(squad.active).toBe(true);
    expect(squad.engagedAt(retreat)).toBe(false);
  });

  it('rolls every fresh squad size from five to ten and leaves the original gate and flank IDs in place', () => {
    const { world } = setup();
    expect([...new Set(Array.from({ length: 200 }, (_, seed) => wardenSquadSize(seed)))].sort((a, b) => a - b))
      .toEqual([5, 6, 7, 8, 9, 10]);
    const anchorList = (s: IceGiants) => s.guards.map(g => [g.id, g.homeX, g.homeZ, g.desired]);
    for (const [seed, count] of [[1, 5], [19, 10]] as const) {
      const fresh = new IceGiants(0, 0, world, seed), twin = new IceGiants(0, 0, world, seed);
      expect(fresh.guards).toHaveLength(count);
      expect(anchorList(fresh)).toEqual(anchorList(twin));
      expect(new Set(anchorList(fresh).map(String)).size).toBe(count);
      expect(fresh.guards.filter(g => g.gateSentry).map(g => g.id)).toEqual([3, 4]);
      expect(fresh.guards.slice(0, 5).map(g => [g.homeX, g.homeZ]))
        .toEqual([[-42, -1604], [42, -1604], [22, -1582], [0, -1601], [0, -1681]]);
      for (let i = 0; i < 30; i++) fresh.tick(1 / 60, { x: 0, y: 55, z: -1600 });
      expect(fresh.guards.filter(g => g.positioned)).toHaveLength(count);
    }
  });
  it('retains the saved roster, positions and body states, including old three- and twenty-one-guard companies', () => {
    expect(Array.from({ length: 24 }, (_, i) => i).filter(isWardenSquadSize))
      .toEqual([3, ...Array.from({ length: WARDEN_MAX_SQUAD - 4 }, (_, i) => i + 5)]);
    const { world } = setup(), seed = 19;
    for (const count of [3, 5, 6, 7, 12, 21]) {
      const prior = new IceGiants(0, 0, world, seed, count), resumed = new IceGiants(0, 0, world, seed);
      for (let i = 0; i < 30; i++) prior.tick(1 / 60, { x: 0, y: 55, z: -1600 });
      const wound = prior.guards.at(-1)!;
      const knee = wound.cells.findIndex(c => c.part === 'left' && c.y === 4);
      wound.hit(knee, 7);
      const toppled = prior.guards[count - 2];
      for (const [i, c] of toppled.cells.entries()) if (c.part === 'left' && c.y === 4) toppled.hit(i, toppled.voxelHardness);
      const former = prior.save();
      resumed.restore(JSON.parse(JSON.stringify(former)), count);
      expect(resumed.guards).toHaveLength(count);
      expect(resumed.guards.at(-1)!.id).toBe(count - 1);
      expect(resumed.guards.at(-1)!.damageOn(knee)).toBe(7);
      expect(resumed.guards[count - 2].state).toBe('falling');
      expect(resumed.save()).toEqual(former);
    }
  });
  it.each([5, 10])('posts both gate guards in a %i-warden roster while allowing a sidestep or a crossing after collapse', (count) => {
    const { world } = setup(), squad = new IceGiants(0,0,world,17,count);
    for(let i=0;i<15;i++) squad.tick(1/60,{x:0,y:48,z:-1600});
    for(const g of squad.guards.filter(q=>q.gateSentry)) {
      expect(g.positioned).toBe(true);
      const dir = g.id === 3 ? 1 : -1;
      const from={x:g.x,y:g.y,z:g.z+dir*3}, b={x:g.x,y:g.y,z:g.z-dir*3,h:1.55,hw:.32,vx:0,vy:0,vz:-4*dir,onGround:true};
      const intended=b.z;
      expect(squad.stopPlayer(b,from)).toBe(true);
      expect(b.z).toBe(from.z);
      const side={...from,x:from.x+4};
      b.x=side.x;b.z=intended;
      expect(squad.stopPlayer(b,side)).toBe(false);
      for(const [i,c] of g.cells.entries()) if(c.part==='left'&&c.y===4)g.hit(i,g.voxelHardness);
      b.x=from.x;b.z=intended;
      expect(squad.stopPlayer(b,from)).toBe(false);
      expect(squad.legal(g.homeX,g.homeZ)).toBe(false);
    }
  });
  it('does not push an upward sidestep or dash into the previous column roof when countering a guard', () => {
    const { world }=setup(), squad=new IceGiants(0,0,world,17,7);
    for(let i=0;i<15;i++) squad.tick(1/60,{x:0,y:48,z:-1600});
    const g=squad.guards[3], previous={x:g.x+.5,y:g.y,z:g.z+3.5};
    const b={x:g.x+.5,y:g.y+.9,z:g.z+1,h:1.55,hw:.28,vx:2,vy:3,vz:-4,onGround:false};
    const roof=(_x:number,y:number,z:number)=>y<30 || (z===Math.floor(previous.z)&&y===32);
    expect(squad.stopPlayer(b,previous,roof)).toBe(true);
    expect(b.y).toBe(previous.y);
    expect(b.z).toBe(previous.z);
    expect(b.vy).toBe(0);
    expect(b.onGround).toBe(true);
    const safe={x:g.x+.5,y:g.y+.85,z:g.z+1,h:1.55,hw:.28,vx:2,vy:3,vz:-4,onGround:false};
    expect(squad.stopPlayer(safe,previous,(_x,y)=>y<30)).toBe(true);
    expect(safe.y).toBe(g.y+.85);
    expect(safe.vy).toBe(3);
    expect(safe.onGround).toBe(false);
    // Reviewer repro using the real dash vector, velocity and voxel solver.
    g.x=2.8;g.z=-1603.5;g.y=30;
    const origin={x:.30,y:30.25,z:-1603.5};
    const d=dashDisplacement('forward',-Math.PI/2,20*Math.PI/180,false);
    const dash={...origin,h:1.55,hw:.36,vx:d.x/DASH_TIME,vy:d.y/DASH_TIME,vz:d.z/DASH_TIME,onGround:false};
    const low=(x:number,y:number,z:number)=>y<30 || (x===-1&&y===32&&z===-1604);
    moveBody(low,dash,.05);
    expect(dash.x).toBeCloseTo(1.4746,4);
    expect(dash.y).toBeCloseTo(30.6775,4);
    expect(boxHits(low,dash.x,dash.y,dash.z,dash.hw,dash.h)).toBe(false);
    expect(boxHits(low,origin.x,dash.y,origin.z,dash.hw,dash.h)).toBe(true);
    expect(squad.stopPlayer(dash,origin,low)).toBe(true);
    expect(boxHits(low,dash.x,dash.y,dash.z,dash.hw,dash.h)).toBe(false);
    expect(dash.y).toBe(origin.y);
  });
  function beamRig() {
    const cells = new Set<string>(), freeze = vi.fn(() => true);
    let wall: number | undefined;
    const world = {
      ground: () => 30, solid: (x: number,y: number,z:number) => y < 30 || (wall===z && y<42) || cells.has([x,y,z].join(',')),
      step: vi.fn(), strike: vi.fn(), shatter: vi.fn(), freeze, cue: vi.fn(),
      isBeamIce:(x:number,y:number,z:number)=>cells.has([x,y,z].join(',')),
      placeBeamIce: vi.fn((x:number,y:number,z:number)=>{const key=[x,y,z].join(',');if(cells.has(key))return false;cells.add(key);return true;}),
    };
    const squad=new IceGiants(0,0,world,3,7), p={x:-42,y:30,z:-1587,h:1.55,hw:.32,vx:0,vz:0};
    for (const q of squad.guards.slice(1)) q.state='shattered';
    const guard=squad.guards[0];
    const advance=(done:()=>boolean) => {let i=0;while(!done()&&i<720){squad.tick(1/60,p);i++;}expect(done()).toBe(true);return i;};
    return {squad,world,freeze,p,guard,advance,wallAt:(z:number)=>{wall=z;}};
  }
  it('declares the floor line once and freezes only when the advancing sweep reaches the stationary player', () => {
    const { squad, world, p, advance, freeze } = beamRig();
    const timing=new Set(Array.from({length:100},(_,i)=>wardenBeamTiming(i,0).charge));
    const gap=new Set(Array.from({length:100},(_,i)=>wardenBeamTiming(i,1).recharge));
    expect([...timing].sort()).toEqual([3,4,5,6,7]);
    expect([...gap].sort((a,b)=>a-b)).toEqual([5,6,7,8,9,10]);
    advance(()=>squad.beam?.phase==='charge');
    const lock=squad.beam!.path, x = p.x;
    p.x+=1.3; p.vx = 6;
    squad.tick(1/60,p);
    expect(squad.beam!.path).toBe(lock);
    p.x=x; p.vx = 0;
    const frames=advance(()=>squad.beam?.phase==='locked');
    expect(frames/60).toBeCloseTo(wardenBeamTiming(3,0).charge,1);
    expect(squad.beam!.path).toBe(lock);
    expect(freeze).not.toHaveBeenCalled();
    expect(advance(()=>squad.beam?.phase==='sweep')/60).toBeCloseTo(.32,1);
    expect(squad.beam!.path).toBe(lock);
    squad.tick(1/60,p);
    expect(freeze).not.toHaveBeenCalled();
    advance(()=>freeze.mock.calls.length===1);
    expect(freeze).toHaveBeenCalledWith(.85);
    advance(()=>!squad.beam);
    expect(world.placeBeamIce).not.toHaveBeenCalled();
    const cues = world.cue.mock.calls.map(([kind])=>kind);
    expect(cues.filter(kind=>kind!=='beam-track'&&kind.startsWith('beam-'))).toEqual(['beam-charge','beam-lock','beam-fire','beam-hit']);
    expect(cues.filter(kind=>kind==='beam-track').length).toBeLessThanOrEqual(6);
    squad.suspend();
    expect(squad.beam).toBeUndefined();
  });
  it('a lateral dodge after lock leaves one real swept ice cell; a new wall truncates without freezing or placing behind it', () => {
    const first=beamRig();
    first.advance(()=>first.squad.beam?.phase==='locked');
    const lock=first.squad.beam!.path;
    first.p.x+=3.8;
    first.advance(()=>first.squad.beam?.phase==='sweep');
    expect(first.squad.beam!.path).toBe(lock);
    first.advance(()=>!first.squad.beam);
    expect(first.freeze).not.toHaveBeenCalled();
    expect(first.world.placeBeamIce).toHaveBeenCalledTimes(1);
    const tracked=first.squad.saveBeamIce();
    expect(tracked).toHaveLength(1);
    expect(lock.some(q=>tracked[0].join(',')===[q.x,q.y,q.z].map(Math.floor).join(','))).toBe(true);
    first.squad.restore(first.squad.save(),7);
    first.squad.restoreBeamIce(tracked);
    expect(first.squad.saveBeamIce()).toEqual(tracked);
    expect(first.world.placeBeamIce).toHaveBeenCalledTimes(1);
    const covered=beamRig();
    covered.advance(()=>covered.squad.beam?.phase==='locked');
    const wall=Math.floor(covered.squad.beam!.path[5].z);
    covered.wallAt(wall);
    covered.advance(()=>!covered.squad.beam);
    expect(covered.freeze).not.toHaveBeenCalled();
    expect(covered.squad.saveBeamIce().every(([, , z])=>z<wall)).toBe(true);
  });
  it('ground sweep hits a motionless player on the next ice course and legitimately misses a high jump', () => {
    for (const jump of [false, true]) {
      const fixture=beamRig(), { squad, world, p, freeze, advance }=fixture;
      world.ground=(_x?: number,z?: number)=>z !== undefined && z >= -1592 ? 31 : 30;
      const previous=world.solid;
      world.solid=(x,y,z)=>previous(x,y,z)||(z>=-1592&&y===30);
      p.y=31;
      advance(()=>squad.beam?.phase==='charge');
      const path=squad.beam!.path;
      expect(path.some((a,i)=>i>0&&a.y-path[i-1].y>.99)).toBe(true);
      if(jump) p.y+=1.4;
      advance(()=>!squad.beam);
      expect(freeze).toHaveBeenCalledTimes(jump?0:1);
      expect(world.placeBeamIce).toHaveBeenCalledTimes(jump?1:0);
    }
  });
  it('holds the declaration over a sidestep even during charge, with one active eye ray for the whole squad', () => {
    const { world,squad,p,advance,freeze }=beamRig();
    advance(()=>squad.beam?.phase==='charge');
    const original=squad.beam!.path, guard=squad.beam!.guard;
    p.x+=3;
    while(squad.beam?.phase==='charge') {
      expect(squad.beam.path).toBe(original);
      expect(squad.beam.guard).toBe(guard);
      squad.tick(1/60,p);
    }
    advance(()=>!squad.beam);
    expect(freeze).not.toHaveBeenCalled();
    expect(world.placeBeamIce).toHaveBeenCalledTimes(1);
  });
  it('warns at ground level, visibly moves the chosen sole or winds the maul back, then damages only inside its fixed mark', () => {
    const {guard,world,squad,player}=setup();
    world.cue.mockClear();
    const approach={...player,x:guard.x,z:guard.z+3};
    guard.cooldown=0;guard.visionDue=0;
    squad.tick(.05,approach);
    const stomp=guard.attack!;
    expect(stomp.kind).toBe('stomp');
    expect(world.cue).toHaveBeenCalledWith('stomp-windup', expect.objectContaining({y:31.3}));
    const feet=guard.cells.flatMap((c,i)=>c.part===stomp.foot&&c.y===0?[i]:[]);
    const a=guard.cell(feet[0]);
    for(let i=0;i<8;i++)squad.tick(.05,approach);
    expect(guard.cell(feet[0]).y-a.y).toBeGreaterThan(1.0);
    expect(guard.attack).toBe(stomp);
    const dodge={...approach,x:approach.x+7};
    for(let i=0;i<9;i++)squad.tick(.05,dodge);
    expect(world.strike).not.toHaveBeenCalled();
    const landed=feet.map(i=>guard.cell(i)); // exact impact time, one shared physical/render pose
    expect((landed[0].x+landed[1].x)/2).toBeCloseTo(stomp.target.x,2);
    expect((landed[0].z+landed[1].z)/2).toBeCloseTo(stomp.target.z,2);
    expect((landed[0].y+landed[1].y)/2).toBeCloseTo(stomp.target.y+guard.unit/2,2);
    for(let i=0;i<6;i++)squad.tick(.05,approach);
    guard.cooldown=0;
    squad.tick(.05,approach);
    const hand=guard.attack!;
    expect(hand.kind).toBe('hand');
    expect(world.cue).toHaveBeenCalledWith('maul-windup', expect.objectContaining({y:31.3}));
    const club=guard.cells.findIndex(c=>c.detail==='club'&&c.x>5), before=guard.cell(club);
    for(let i=0;i<13;i++)squad.tick(.05,approach);
    expect(guard.cell(club).y).toBeGreaterThan(before.y+1.5);
    expect(guard.cell(club).z).toBeLessThan(before.z-.8);
    for(let i=0;i<7;i++)squad.tick(.05,approach);
    expect(world.strike).toHaveBeenCalledWith(6);
  });
  it('chases through actual crushable ice, never edits a protected castle, and does not walk home on de-aggro', () => {
    const {world}=setup(), spike=new Set<string>();
    for(let x=-46;x<=-38;x++) for(let y=31;y<=35;y++)spike.add([x,y,-1595].join(','));
    const castle=new Set<string>();
    for(let x=-60;x<-20;x++)for(let y=30;y<=41;y++)castle.add([x,y,-1586].join(','));
    const solid=(x:number,y:number,z:number)=>y<30||spike.has([x,y,z].join(','))||castle.has([x,y,z].join(','));
    const legal=(x:number,y:number,z:number)=>solid(x,y,z)&&y>=31&&(spike.has([x,y,z].join(','))||castle.has([x,y,z].join(',')));
    const crush=vi.fn((x:number,y:number,z:number)=>spike.delete([x,y,z].join(',')));
    const squad=new IceGiants(0,0,{...world,solid,canCrushIce:legal,crushIce:crush,protectedGround:(_x,z)=>z===-1586});
    const g=squad.guards[0], p={x:g.x,y:30,z:-1587};
    for(let i=0;i<240;i++) {
      const old=crush.mock.calls.length;
      squad.tick(.05,p);
      expect(crush.mock.calls.length-old).toBeLessThanOrEqual(6);
    }
    expect(g.z).toBeGreaterThan(-1594);
    expect(crush).toHaveBeenCalled();
    expect(crush.mock.calls.every(([, , z])=>z===-1595)).toBe(true);
    expect(squad.legal(g.x,-1586)).toBe(false);
    const where={x:g.x,z:g.z};
    for(let i=0;i<80;i++)squad.tick(.05,{...p,z:g.homeZ+WARDEN_TERRITORY+1});
    expect([g.x,g.z]).toEqual([where.x,where.z]);
    expect(castle.size).toBe(40*12);
  });
  it('a broad, deep unsupported landing can end a chase; intact legs do not regenerate the fallen guard on Continue', () => {
    const {world}=setup(), ground=(_x:number,z:number)=>z>=-1598&&z<-1592?24:30;
    const squad=new IceGiants(0,0,{...world,ground,solid:(x,y,z)=>y<ground(x,z)});
    const g=squad.guards[0], p={x:g.x,y:30,z:-1590};
    for (const other of squad.guards.slice(1)) other.state='shattered';
    for(let i=0;i<300;i++)squad.tick(.05,p);
    expect(g.state).toBe('shattered');
    expect(g.gone.size).toBe(0);
    expect(world.shatter).toHaveBeenCalledTimes(1);
    const saved=squad.save();
    squad.restore(saved,3);
    expect(g.state).toBe('shattered');
    expect(g.gone.size).toBe(0);
  });
  it('admits formerly valid high partial wear without restoring an intact fresh leg or killing off-screen', () => {
    const {guard,squad}=setup();
    const knee=guard.cells.findIndex(c=>c.part==='left'&&c.y===3);
    const save=squad.save(), old=wardenLegSnapshotCap();
    save[0].legDamage=[[knee,old-1]];
    squad.restore(save,3);
    expect(guard.state).toBe('standing');
    expect(guard.crackAt(knee)).toBe(4);
    expect(guard.damageOn(knee)).toBeLessThan(wardenVoxelHardness());
    guard.hit(knee,BASE_STATS.mining);
    expect(guard.gone.has(knee)).toBe(true);
  });
  it('does not count blocked attempts as melee turns or unlock a new eye attack through cover', () => {
    const {guard, world, squad, player}=setup();
    const barrier=guard.z+1;
    player.z=guard.z+3;
    guard.cooldown=0;
    guard.beamAfterMelee=1;
    world.solid=(_x,y,z)=>y<30 || z===barrier && y<44;
    for(let i=0;i<30;i++)squad.tick(1/60,player);
    expect(guard.attacks).toBe(0);
    expect(guard.attack).toBeUndefined();
    expect(world.cue).not.toHaveBeenCalled();
    world.solid=(_x,y)=>y<30;
    guard.visionDue=0;
    squad.tick(1/60,player);
    expect(guard.attack?.kind).toBe('stomp');
    expect(guard.attacks).toBe(1);
  });
  it('respects the persistent eight-block miss budget and frees a slot if that ice is mined', () => {
    const { squad, world, p, advance }=beamRig();
    const tracked=Array.from({length:8},(_,i)=>[-56+i,30,-1615] as [number,number,number]);
    for (const q of tracked) world.placeBeamIce(...q);
    squad.restoreBeamIce(tracked);
    world.placeBeamIce.mockClear();
    advance(()=>squad.beam?.phase==='locked');
    p.x+=3;
    advance(()=>!squad.beam);
    expect(world.placeBeamIce).not.toHaveBeenCalled();
    expect(squad.saveBeamIce()).toHaveLength(8);
    const normal=world.isBeamIce;
    world.isBeamIce=(x,y,z)=>!(x===tracked[0][0]&&y===tracked[0][1]&&z===tracked[0][2])&&normal(x,y,z);
    expect(squad.saveBeamIce()).toHaveLength(7);
  });
  it('clears the visible warning on structural collapse and on Continue, without shooting or leaving ice', () => {
    const setup=beamRig(), { squad, guard, freeze, advance, world, p }=setup;
    advance(()=>squad.beam?.phase==='charge');
    const saved=squad.save();
    squad.restore(saved,7);
    expect(squad.beam).toBeUndefined();
    p.z += 5;
    advance(()=>squad.beam?.phase==='charge');
    for(const [i,c] of guard.cells.entries()) if(c.part==='left'&&c.y===4)guard.hit(i,guard.voxelHardness);
    squad.tick(1/60,p);
    expect(squad.beam).toBeUndefined();
    expect(freeze).not.toHaveBeenCalled();
    expect(world.placeBeamIce).not.toHaveBeenCalled();
  });
  it.each([[0, 5], [1, 10], [2, 25]] as const)('rank %i takes exactly %i normal negative shots per distinct load-bearing cube', (rank, hits) => {
    const { squad, world } = setup(318), guard = squad.guards.find(g => g.variant === rank)!;
    const knee = guard.cells.flatMap((c, i) => c.part === 'left' && c.y === 3 ? [i] : []);
    const dir = new Vector3(Math.cos(guard.yaw), 0, -Math.sin(guard.yaw)), zero = new Vector3();
    const scene = new Scene(), projectiles = new Intents(scene, {
      solid: world.solid, hitBlock: () => false, tier: () => 1,
      absorbAt: () => 0, debrisAt: () => -1, hitDebris: () => undefined, enemyAt: () => -1,
      nearestEnemy: () => null, nearestBlock: () => null, hitEnemy: () => undefined, hit: () => undefined, splash: () => undefined,
      touched: (x, y, z, polarity, mining) => squad.touch(x, y, z, polarity === 'negative' ? mining : 0),
    });
    const fire = (i: number, polarity: 'negative' | 'positive' = 'negative', scale = 1) => {
      const { x, y, z } = guard.cell(i), from = new Vector3(x, y, z).addScaledVector(dir, -2);
      const spec = intentFromStats({ ...BASE_STATS, damage: 300, mining: BASE_STATS.mining * scale }, polarity);
      projectiles.fire(spec, from, dir, zero);
      for (let frame = 0; frame < 13; frame++) projectiles.update(1 / 60);
    };
    let last = 0;
    for (let n = 1; n < hits; n++) {
      fire(knee[0]);
      const crack = guard.crackAt(knee[0]);
      expect(crack).toBeGreaterThanOrEqual(Math.max(1, last));
      last = crack;
    }
    expect(last).toBe(4);
    expect(guard.gone.has(knee[0])).toBe(false);
    expect(guard.damageOn(knee[0])).toBe((hits - 1) * BASE_STATS.mining);
    expect(guard.damageOn(knee[1])).toBe(0);
    const group = new Group(), view = new IceGiantsView(group);
    view.update(squad);
    const offset = squad.guards.slice(0, guard.id).reduce((sum, g) => sum + g.cells.length, 0);
    const materialStages = (group.children[0] as InstancedMesh).geometry.getAttribute('wardenDamage');
    expect(materialStages.getX(offset + knee[0])).toBe(4);
    expect(materialStages.getX(offset + knee[1])).toBe(0);
    view.dispose();
    fire(knee[0], 'positive');
    expect(guard.damageOn(knee[0])).toBe((hits - 1) * BASE_STATS.mining);
    expect(guard.gone.has(knee[0])).toBe(false);
    fire(knee[0]);
    expect(guard.gone.has(knee[0])).toBe(true);
    expect(guard.damageOn(knee[0])).toBe(0);
    expect(guard.state).toBe('standing');
    // A stronger excavation practice reduces the clean shot count exactly; combat damage stayed 300 in both.
    for (let n = 1; n < Math.ceil(hits / 4); n++) fire(knee[1], 'negative', 4);
    expect(guard.state).toBe('standing');
    fire(knee[1], 'negative', 4);
    expect(guard.state).toBe('falling');
  });
  it('places three seed-stable, distinctly proportioned anatomies in open snow, from lanky to nearly twice the former height', () => {
    const { squad, player } = setup(318), again = setup(318), shifted = setup(1701);
    expect(squad.guards.map(g => g.desired)).toEqual(again.squad.guards.map(g => g.desired));
    expect(squad.guards.map(g => g.cells)).toEqual(again.squad.guards.map(g => g.cells));
    expect(squad.guards.map(g => g.cells)).not.toEqual(shifted.squad.guards.map(g => g.cells));
    expect(squad.guards.map(g => g.variant).sort()).toEqual([0, 1, 2]);
    const tallest = squad.guards.find(g => g.variant === 2)!;
    expect(tallest.height).toBeGreaterThan(WARDEN_HEIGHT * 1.94);
    expect(tallest.height).toBeLessThan(WARDEN_HEIGHT * 2.02);
    expect(tallest.coreHalf).toBeLessThan(WARDEN_CORE_HALF_WIDTH * 1.25);
    expect(tallest.cells.length).toBeGreaterThan(WARDEN_CELLS.length + 80);
    expect(tallest.cells.slice(0, WARDEN_CELLS.length).map(c => c.part)).toEqual(WARDEN_CELLS.map(c => c.part));
    const top = tallest.cells.findIndex(c => c.part === 'head' && c.y >= 28);
    expect(at(tallest.cell(top), squad, true)).toBe(true);
    expect(tallest.gone.has(top)).toBe(true);
    expect(tallest.state).toBe('standing');
    const scene = new Group(), view = new IceGiantsView(scene);
    view.update(squad);
    expect((scene.children[0] as InstancedMesh).count).toBe(squad.guards.reduce((n, g) => n + g.cells.length - g.gone.size, 0));
    // Legacy leg IDs still control defeat on the largest anatomy regardless of how much ice is above them.
    for (const [i, c] of tallest.cells.entries()) if (c.part === 'left' && c.y === 3) tallest.hit(i, tallest.voxelHardness);
    expect(tallest.state).toBe('falling');
    for (let i = 0; i < 53; i++) squad.tick(1 / 60, player);
    expect(tallest.state).toBe('shattered');
    view.dispose();
  });
  it('fits a newborn giant to a low cave but never shrinks an existing specimen after two obstructed Continues', () => {
    const original = setup(318), newest = original.squad.guards.find(g => g.variant === 2)!;
    const appended = newest.cells.length - 1, knee = newest.cells.findIndex(c => c.part === 'left' && c.y === 3);
    const chest = newest.cells.findIndex(c => c.part === 'torso' && !c.detail);
    newest.hit(appended, newest.voxelHardness);
    newest.hit(chest, 2 * BASE_STATS.mining);
    newest.hit(knee, 3 * BASE_STATS.mining);
    let saved = original.squad.save();
    const make = () => new IceGiants(0, 0, { ...original.world, solid: (_x, y) => y < 30 || y === 50 }, 318, 3);
    const fresh = make();
    fresh.tick(1 / 60, original.player);
    expect(fresh.guards[newest.id].positioned).toBe(true);
    expect(fresh.guards[newest.id].variant).toBe(0);
    for (let i = 0; i < 2; i++) {
      const loaded = make();
      loaded.restore(JSON.parse(JSON.stringify(saved)));
      const g = loaded.guards[newest.id];
      expect(g.variant).toBe(2);
      expect(g.positioned).toBe(false);
      expect(g.gone.has(appended)).toBe(true);
      expect(g.damageOn(chest)).toBe(2 * BASE_STATS.mining);
      expect(g.damageOn(knee)).toBe(3 * BASE_STATS.mining);
      saved = loaded.save();
    }
    const restored = setup(318);
    restored.squad.restore(saved);
    const g = restored.squad.guards[newest.id];
    expect(g.positioned).toBe(true);
    expect(g.cells).toEqual(newest.cells);
    expect(g.gone.has(appended)).toBe(true);
    expect(g.damageOn(chest)).toBe(2 * BASE_STATS.mining);
    expect(g.damageOn(knee)).toBe(3 * BASE_STATS.mining);
    // Previous canonical snapshots lacked a rank: never reinterpret their IDs as a tall variant.
    const prior = setup();
    restored.squad.restore(prior.squad.save());
    expect(restored.squad.guards[newest.id].variant).toBeUndefined();
    expect(restored.squad.guards[newest.id].height).toBeCloseTo(WARDEN_HEIGHT);
    expect(restored.squad.guards[newest.id].damageOn(knee)).toBe(0);
  });
  it('checks the modern maul and the extended crown outside the former collision envelope', () => {
    const { squad, world } = setup(318), giant = squad.guards.find(g => g.variant === 2)!;
    const x = giant.x, z = giant.z, record = squad.save();
    // Above the old crown, only around the restored pose: relocate but never shrink or clip.
    world.solid = (ix, y, iz) => y < 30 || (Math.abs(ix - x) <= 3 && Math.abs(iz - z) <= 3 && y === 51);
    squad.restore(record);
    expect(giant.variant).toBe(2);
    expect(Math.hypot(giant.x - x, giant.z - z) >= 3 || !giant.positioned).toBe(true);
    world.solid = (_x, y) => y < 30;
    squad.restore(record);
    const head = giant.cells.findIndex(c => c.detail === 'club' && c.x > 5.5), pos = giant.cell(head);
    expect(Math.hypot(pos.x - x, pos.z - z)).toBeGreaterThan(4);
    world.solid = (ix, y, iz) => y < 30 || (ix === Math.floor(pos.x) && y === Math.floor(pos.y) && iz === Math.floor(pos.z));
    squad.restore(record);
    expect(Math.hypot(giant.x - x, giant.z - z) > 0 || !giant.positioned).toBe(true);
  });
  it('only a broken load path will topple the giant; hits use its actual posed cubes, not an HP pool', () => {
    const { guard, squad, world, player } = setup();
    const scene = new Group(), view = new IceGiantsView(scene);
    view.update(squad);
    const mesh = scene.children[0] as InstancedMesh;
    expect(mesh.count).toBe(3 * WARDEN_CELLS.length);
    for (const [i, c] of WARDEN_CELLS.entries())
      if (!guard.gone.has(i) && (c.part === 'head' || c.part === 'torso' || c.part === 'arm'))
        expect(at(guard.cell(i), squad, true)).toBe(true);
    expect(guard.state).toBe('standing');
    const ankles = WARDEN_CELLS.flatMap((c, i) => c.part === 'left' && c.y === 2 ? [i] : []);
    expect(at(guard.cell(ankles[0]), squad, false)).toBe(true);
    expect(guard.gone.has(ankles[0])).toBe(false);
    expect(at(guard.cell(ankles[0]), squad, true)).toBe(true);
    expect(guard.state).toBe('standing');
    expect(at(guard.cell(ankles[1]), squad, true)).toBe(true);
    expect(guard.state).toBe('falling');
    for (let i = 0; i < 65; i++)
      squad.tick(1 / 60, player);
    expect(guard.state).toBe('shattered');
    expect(world.shatter).toHaveBeenCalledTimes(1);
    view.update(squad);
    expect(mesh.count).toBe(2 * WARDEN_CELLS.length);
    view.dispose();
    expect(scene.children).toHaveLength(0);
  });
  it('preserves lost cubes, falling state and permanent defeat; loading never mutates terrain', () => {
    const { squad, guard, player } = setup();
    for (const [i, c] of WARDEN_CELLS.entries())
      if (c.part === 'right' && c.y === 3)
        guard.hit(i, guard.voxelHardness);
    const next = setup();
    next.squad.restore(JSON.parse(JSON.stringify(squad.save())));
    expect(next.guard.state).toBe('falling');
    expect(next.guard.gone).toEqual(guard.gone);
    expect(next.world.step).not.toHaveBeenCalled();
    for (let i = 0; i < 65; i++)
      next.squad.tick(1 / 60, player);
    const third = setup();
    third.squad.restore(next.squad.save());
    expect(third.guard.state).toBe('shattered');
  });
  it('lays footprints only while walking near the castle; live defenders separate even during combat', () => {
    const { squad, guard, world, player } = setup();
    const other = squad.guards[1];
    other.x = guard.x = -12; other.z = guard.z = -1588; // inside both guards' permitted patrol area
    player.x = guard.x; player.z = guard.z + 1;
    squad.tick(.016, player);
    expect(Math.hypot(guard.x - other.x, guard.z - other.z)).toBeCloseTo(3.6);
    player.z += 11;
    for (let i = 0; i < 100; i++)
      squad.tick(1 / 60, player);
    expect(world.step).toHaveBeenCalled();
    const n = world.step.mock.calls.length;
    player.z += 300;
    for (let i = 0; i < 60; i++)
      squad.tick(1 / 60, player);
    expect(world.step.mock.calls).toHaveLength(n);
  });
  it('cannot damage a player behind a wall or cross the wall while chasing them', () => {
    const { guard, squad, world, player } = setup();
    const barrier = guard.x + 2;
    world.solid = (x, y) => y < 30 || (x === barrier && y < 47);
    player.x = barrier + 1;
    player.z = guard.z;
    for (let i = 0; i < 330; i++)
      squad.tick(1 / 60, player);
    expect(world.strike).not.toHaveBeenCalled();
    expect(guard.x).toBeLessThan(barrier);
    player.x = barrier + 10;
    for (let i = 0; i < 500; i++)
      squad.tick(1 / 60, player);
    expect(guard.x + WARDEN_CORE_HALF_WIDTH - .01).toBeLessThan(barrier);
  });
  it('does not pass through a high overhang or an off-centre wall missed by probing the terrain height', () => {
    const { guard, squad, world, player } = setup(), edge = guard.z + 4;
    world.solid = (x, y, z) => y < 30 || (z >= edge && x === guard.homeX + 1 && y === 35);
    player.z += 30;
    for (let i = 0; i < 380; i++)
      squad.tick(1 / 60, player);
    // It may steer around the column, but can never occupy its square at torso height.
    if (guard.z >= edge)
      expect(Math.abs(guard.x - (guard.homeX + 1.5))).toBeGreaterThan(WARDEN_CORE_HALF_WIDTH - .01);
    world.solid = (_x, y, z) => y < 30 || (z >= edge && y === 35);
    const before = guard.z;
    for (let i = 0; i < 250; i++)
      squad.tick(1 / 60, player);
    expect(guard.z).toBeLessThanOrEqual(Math.max(before, edge - WARDEN_CORE_HALF_WIDTH + .01) + .1);
  });
  it('accepts a one-block ramp with solid footing; a missing sole is not a bridge', () => {
    const { guard, squad, world, player } = setup(), edge = guard.z + 3;
    const ground = (_x: number, z: number) => Math.floor(z) >= edge ? 31 : 30;
    world.solid = (x, y, z) => y < ground(x, z);
    squad.world.ground = ground;
    player.z += 13;
    player.y = ground(player.x, player.z);
    for (let i = 0; i < 260; i++)
      squad.tick(1 / 60, player);
    expect(guard.z).toBeGreaterThan(edge);
    expect(guard.y).toBe(31);
    const stop = guard.z + 3;
    world.solid = (x, y, z) => Math.floor(z) < stop && y < ground(x, z);
    player.z += 14;
    for (let i = 0; i < 250; i++)
      squad.tick(1 / 60, player);
    expect(guard.z).toBeLessThan(stop + 1);
  });
  it('checks the tall crown against overhead ice, and the elongated upper legs really carry the hips', () => {
    const { guard, squad, world, player } = setup(), edge = guard.z + 4;
    expect(WARDEN_HEIGHT).toBeCloseTo(13.68);
    expect(WARDEN_CORE_HALF_WIDTH).toBeCloseTo(1.44);
    world.solid = (_x, y, z) => y < 30 || (z >= edge && y === 42); // this cleared the former 10.4-block model
    player.z += 30;
    for (let i = 0; i < 350; i++)
      squad.tick(1 / 60, player);
    expect(guard.z).toBeLessThan(edge - 1);
    for (const [i, c] of WARDEN_CELLS.entries())
      if (c.y === 7 && c.part === 'right')
        guard.hit(i, guard.voxelHardness);
    expect(guard.state).toBe('falling');
  });
  it('Continue never materialises a restored body through edited ice or loses removed limbs when all nearby stances are blocked', () => {
    const { guard, squad } = setup(), hole = WARDEN_CELLS.findIndex(c => c.part === 'head');
    guard.hit(hole, guard.voxelHardness);
    const saved = squad.save(), next = setup(), oldX = guard.x, oldZ = guard.z;
    next.world.solid = (x, y, z) => y < 30 || (Math.abs(x - oldX) < 2 && Math.abs(z - oldZ) < 2 && y === 41);
    next.squad.restore(saved);
    expect(next.guard.positioned).toBe(true);
    expect(Math.hypot(next.guard.x - oldX, next.guard.z - oldZ)).toBeGreaterThan(2);
    expect(next.guard.gone.has(hole)).toBe(true);
    expect(next.world.step).not.toHaveBeenCalled();
    next.world.solid = (_x, y) => y < 30 || y === 40;
    next.squad.restore(saved);
    expect(next.guard.positioned).toBe(false);
    expect(next.squad.save()[0].missing).toContain(hole);
    next.world.solid = (_x, y) => y < 30;
    next.squad.tick(1 / 60, next.player);
    expect(next.guard.positioned).toBe(true);
    expect(next.guard.gone.has(hole)).toBe(true);
  });
  it('two successive Continues at the patrol boundary preserve missing cubes even if the only nearby clear cell is outside the leash',()=>{
    const first=setup(),hole=WARDEN_CELLS.findIndex(c=>c.part==='head');
    first.guard.hit(hole, first.guard.voxelHardness); first.guard.x=first.guard.homeX+WARDEN_STANCE_LIMIT-1;
    let snapshot=first.squad.save();
    for(let i=0;i<2;i++){
      const load=setup(),hx=load.guard.homeX,hz=load.guard.homeZ;
      // Only clear positions found by the unbounded search would be beyond the stance limit.
      load.world.solid=(x,y)=>y<30 || (x>=hx+WARDEN_STANCE_LIMIT-18 && x<=hx+WARDEN_STANCE_LIMIT+2 && y===41);
      load.squad.restore(snapshot);expect(load.guard.positioned).toBe(false);expect(load.guard.pendingPose).toBe(true);
      expect(Math.hypot(load.guard.x-hx,load.guard.z-hz)).toBeLessThanOrEqual(WARDEN_STANCE_LIMIT);
      snapshot=JSON.parse(JSON.stringify(load.squad.save()));expect(snapshot[0].missing).toContain(hole);
    }
    const next=setup();next.squad.restore(snapshot);expect(next.guard.positioned).toBe(true);expect(next.guard.gone.has(hole)).toBe(true);
    snapshot[0].x=first.guard.homeX+WARDEN_STANCE_LIMIT+15;next.squad.restore(snapshot);expect(next.guard.gone.has(hole)).toBe(true);expect(next.guard.x).toBe(next.guard.homeX);
  });
  it.each([[undefined, 5], [0, 5], [1, 10], [2, 25]] as const)(
    'all numbered cubes of rank %s absorb %i clean hits, outside the leg-only defeat rule', (rank, hits) => {
      const giant = new IceGiant(0, 0, 0);
      giant.setVariant(rank);
      expect(giant.voxelHardness).toBe(hits * BASE_STATS.mining);
      // Census includes every appended rib, both eyes, rune, shoulders, crown, maul and each leg.
      for (let i = 0; i < giant.cells.length; i++) {
        expect(giant.hit(i, (hits - 1) * BASE_STATS.mining)).toBe(true);
        expect(giant.gone.has(i)).toBe(false);
        expect(giant.damageOn(i)).toBe((hits - 1) * BASE_STATS.mining);
        expect(giant.crackAt(i)).toBe(4);
      }
      const snapshot = giant.save();
      expect(snapshot.legDamage!.length + snapshot.bodyDamage!.length).toBe(giant.cells.length);
      expect(giant.state).toBe('standing');
      // Remove every non-leg voxel. Breaking neither the anatomy nor the weapons can topple it.
      for (const [i, c] of giant.cells.entries()) {
        if (c.part === 'left' || c.part === 'right' || giant.gone.has(i)) continue;
        expect(giant.hit(i, BASE_STATS.mining)).toBe(true);
        expect(giant.gone.has(i)).toBe(true);
      }
      expect(giant.save().bodyDamage).toBeUndefined();
      expect(giant.state).toBe('standing');
      const [a, b] = giant.cells.flatMap((c, i) => c.part === 'left' && c.y === 4 ? [i] : []);
      giant.hit(a, BASE_STATS.mining);
      expect(giant.state).toBe('standing');
      giant.hit(b, BASE_STATS.mining);
      expect(giant.state).toBe('falling');
    }
  );

  it('detaches the maul only after the hardened grip breaks, with no dangling saved cracks', () => {
    const { guard, squad } = setup(), grip = WARDEN_CELLS.findIndex(c => c.detail === 'grip');
    const maul = WARDEN_CELLS.findIndex(c => c.detail === 'club' && c.x >= 4 && c.z > 1.16);
    guard.hit(maul, BASE_STATS.mining);
    guard.hit(grip, guard.voxelHardness - BASE_STATS.mining);
    expect(guard.save().bodyDamage).toEqual([[maul, BASE_STATS.mining], [grip, guard.voxelHardness - BASE_STATS.mining]]);
    expect(guard.gone.has(maul)).toBe(false);
    guard.hit(grip, BASE_STATS.mining);
    expect(guard.gone.has(grip)).toBe(true);
    expect(guard.gone.has(maul)).toBe(true);
    expect(guard.save().bodyDamage).toBeUndefined();
    expect(guard.state).toBe('standing');
    expect(at(guard.cell(grip), squad, true)).toBe(false);
  });
  it('telegraphs then lands a stomp and hand, but not from across the map', () => {
    const { squad, world, guard, player } = setup();
    for (let i = 0; i < 6 * 60; i++)
      squad.tick(1 / 60, player);
    expect(world.strike).toHaveBeenCalledWith(8);
    expect(world.strike).toHaveBeenCalledWith(6);
    expect(world.cue.mock.calls.map(([kind])=>kind)).toEqual(expect.arrayContaining(['stomp-windup','maul-windup','stomp','hand']));
    const before = world.strike.mock.calls.length;
    player.x = guard.x + 40;
    for (let i = 0; i < 120; i++)
      squad.tick(1 / 60, player);
    expect(world.strike.mock.calls).toHaveLength(before);
  });
});


describe('giant walking feedback', () => {
  it('slows walking by 30 percent and scales a nearby step to zero at range or reduced motion', () => {
    expect(WARDEN_PACE).toBeCloseTo(3.15 * 0.7);
    expect(wardenFootstepShake(0, false)).toBeCloseTo(.28);
    expect(wardenFootstepShake(11, false)).toBeCloseTo(.14);
    expect(wardenFootstepShake(22, false)).toBe(0);
    expect(wardenFootstepShake(1, true)).toBe(0);
  });
});
