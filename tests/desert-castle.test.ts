import { describe, expect, it } from 'vitest';
import { AIR, MAT, mat } from '../src/content/materials';
import { blockDamage, hitsToBreak } from '../src/core/damage';
import { captureWorld, restoreWorld } from '../src/save/run-world';
import { Player } from '../src/entities/player';
import type { Input } from '../src/input/input';
import { BASE_STATS } from '../src/core/stats';
import { boxHits } from '../src/physics/voxel-collide';
import { raycastVoxels } from '../src/physics/raycast';
import { RunRandom } from '../src/core/rng';
import { WORM, SandWorm, type WormBody } from '../src/entities/sand-worm';
import { createDesertCastle, sheltersDesertChest } from '../src/world/desert-castle';
import { SURFACE_Y, WORLD_SIZE } from '../src/world/floor';
import { Mountains } from '../src/world/mountains';
import { SAND_FALL_BUDGET, SandFall } from '../src/world/sand-fall';
import { VoxelWorld } from '../src/world/world';
import { wormDesertCentre, WORM_STEER_R } from '../src/world/worm-desert';

const CX = WORLD_SIZE.sx >> 1, CZ = WORLD_SIZE.sz >> 1;
const [BX, BZ] = wormDesertCentre(CX, CZ);

describe('the diamond castle (#661)', () => {
  for (const seed of [0, 3, 43, 0x7fffffff]) it('has a traversable maze and twelve locked caches: ' + seed, () => {
    const { structure: s, chests, entrance, gate, landing } = createDesertCastle(seed, CX, CZ);
    expect(chests).toHaveLength(12);
    expect(new Set(chests.map(p => p.id)).size).toBe(12);
    expect(new Set(chests.map(p => p.keys))).toEqual(new Set([1, 2, 3]));
    const cells = new Set<string>(), todo = [[landing.x, landing.z]];
    expect(s.at(entrance.x, entrance.d, entrance.z, 3)).toBe(-1); // natural air above the forecourt
    expect([0,1].map(h => s.at(gate.x,gate.d+h,gate.z,3))).toEqual([MAT.diamond,MAT.diamond]);
    // The upper stair landing joins the whole maze; no route may go outside the curtain.
    const left = BX + 10, north = BZ + 10, right = left + 55, south = north + 55;
    const accessible = (x:number,d:number,z:number) => s.at(x,d,z,3) === AIR && !chests.some(c=>c.x===x && c.z===z && c.d===d);
    while (todo.length) {
      const [x, z] = todo.pop()!, id = x + ',' + z;
      if (x < left || x > right || z < north || z > south || cells.has(id)) continue;
      if ([0, 1].some(h => !accessible(x, landing.d + h, z))) continue;
      if (s.at(x, landing.d - 1, z, 3) !== MAT.diamond) continue;
      cells.add(id); todo.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
    }
    const inner = chests.filter(p => p.id.includes('gallery'));
    expect(inner).toHaveLength(9);
    for (const c of inner) expect([[0,-1],[0,1],[1,0],[-1,0]].some(([x,z])=>cells.has((x+c.x)+','+(z+c.z)))).toBe(true);
    for (const c of chests) {
      expect(Math.hypot(c.x - BX, c.z - BZ)).toBeLessThan(WORM_STEER_R);
      expect(s.at(c.x, c.d - 1, c.z, 3)).toBe(MAT.diamond);
    }
    for (let x = 0; x < 11; x++) for (let z = 0; z < 11; z++)
      expect([1,2,3,4].some(dx => [1,2,3,4].some(dz => cells.has(`${left + dx + x*5},${north + dz + z*5}`)))).toBe(true);
    expect(cells.size).toBeLessThan(55 * 55 * 0.9);
  });

  it('encloses every gallery with a roof and sealed curtain; the spires, keep and windows are real terrain', () => {
    const {structure:s,landing}=createDesertCastle(9,CX,CZ), floor=landing.d-1;
    const at=(u:number,h:number,v:number)=>s.at(BX+10+u,floor+h,BZ+10+v,3);
    const solid=(m:number)=>m!==AIR && m!==-1;
    for(let v=0;v<=55;v++) for(let u=0;u<=55;u++){
      let roof=false;
      for(let h=13;h<=20;h++) if(solid(at(u,h,v))){roof=true; break;}
      expect(roof).toBe(true);
      if(u===0 || u===55 || v===0 || v===55)
        for(let h=1;h<=16;h++) expect(solid(at(u,h,v))).toBe(true);
    }
    expect(at(27,48,31)).toBe(MAT.diamond);
    for(const u of [1,54]) for(const v of [1,54]) expect(at(u,34,v)).toBe(MAT.diamond);
    expect(at(7,8,0)).toBe(MAT.meteorglass);
    expect(at(7,8,1)).toBe(MAT.diamond); // no crawl-through or glass-only shortcut
    for(let h=1;h<7;h++) for(let u=0;u<=55;u++) expect(at(u,h,0)).not.toBe(MAT.meteorglass);
    for(const [u,h] of [[-12,-9],[-8,-6],[-4,-3],[0,0]]) {
      expect(at(u,h,23)).toBe(MAT.diamond);
      if(u<0) expect(at(u,h+1,23)).toBe(-1);
    }
  });

  it('is 4x obsidian HP with the same armour, one tier higher', () => {
    expect(mat(MAT.diamond).hp).toBe(4 * mat(MAT.obsidian).hp);
    expect(mat(MAT.diamond).armor).toBe(mat(MAT.obsidian).armor);
    expect(mat(MAT.diamond).tier).toBe(mat(MAT.obsidian).tier + 1);
    for (const amount of [1, 3.5, 12, 1000000]) {
      expect(blockDamage(amount, mat(MAT.diamond))).toBe(blockDamage(amount, mat(MAT.obsidian)));
    }
    expect(hitsToBreak(3.5, mat(MAT.diamond))).toBe(4 * hitsToBreak(3.5, mat(MAT.obsidian)));
    expect(hitsToBreak(1000000, mat(MAT.diamond))).toBe(1);
  });

  for (const seed of [0,3,43]) for (const mounted of [false, true]) it('walks out with both gate and floor breached ' + (mounted ? 'while piloted: ' : 'when lured: ') + seed, () => {
    const m = new Mountains(new RunRandom(seed).fork('mountains'), CX, CZ, SURFACE_Y, WORLD_SIZE);
    const castle = createDesertCastle(seed, CX, CZ);
    // Exercise the real procedural reader, chunk cache and edit journal with this structure installed.
    const structures: { at(x: number, d: number, z: number, g: number): number }[] = m.biomes.structures;
    if (!m.biomes.structures.some(s => s.x0 === castle.structure.x0 && s.z0 === castle.structure.z0)) structures.push(castle.structure);
    const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz); w.terrain = m;
    for (const c of castle.chests) w.set(c.x,SURFACE_Y+c.d,c.z,MAT.chest);
    const fall = new SandFall();
    w.onChange = (x, y, z) => fall.changed(w, x, y, z);
    const ground = (x: number, z: number) => SURFACE_Y + m.height(Math.floor(x), Math.floor(z)) + 1;
    const worm = new SandWorm({ random: () => 0.25, crack: () => {}, ground,
      excavatesLandmarks: true, isSand: (x, y, z) => w.get(x, y, z) === MAT.sand,
      burrow: (x, y, z) => {
        const material=w.get(x,y,z);
        if (m.deepAt(x,z) && material!==AIR && !sheltersDesertChest(w,SURFACE_Y,x,y,z,material)) fall.remove(x,y,z);
      },
    }, BX, BZ);
    const bx = castle.gate.x, z = castle.gate.z - (mounted ? 45 : 3), y = SURFACE_Y + castle.gate.d;
    const body: WormBody = { x: bx, y: ground(bx, z), z, vx: 0, vy: 0, vz: 0, h: 1.8, hw: .3, onGround: true };
    const wall = () => w.get(bx, y, castle.gate.z);
    expect(wall()).toBe(MAT.diamond);
    const step = () => { worm.update(1 / 60, body, true); fall.step(w); };
    for (let k = 0; k < 3600 && worm.state !== 'cruise'; k++) step();
    expect(worm.state).toBe('cruise');
    if (mounted) {
      const h = worm.segments[0]; Object.assign(body, { x: h.x, y: h.top, z: h.z, onGround: false });
      expect(worm.support(body, false)).toBe('mounted');
      for (let i = 0; i < WORM.tamePower / 100; i++) worm.intention(h.x, h.top - 1, h.z, true, 100);
      expect(worm.seated).toBe(true);
      let riderSamples = 0;
      for (let k = 0; k < 1800 && worm.head.z < castle.gate.z+20; k++) {
        worm.steer(0, 1); step(); worm.carry(body, 1/60);
        if (body.z > castle.gate.z - 1 && body.z < castle.gate.z + 8) {
          expect(boxHits((x,y,z)=>w.solid(x,y,z),body.x,body.y + .01,body.z,body.hw,body.h-.01), 'mounted clearance').toBe(false);
          riderSamples++;
        }
      }
      expect(riderSamples).toBeGreaterThan(45);
    }
    for (let k = 0; k < 240 && fall.pending; k++) fall.step(w);
    expect(wall()).toBe(AIR);
    expect(w.get(bx,y+1,castle.gate.z)).toBe(AIR);
    expect(fall.lastMoved).toBeLessThanOrEqual(SAND_FALL_BUDGET);
    const gz=castle.gate.z;
    // The floor is really gone, not an imaginary door opening in flat collision.
    expect(w.get(bx,y-1,gz)).toBe(AIR);
    const freshTerrain=new Mountains(new RunRandom(seed).fork('mountains'),CX,CZ,SURFACE_Y,WORLD_SIZE);
    const freshStructures:{at(x:number,d:number,z:number,g:number):number}[]=freshTerrain.biomes.structures;
    freshStructures.push(castle.structure);
    const replay=new VoxelWorld(WORLD_SIZE.sx,WORLD_SIZE.sy,WORLD_SIZE.sz); replay.terrain=freshTerrain;
    expect(restoreWorld(replay,captureWorld({w,floors:[],stories:[],terrain:m})).ok).toBe(true);
    for(const dy of [-1,0,1]) expect(replay.get(bx,y+dy,gz)).toBe(AIR);

    // Search only for candidate waypoints in the actual replayed voxel field. Each
    // edge is then walked/jumped physically by Player.update, without teleporting.
    const solid=(x:number,y:number,z:number)=>replay.solid(x,y,z);
    type Point={x:number;y:number;z:number};
    const clear=(q:Point)=>!boxHits(solid,q.x+.5,q.y,q.z+.5,.3,1.8);
    const reachable=(q:Point)=>solid(q.x,q.y-1,q.z)&&clear(q);
    const start={x:bx+11,y:ground(bx+11,gz-9),z:gz-9};
    expect(reachable(start)).toBe(true);
    const key=(q:Point)=>[q.x,q.y,q.z].join(':');
    const came=new Map<string,Point|null>([[key(start),null]]);
    const queue=[start];
    const pins=castle.chests.filter(c=>c.id.includes('gallery'));
    const seesChest=(q:Point)=>{
      for(const c of pins){
        const y=SURFACE_Y+c.d, ox=q.x+.5, oy=q.y+1.62, oz=q.z+.5;
        if(Math.hypot(c.x+.5-ox,y+.5-oy,c.z+.5-oz)>2.0) continue;
        const hit=raycastVoxels(solid,ox,oy,oz,c.x+.5-ox,y+.5-oy,c.z+.5-oz,2);
        if(hit?.x===c.x && hit.y===y && hit.z===c.z && replay.get(c.x,y,c.z)===MAT.chest) return c.id;
      }
    };
    let target:Point|undefined;
    for(let i=0;i<queue.length;i++){
      const q=queue[i]; if(seesChest(q)) {target=q;break;}
      for(const [dx,dz] of [[0,1],[-1,0],[1,0],[0,-1]]) for(const dy of [0,1,-1]){
        const to={x:q.x+dx,y:q.y+dy,z:q.z+dz};
        if(to.x<castle.structure.x0 || to.x>castle.structure.x1 ||
          to.z<gz-12 || to.z>castle.structure.z1 || to.y<y-12 || to.y>y+12) continue;
        if(came.has(key(to))||!reachable(to)) continue;
        if(dy===1&&!clear({...q,y:q.y+1}) || dy===-1&&!clear({...to,y:q.y})) continue;
        came.set(key(to),q); queue.push(to);
      }
    }
    expect(target,`${mounted?'Ridden':'Lured'} breach reachable chest from dunes (${queue.length} cells)`).toBeDefined();
    const path:Point[]=[];
    for(let q:Point|null=target!;q;q=came.get(key(q))!) path.push(q);
    path.reverse();
    const p=new Player(), move={x:0,y:0};
    let jump=false, jumps=0, deepest=Infinity;
    const input={hit:(s:string)=>jump&&s==='jump',held:()=>false,move,lookDX:0,lookDY:0,sensitivity:1} as unknown as Input;
    p.spawnAt(start.x+.5,start.y,start.z+.5);
    const tick=()=>{
      p.update(1/120,input,BASE_STATS,solid,{jump:v=>{jumps++;return v;},land:()=>{},bump:()=>0});
      jump=false; deepest=Math.min(deepest,p.body.y);
    };
    for(let k=0;k<8;k++)tick();
    const walk=(to:Point)=>{
      // Analog control brakes over a voxel centre. Jump in place to get the
      // lower half over a one-block riser before applying forward movement.
      if(to.y>p.body.y+.5){jump=true;for(let k=0;k<22;k++)tick();}
      for(let k=0;k<240;k++){
        const dx=to.x+.5-p.body.x,dz=to.z+.5-p.body.z;
        if(Math.hypot(dx,dz)<.10&&p.body.onGround&&Math.abs(to.y-p.body.y)<.05) break;
        move.x=Math.max(-1,Math.min(1,dx*3));
        move.y=Math.max(-1,Math.min(1,-dz*3)); tick();
      }
      move.x=move.y=0; for(let k=0;k<12;k++)tick();
      expect(Math.hypot(to.x+.5-p.body.x,to.z+.5-p.body.z),JSON.stringify({to,body:p.body})).toBeLessThan(.18);
      expect(p.body.y).toBeCloseTo(to.y);
    };
    for(const q of path.slice(1))walk(q);
    expect(p.body.z).toBeGreaterThan(gz+12);
    expect(p.body.y).toBeGreaterThanOrEqual(SURFACE_Y+castle.landing.d);
    expect(seesChest({x:Math.floor(p.body.x),y:p.body.y,z:Math.floor(p.body.z)})).toBeTruthy();
    for(const q of path.slice(0,-1).reverse())walk(q);
    expect(p.body.z).toBeLessThan(gz-6);
    expect(p.flying||p.crouching).toBe(false);
    expect(deepest).toBeLessThan(y-1);
    expect(jumps).toBeGreaterThan(0);

  });

  it('keeps a traversable single-file chest stair after the deepest legal trench and a save/load', () => {
    const plan=createDesertCastle(3,CX,CZ), c=plan.chests[11];
    const make=()=>{
      const terrain=new Mountains(new RunRandom(3).fork('mountains'),CX,CZ,SURFACE_Y,WORLD_SIZE);
      const structures:{at(x:number,d:number,z:number,g:number):number}[]=terrain.biomes.structures;
      structures.push(plan.structure);
      const w=new VoxelWorld(WORLD_SIZE.sx,WORLD_SIZE.sy,WORLD_SIZE.sz); w.terrain=terrain; return w;
    };
    const w=make(), fall=new SandFall(), top=SURFACE_Y+c.d;
    w.set(c.x,top,c.z,MAT.chest);
    // Stress the full belly, not its shallower sides, over every cell near this reward.
    for(let dz=-2;dz<=2;dz++) for(let dx=-2;dx<=13;dx++) {
      let x=c.x+dx,z=c.z+dz, low=SURFACE_Y+w.terrain!.height(x,z)-WORM.burrowDepth;
      for(let y=low;y<=top+2;y++) {
        const material=w.get(x,y,z);
        if(material!==AIR && !sheltersDesertChest(w,SURFACE_Y,x,y,z,material)) fall.remove(x,y,z);
      }
    }
    for(let i=0;i<100 && fall.pending;i++) fall.step(w);
    const assertRoute=(r:VoxelWorld)=>{
      expect(r.get(c.x,top,c.z)).toBe(MAT.chest);
      const standing:number[]=[];
      for(let dx=1;dx<=12;dx++){
        const x=c.x+dx; let feet=top+3;
        while(feet>top-16 && r.get(x,feet-1,c.z)===AIR) feet--;
        expect(r.get(x,feet,c.z)).toBe(AIR); expect(r.get(x,feet+1,c.z)).toBe(AIR);
        standing.push(feet);
      }
      expect(standing[0]).toBe(top);
      expect(standing[11]).toBeLessThanOrEqual(top-5);
      // The same traversable steps provide a way out as well as a way to the lock.
      expect(standing.every((y,i)=>i===0||Math.abs(y-standing[i-1])<=1)).toBe(true);
      expect(r.get(c.x+1,top,c.z)).toBe(AIR); // unobstructed, adjacent interaction
      expect(r.get(c.x+1,top-1,c.z+1)).toBe(AIR); // neighbouring wall/floor was not shielded
    };
    assertRoute(w);
    const r=make(); expect(restoreWorld(r,captureWorld({w,floors:[],stories:[],terrain:w.terrain})).ok).toBe(true);
    assertRoute(r);
    r.set(c.x,top,c.z,MAT.chestopen);
    expect(sheltersDesertChest(r,SURFACE_Y,c.x+1,top-1,c.z,MAT.diamond)).toBe(true);
    r.set(c.x+1,top-1,c.z,AIR); expect(r.get(c.x+1,top-1,c.z)).toBe(AIR);
  });

  it('restores settled sand as world material and resumes an interrupted collapse', () => {
    const make = () => {
      const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz);
      w.terrain = new Mountains(new RunRandom(3).fork('mountains'), CX, CZ, SURFACE_Y, WORLD_SIZE);
      return w;
    };
    const x = BX, z = BZ, w = make(), top = SURFACE_Y + w.terrain!.height(x, z);
    w.set(x, top - 1, z, AIR); // before the next physics step
    w.set(x + 1, top + 8, z, MAT.sand); // placed, never undermined
    const capture = (v: VoxelWorld) => captureWorld({ w: v, floors: [], stories: [], terrain: v.terrain });
    const data = capture(w), replay = make(), queue = new SandFall();
    expect(restoreWorld(replay, data).ok).toBe(true);
    queue.wakeRestored(data.terrain);
    for (let i = 0; i < 10 && queue.pending; i++) queue.step(replay);
    const settled = make();
    expect(restoreWorld(settled, capture(replay)).ok).toBe(true);
    expect(settled.get(x, top, z)).toBe(AIR);
    expect(settled.get(x, top - 1, z)).toBe(MAT.sand);
    expect(settled.get(x + 1, top + 8, z)).toBe(MAT.sand);
  });

  it('never disintegrates a closed or opened chest, but cuts every terrain tier and the sand above a destroyed support settles', () => {
    const w = new VoxelWorld(16, 16, 16), fall = new SandFall();
    const materials = [MAT.chest, MAT.chestopen, MAT.dirt, MAT.stone, MAT.deepstone, MAT.obsidian, MAT.diamond];
    w.onChange = (x,y,z) => fall.changed(w,x,y,z);
    for (const [x, material] of materials.entries()) {
      w.set(x, 2, 1, MAT.stone); w.set(x, 3, 1, material); w.set(x, 4, 1, MAT.sand);
      fall.remove(x, 3, 1);
    }
    for (let k = 0; k < 20 && fall.pending; k++) fall.step(w, 2);
    for (const [x, material] of materials.entries()) {
      expect(w.get(x, 3, 1)).toBe(x < 2 ? material : MAT.sand);
      expect(w.get(x, 4, 1)).toBe(x < 2 ? MAT.sand : AIR);
    }
  });
});
