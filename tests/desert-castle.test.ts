import { describe, expect, it } from 'vitest';
import { AIR, MAT, mat } from '../src/content/materials';
import { blockDamage, hitsToBreak } from '../src/core/damage';
import { captureWorld, restoreWorld } from '../src/save/run-world';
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
    const { structure: s, chests, entrance, gate } = createDesertCastle(seed, CX, CZ);
    expect(chests).toHaveLength(12);
    expect(new Set(chests.map(p => p.id)).size).toBe(12);
    expect(new Set(chests.map(p => p.keys))).toEqual(new Set([1, 2, 3]));
    const cells = new Set<string>(), todo = [[gate.x, gate.z]];
    expect(s.at(entrance.x, entrance.d, entrance.z, 3)).toBe(AIR);
    expect([0,1].map(h => s.at(gate.x,gate.d+h,gate.z,3))).toEqual([MAT.diamond,MAT.diamond]);
    // Walk inside the curtain only: no route may cheat by going round the outside.
    const left = BX + 10, north = BZ + 10, right = left + 55, south = north + 55;
    const cuts = (x:number,d:number,z:number) => x===gate.x && z===gate.z && (d===gate.d || d===gate.d+1);
    const accessible = (x:number,d:number,z:number) => cuts(x,d,z) || (s.at(x,d,z,3) === AIR && !chests.some(c=>c.x===x && c.z===z && c.d===d));
    while (todo.length) {
      const [x, z] = todo.pop()!, id = x + ',' + z;
      if (x < left || x > right || z < north || z > south || cells.has(id)) continue;
      if ([0, 1].some(h => !accessible(x, entrance.d + h, z))) continue;
      if (s.at(x, entrance.d - 1, z, 3) !== MAT.diamond) continue;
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
    const {structure:s,gate}=createDesertCastle(9,CX,CZ), floor=gate.d-1;
    const at=(u:number,h:number,v:number)=>s.at(BX+10+u,floor+h,BZ+10+v,3);
    const solid=(m:number)=>m!==AIR && m!==-1;
    for(let v=0;v<=55;v++) for(let u=0;u<=55;u++){
      let roof=false;
      for(let h=8;h<=18;h++) if(solid(at(u,h,v))){roof=true; break;}
      expect(roof).toBe(true);
      if(u===0 || u===55 || v===0 || v===55)
        for(let h=1;h<=10;h++) expect(solid(at(u,h,v))).toBe(true);
    }
    expect(at(27,48,31)).toBe(MAT.diamond);
    for(const u of [1,54]) for(const v of [1,54]) expect(at(u,34,v)).toBe(MAT.diamond);
    expect(at(7,5,0)).toBe(MAT.meteorglass);
    expect(at(7,5,1)).toBe(MAT.diamond); // no crawl-through or glass-only shortcut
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

  for (const mounted of [false, true]) it('physically breaches the sealed portcullis ' + (mounted ? 'while piloted' : 'when lured'), () => {
    const m = new Mountains(new RunRandom(3).fork('mountains'), CX, CZ, SURFACE_Y, WORLD_SIZE);
    const castle = createDesertCastle(3, CX, CZ);
    // Exercise the real procedural reader, chunk cache and edit journal with this structure installed.
    const structures: { at(x: number, d: number, z: number, g: number): number }[] = m.biomes.structures;
    if (!m.biomes.structures.some(s => s.x0 === castle.structure.x0 && s.z0 === castle.structure.z0)) structures.push(castle.structure);
    const w = new VoxelWorld(WORLD_SIZE.sx, WORLD_SIZE.sy, WORLD_SIZE.sz); w.terrain = m;
    const fall = new SandFall();
    w.onChange = (x, y, z) => fall.changed(w, x, y, z);
    const ground = (x: number, z: number) => SURFACE_Y + m.height(Math.floor(x), Math.floor(z)) + 1;
    const worm = new SandWorm({ random: () => 0.25, crack: () => {}, ground,
      excavatesLandmarks: true, isSand: (x, y, z) => w.get(x, y, z) === MAT.sand,
      burrow: (x, y, z) => { if (m.deepAt(x, z) && w.get(x, y, z) !== AIR) fall.remove(x, y, z); },
    }, BX, BZ);
    const bx = castle.gate.x, z = castle.gate.z - (mounted ? 45 : 6), y = SURFACE_Y + castle.gate.d;
    const body: WormBody = { x: bx, y: ground(bx, z), z, vx: 0, vy: 0, vz: 0, h: 1.8, hw: .3, onGround: true };
    const wall = () => w.get(bx, y, castle.gate.z);
    expect(wall()).toBe(MAT.diamond);
    const step = () => { worm.update(1 / 60, body, true); fall.step(w); };
    for (let k = 0; k < 3600 && worm.state !== 'cruise'; k++) step();
    expect(worm.state).toBe('cruise');
    if (mounted) {
      const h = worm.segments[0]; Object.assign(body, { x: h.x, y: h.top, z: h.z, onGround: false });
      expect(worm.support(body, false)).toBe('mounted');
      for (let i = 0; i < WORM.tameHits; i++) worm.intention(h.x, h.top - 1, h.z, true);
      expect(worm.seated).toBe(true);
      for (let k = 0; k < 1800 && (wall() === MAT.diamond || w.get(bx,y+1,castle.gate.z) === MAT.diamond); k++) { worm.steer(0, 1); step(); }
    }
    for (let k = 0; k < 240 && fall.pending; k++) fall.step(w);
    expect(wall()).toBe(AIR);
    expect(w.get(bx,y+1,castle.gate.z)).toBe(AIR);
    expect(fall.lastMoved).toBeLessThanOrEqual(SAND_FALL_BUDGET);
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
