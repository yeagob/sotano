import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Intents, intentFromStats, type IntentHooks } from '../src/combat/intents';
import { BASE_STATS } from '../src/core/stats';
import { lifeHelixAimDepth, lifeHelixAngle, lifeHelixBasis, lifeHelixPoint, LifeHelixCooldown } from '../src/combat/life-helix';

const origin = new THREE.Vector3(.5, 3.5, .5);
const forward = new THREE.Vector3(0, 0, 1);
const basis = lifeHelixBasis(forward);
const offset = (t: number, z: number, strand: number) => lifeHelixPoint(origin, forward, basis, t, z, strand, new THREE.Vector3());

function setup(solid: IntentHooks['solid'] = () => false) {
  const scene = new THREE.Scene();
  const hits: { id: number; time: number; polarity: string; tags: Set<string>; radius: number }[] = [];
  let now = 0;
  let target = offset(.24, 2.4, 0);
  const intents = new Intents(scene, {
    solid, hitBlock: () => false, tier: () => 0, debrisAt: () => -1, hitDebris: () => {},
    enemyAt: (x, y, z, r) => Math.hypot(target.x-x, target.y-y, target.z-z) < r + .21 ? 19 : -1,
    enemyCenter: (_id, out) => out.copy(target),
    helixAimAt: (x,y,z) => Math.hypot(target.x-x,target.y-y,target.z-z)<.21,
    hitEnemy: (id, _vel, spec) => hits.push({ id, time: now, polarity: spec.polarity, tags: new Set(spec.tags), radius: spec.radius }),
    hit() {}, splash() {}, nearestBlock: () => null, nearestEnemy: () => null,
  });
  return { scene, intents, hits, setTarget: (p: THREE.Vector3) => { target = p; }, tick: (dt: number) => { now += dt; intents.update(dt); } };
}

describe('Hélice de vida', () => {
  it('starts on a shared origin, expands to 1.75 blocks, and maintains opposite phases at the same time and distance', () => {
    expect(offset(.2, 0, 0)).toEqual(origin);
    expect(offset(.2, 0, 1)).toEqual(origin);
    const a=offset(.2,1.76,0),b=offset(.2,1.76,1), axis=origin.clone().addScaledVector(forward,1.76);
    expect(a.distanceTo(axis)).toBeCloseTo(1.75);
    expect(a.distanceTo(b)).toBeCloseTo(3.5);
    expect(a.clone().lerp(b,.5).distanceTo(axis)).toBeCloseTo(0);
    expect(lifeHelixAngle(.2, 8, 0, 8) - lifeHelixAngle(.2, 0, 0, 8)).toBeCloseTo(-Math.PI * 4);
    expect(lifeHelixAngle(1.2, 3, 0) - lifeHelixAngle(.2, 3, 0)).toBeCloseTo(Math.PI * 2);
  });

  it('closes on an aimed projection before a wall and ignores one behind the wall', () => {
    const actor = (x:number,y:number,z:number) => Math.abs(x-.5)<.2 && Math.abs(y-3.5)<.3 && Math.abs(z-3.5)<.3;
    const depth=lifeHelixAimDepth(origin,forward,8,()=>false,actor);
    expect(depth).toBeGreaterThan(2.7);expect(depth).toBeLessThan(3);
    const endpoint=origin.clone().addScaledVector(forward,depth);
    for(const strand of [0,1])expect(lifeHelixPoint(origin,forward,basis,.5,depth,strand,new THREE.Vector3(),depth).distanceTo(endpoint)).toBeCloseTo(0);
    expect(lifeHelixAimDepth(origin,forward,8,(_x,_y,z)=>z===2,actor)).toBeCloseTo(1.4999);
  });
  it('allows immediate first touch and shares a strict 100ms cooldown per target', () => {
    const gate = new LifeHelixCooldown();
    expect(gate.accept(1, 0)).toBe(true);
    expect(gate.accept(1, 0)).toBe(false);
    expect(gate.accept(2, 0)).toBe(true);
    expect(gate.accept(1, .099)).toBe(false);
    gate.prune(.1);
    expect(gate.accept(1, .1)).toBe(true);
    expect(gate.accept(1, .10001)).toBe(false);
  });

  it.each(['positive', 'negative'] as const)('uses the normal actor route and preserves %s polarity from either visible strand', polarity => {
    const { intents, scene, hits, tick, setTarget } = setup();
    intents.fireLifeHelix(intentFromStats(BASE_STATS, polarity), origin, forward, new THREE.Vector3(), .19);
    expect(intents.count).toBe(2);
    for(let i=1;i<=38;i++) {
      const t=i*.01;
      setTarget(offset(t, 2.4, 1));
      tick(.01);
    }
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.forEach(h => expect(h.polarity).toBe(polarity))).toBeUndefined();
    for(let i=1;i<hits.length;i++) expect(hits[i].time-hits[i-1].time).toBeGreaterThanOrEqual(.1-1e-8);
    expect(scene.children.some(n => n instanceof THREE.InstancedMesh && n.geometry instanceof THREE.CylinderGeometry && n.count>0)).toBe(true);
    intents.clear();
    expect(scene.children.some(n => n instanceof THREE.InstancedMesh && n.geometry instanceof THREE.CylinderGeometry && n.count>0)).toBe(false);
  });

  it('carries a selected positive fire seed through actual wake contacts without retagging or resizing', () => {
    const {intents,hits,tick,setTarget}=setup();
    setTarget(origin.clone().addScaledVector(forward,3));
    const spec=intentFromStats(BASE_STATS,'positive');
    spec.tags.add('fireSeed'); spec.radius*=1.4;
    for(let i=0;i<120;i++){
      if(i%11===0)intents.fireLifeHelix(spec,origin,forward,new THREE.Vector3(),.185);
      tick(1/60);
    }
    expect(hits.length).toBeGreaterThan(0);
    for(const hit of hits){expect(hit.tags.has('fireSeed')).toBe(true);expect(hit.polarity).toBe('positive');expect(hit.radius).toBeCloseTo(spec.radius);}
  });

  it.each([2,4,7])('actually hits the aimed fixed target at %s blocks', distance => {
    const {intents,hits,tick,setTarget}=setup();
    setTarget(origin.clone().addScaledVector(forward,distance));
    const spec=intentFromStats(BASE_STATS,'negative');
    for(let i=0;i<120;i++){
      if(i%11===0)intents.fireLifeHelix(spec,origin,forward,new THREE.Vector3(),.185);
      tick(1/60);
    }
    expect(hits.length).toBeGreaterThan(5);
    for(let i=1;i<hits.length;i++)expect(hits[i].time-hits[i-1].time).toBeGreaterThanOrEqual(.1-1e-8);
  });

  it('does not contact targets through a wall or fill the invisible cylinder', () => {
    const spec = intentFromStats(BASE_STATS, 'negative');
    for (const blocked of [true,false]) {
      const { intents, hits, tick, setTarget } = setup((_x,_y,z) => blocked && z===2);
      intents.fireLifeHelix(spec, origin, forward, new THREE.Vector3(), .2);
      for(let i=1;i<=38;i++) {
        const t=i*.01;
        setTarget(blocked ? offset(t,3,0) : origin.clone().addScaledVector(forward,3));
        tick(.01);
      }
      expect(hits).toHaveLength(0);
    }
  });
});

describe('Hélice de vida: collision and rendering share one finite trace', () => {
  const spec=intentFromStats(BASE_STATS,'negative');
  const fire=(intents: Intents)=>intents.fireLifeHelix(spec,origin,forward,new THREE.Vector3(),.185);
  const wake=(scene: THREE.Scene)=>scene.children.find(n=>n instanceof THREE.InstancedMesh && n.geometry instanceof THREE.CylinderGeometry) as THREE.InstancedMesh | undefined;
  const tip=(scene: THREE.Scene)=>scene.children.find(n=>n instanceof THREE.InstancedMesh && n.geometry instanceof THREE.IcosahedronGeometry && n.count>0 && n.renderOrder===2) as THREE.InstancedMesh | undefined;
  const matrices=(mesh: THREE.InstancedMesh|undefined,color?:number)=>{
    const result: THREE.Matrix4[]=[];
    if(!mesh)return result;
    for(let i=0;i<mesh.count;i++) {
      if(color!==undefined) {
        const c=new THREE.Color();mesh.getColorAt(i,c);if(c.getHex()!==color)continue;
      }
      const m=new THREE.Matrix4();mesh.getMatrixAt(i,m);result.push(m);
    }
    return result;
  };
  const maxDepth=(scene: THREE.Scene,color: number)=>Math.max(-Infinity,...matrices(wake(scene),color).map(m=>new THREE.Vector3().setFromMatrixPosition(m).z-origin.z));
  const traceHarness=(extra: Partial<IntentHooks>={}, max=200)=>{
    const scene=new THREE.Scene();
    const points: THREE.Vector3[]=[];
    const hits: number[]=[];
    let now=0;
    const intents=new Intents(scene,{
      solid:()=>false,hitBlock:()=>false,tier:()=>0,debrisAt:()=>-1,hitDebris(){},
      enemyAt:()=>-1,helixAimAt:()=>false,hitEnemy:()=>hits.push(now),
      hit(kind,_id,p){if(kind==='actor')points.push(p.clone());},splash(){},nearestBlock:()=>null,nearestEnemy:()=>null,
      ...extra,
    },max);
    return {scene,intents,points,hits,tick:(dt:number)=>{now+=dt;intents.update(dt);}};
  };

  it('inherits Force and excavation once and scales visible bead/wake and contact widths without moving the orbit',()=>{
    const stat = {...BASE_STATS,damage:5.5,mining:5.5,size:1.5};
    const boosted = intentFromStats(stat,'negative');
    const base = traceHarness();
    const contactRadii:number[]=[];
    const damages:number[]=[];
    let target:THREE.Vector3|undefined;
    const changed = traceHarness({enemyAt:(x,y,z,r)=>{
      contactRadii.push(r);
      return target && Math.hypot(target.x-x,target.y-y,target.z-z)<r+.1?19:-1;
    },hitEnemy:(_id,_v,shot)=>damages.push(shot.damage)});
    fire(base.intents);
    changed.intents.fireLifeHelix(boosted,origin,forward,new THREE.Vector3(),.185);
    base.tick(.2); changed.tick(.2);
    const baseMatrices=matrices(wake(base.scene));
    const changedMatrices=matrices(wake(changed.scene));
    expect(changedMatrices).toHaveLength(baseMatrices.length);
    expect(new THREE.Vector3().setFromMatrixScale(changedMatrices.at(-1)!).x/new THREE.Vector3().setFromMatrixScale(baseMatrices.at(-1)!).x).toBeCloseTo(1.5);
    expect(new THREE.Vector3().setFromMatrixScale(matrices(tip(changed.scene))[0]).x/new THREE.Vector3().setFromMatrixScale(matrices(tip(base.scene))[0]).x).toBeCloseTo(1.5);
    expect(new THREE.Vector3().setFromMatrixPosition(changedMatrices.at(-1)!).distanceTo(new THREE.Vector3().setFromMatrixPosition(baseMatrices.at(-1)!))).toBeCloseTo(0);
    expect(contactRadii.every(r=>Math.abs(r-.085*1.5)<1e-8)).toBe(true);
    target=offset(.24,2.4,1); changed.tick(.04);
    expect(damages).toEqual([5.5]); // one target, shared by both strands
    const contact=offset(.2,2,0);
    const wall=(x:number,y:number,z:number)=>Math.floor(contact.x)===x && Math.floor(contact.y)===y && Math.floor(contact.z)===z;
    const mining:number[]=[];
    const t=traceHarness({solid:wall,hitBlock:(_hit,shot)=>{mining.push(shot.mining);return false;}});
    t.intents.fireLifeHelix(boosted,origin,forward,new THREE.Vector3(),.185); t.tick(.2);
    expect(mining).toEqual([5.5]);
  });

  it('clips an off-axis solid on the visible curve without hidden contacts or permanently killing the rotating energy wake',()=>{
    const contact=offset(.2,2,0);
    const atCell=(x:number,y:number,z:number)=>Math.floor(contact.x)===x && Math.floor(contact.y)===y && Math.floor(contact.z)===z;
    expect(atCell(0,3,Math.floor(contact.z))).toBe(false); // the central aim ray is unobstructed
    let blocked=true;
    let blockHits=0;
    let target=offset(.2,3,0);
    const t=traceHarness({solid:(x,y,z)=>blocked&&atCell(x,y,z),hitBlock:()=>{blockHits++;return true;},
      enemyAt:(x,y,z,r)=>Math.hypot(target.x-x,target.y-y,target.z-z)<r+.015?19:-1});
    fire(t.intents);
    t.tick(.2);
    expect(blockHits).toBe(1);
    expect(t.intents.count).toBe(2); // a live rotating energy pair, not a ballistic shell
    expect(matrices(tip(t.scene),0xff9b58)).toHaveLength(1);
    expect(t.intents.within(()=>true)).toBe(1); // the occluded tip is not interactable
    const limit=maxDepth(t.scene,0xd17c45);
    expect(limit).toBeLessThan(2.5);
    expect(t.points).toHaveLength(0); // target behind the clipped strand never gets a hit
    blocked=false;
    target=offset(.24,3.8,0);
    t.tick(.04);
    expect(blockHits).toBe(1);
    expect(t.intents.count).toBe(2);
    expect(maxDepth(t.scene,0xd17c45)).toBeGreaterThan(limit);
    expect(matrices(tip(t.scene),0xff9b58)).toHaveLength(2); // now visibly clear, not a hidden hit
    t.tick(.45);
    expect(t.intents.count).toBe(0);
    expect(wake(t.scene)?.count).toBe(0);
    expect(tip(t.scene)).toBeUndefined();
  });

  it('keeps the original finite central wall range even if that block is removed after casting',()=>{
    let wall=true;
    const target=origin.clone().addScaledVector(forward,3);
    const t=traceHarness({solid:(_x,_y,z)=>wall&&z===2,
      enemyAt:(x,y,z,r)=>Math.hypot(target.x-x,target.y-y,target.z-z)<r+.015?19:-1});
    fire(t.intents);
    t.tick(.02);
    wall=false;
    t.tick(.14);
    expect(maxDepth(t.scene,0xd17c45)).toBeLessThan(1.51);
    expect(maxDepth(t.scene,0x9a4f82)).toBeLessThan(1.51);
    expect(t.points).toHaveLength(0);
    t.tick(.45);
    expect(t.intents.count).toBe(0);
    expect(wake(t.scene)?.count).toBe(0);
  });

  it.each(['lava','debris'] as const)('terminates on %s reached by the curved wake, and only retracts after removal',kind=>{
    const contact=offset(.2,2,0);
    const at=(x:number,y:number,z:number)=>Math.hypot(contact.x-x,contact.y-y,contact.z-z)<.15;
    let present=true,stops=0;
    const t=traceHarness(kind==='lava'?{
      elementAt:(x,y,z)=>present&&at(x,y,z)?'lava':null,quenched:()=>{stops++;}
    }:{
      debrisAt:(x,y,z)=>present&&at(x,y,z)?0:-1,hitDebris:()=>{stops++;}
    });
    fire(t.intents);
    t.tick(.2);
    expect(stops).toBe(1);
    expect(t.intents.count).toBe(1);
    const limit=maxDepth(t.scene,0xd17c45);
    present=false;
    t.tick(.04);
    expect(stops).toBe(1);
    expect(t.intents.count).toBe(1);
    expect(maxDepth(t.scene,0xd17c45)).toBeLessThanOrEqual(limit+.08);
    t.tick(.45);
    expect(t.intents.count).toBe(0);
    expect(wake(t.scene)?.count).toBe(0);
  });

  it('every actor impact belongs to an instantiated visible cylinder or tip',()=>{
    let queryCount=0;
    const t=traceHarness({enemyAt:()=>++queryCount,hitEnemy(){}});
    fire(t.intents);
    for(let i=0;i<32;i++) {
      t.points.length=0;
      t.tick(1/60);
      const cylinders=matrices(wake(t.scene)).map(m=>m.invert());
      const tips=matrices(tip(t.scene)).map(m=>m.invert());
      for(const p of t.points) {
        const onCylinder=cylinders.some(m=>{
          const v=p.clone().applyMatrix4(m);
          return Math.abs(v.y)<=.50001 && Math.hypot(v.x,v.z)<=1.00001;
        });
        expect(onCylinder || tips.some(m=>p.clone().applyMatrix4(m).length()<=1.00001)).toBe(true);
      }
    }
    expect(queryCount).toBeGreaterThan(100);
  });

  it('a small projectile cap evicts complete pairs and removes the evicted wake from contact',()=>{
    const t=traceHarness({},3);
    const later=origin.clone().add(new THREE.Vector3(10,0,0));
    fire(t.intents);
    t.tick(.1);
    expect(wake(t.scene)?.count).toBeGreaterThan(0);
    t.intents.fireLifeHelix(spec,later,forward,new THREE.Vector3(),.185);
    expect(t.intents.count).toBe(2);
    t.tick(.1);
    expect(matrices(wake(t.scene)).every(m=>new THREE.Vector3().setFromMatrixPosition(m).x>8)).toBe(true);
    expect(tip(t.scene)?.count).toBe(2);
    const tiny=traceHarness({},1);fire(tiny.intents);tiny.tick(.1);
    expect(tiny.intents.count).toBe(0);
    expect(wake(tiny.scene)).toBeUndefined();
  });

  it('bounds the number of complete visible ribbons and clears all their wakes after expiry',()=>{
    const t=traceHarness({},200);
    for(let i=0;i<100;i++)fire(t.intents);
    expect(t.intents.count%2).toBe(0);
    expect(t.intents.count).toBeLessThan(100);
    t.tick(.3);
    expect(wake(t.scene)?.count).toBeGreaterThan(0);
    expect(wake(t.scene)?.count).toBeLessThanOrEqual(2800);
    expect(tip(t.scene)?.count).toBe(t.intents.count);
    t.tick(.45);
    expect(t.intents.count).toBe(0);
    expect(wake(t.scene)?.count).toBe(0);
    expect(tip(t.scene)).toBeUndefined();
  });
});
