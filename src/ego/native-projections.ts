// Adapter from the bounded cave roster to the game's real projection system.
// A Game host must supply an isolated Enemies instance and its own actor registry.
import { ENEMY_BY_ID } from '../content/enemies';
import { hash3 } from '../core/rng';
import { birthHp, type Enemy, type EnemyDef } from '../enemies/types';
import type { Enemies } from '../entities/enemies';
import { egoCaveSafe, type CavePoint } from '../world/ego-cave';
import { boxHits } from '../physics/voxel-collide';
import { egoProjectionLayout } from './projection-layout';
import { createEgoSteering, type EgoSteer } from './native-steering';
import type { CaveActorAdapter, CaveSpawn, ProjectionSnapshot } from './realm-runtime';

// Deep projection definitions, never bosses/presences or summoned child definitions.
export const EGO_CAVE_PROJECTION_KINDS=['doubt','rumination','gloom','numbness','isolation','second-guessing','paralysis','undertow'] as const;

/** Use every deep-cave projection before repeating one. Seeded separately
 * from the fixed cave slots, so this never changes their saved identities. */
export function egoSummonKind(seed:number,ordinal:number):typeof EGO_CAVE_PROJECTION_KINDS[number] {
  const order=[...EGO_CAVE_PROJECTION_KINDS];
  for(let i=order.length-1;i>0;i--){
    const j=Math.min(i,Math.floor(hash3(seed,i,0,882)*(i+1)));
    [order[i],order[j]]=[order[j],order[i]];
  }
  const i=Math.max(0,Math.floor(ordinal));
  return order[(i+Math.floor(i/order.length))%order.length];
}
export interface NativeCaveProjectionHost {
  readonly enemies:Enemies;
  readonly seed:number;
  /** All active cave actors and player must share this realm-local area id for native target rules. */
  readonly room:number;
  solid?(x:number,y:number,z:number):boolean;
  playerId():number;
  nextId():number;
  register(enemy:Enemy):void;
  unregister(id:number):void;
}
const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
/** Keep lower-floor behavior exactly as authored; the cave-only emitters take
 * up firing positions instead of rooting to their randomly distributed spawn. */
export function caveProjectionDefinition(def:EnemyDef,steer?:EgoSteer):EnemyDef {
  const preferred=def.id==='gloom'?9:def.id==='paralysis'?5.8:def.id==='isolation'?6.5:0;
  const walkLoop=def.id==='rumination';
  if(!preferred&&!walkLoop)return def;
  return {...def,speed:walkLoop?def.speed:Math.max(def.speed,1.1),behaviour:{
    ...def.behaviour,
    update(e,ctx){
      def.behaviour.update(e,ctx);
      // This native ground loop phases through ordinary dungeon walls. In
      // the isolated cave, ghost movement also phases through the *floor*.
      if(walkLoop)e.ghost=false;
      // Preserve cinematic navigation, not positional steering through an active tell.
      if ((def.id==='isolation' && e.state==='ice-tell') || (walkLoop && e.pulse > 0.3)
        || (def.id==='gloom' && e.pulse > 0.35)) return;
      const target=ctx.target(e);
      if(!target||ctx.dist(e,target)<=(walkLoop ? .4 : preferred))return;
      const [x,z]=steer?.(e,target)??ctx.toward(e,target);
      e.wishX=x*(walkLoop ? .9 : 1);e.wishZ=z*(walkLoop ? .9 : 1);
    },
  }};
}

export function nativeCaveProjections(host:NativeCaveProjectionHost):CaveActorAdapter<Enemy> {
  const layout=new Map<number,readonly CavePoint[]>();
  const steer=createEgoSteering(host.seed,host.solid);
  const definitions=new Map<string,EnemyDef>();
  const occupied=(p:CavePoint)=>host.enemies.list.some(e=>e.alive&&Math.hypot(p.x-e.body.x,p.z-e.body.z)<1.2);
  const viable=(p:CavePoint,def:EnemyDef,needsFoot:boolean)=>{
    if(!egoCaveSafe(host.seed,p.x,p.z))return false;
    const solid=host.solid;
    return !solid||(!boxHits(solid,p.x,p.y,p.z,def.size[0],def.size[1])&&(!needsFoot||solid(Math.floor(p.x),Math.floor(p.y-0.01),Math.floor(p.z))));
  };

  return {
    spawn(spec:CaveSpawn,saved:ProjectionSnapshot|undefined) {
      const idx=Math.min(EGO_CAVE_PROJECTION_KINDS.length-1,Math.floor(hash3(host.seed,spec.chunk,spec.slot,881)*EGO_CAVE_PROJECTION_KINDS.length));
      const id=EGO_CAVE_PROJECTION_KINDS[idx];
      let def=definitions.get(id);
      if(!def){
        const original=ENEMY_BY_ID.get(id);if(!original)return null;
        def=caveProjectionDefinition(original,steer);definitions.set(id,def);
      }
      let points=layout.get(spec.chunk);
      if(!points){points=egoProjectionLayout(host.seed,spec.chunk);layout.set(spec.chunk,points);}
      const p=points[spec.slot]??spec.position;
      // Preserve actual saved position and health of this deterministic slot.
      // Only a displaced point (e.g. a block placed over it) uses a fresh seat.
      const savedPos=saved&&finite(saved.x)&&finite(saved.y)&&finite(saved.z)&&saved.z>=0&&saved.z<1024
        ? {x:saved.x,y:saved.y,z:saved.z}:null;
      let at=savedPos&&viable(savedPos,def,false)?savedPos:p;
      if(!viable(at,def,at!==savedPos)||(at!==savedPos&&occupied(at))){
        const seats=[spec.position,...points.slice(spec.slot+1),...points.slice(0,spec.slot)];
        const open=seats.find(s=>viable(s,def!,true)&&!occupied(s));
        if(!open)return null;
        at=open;
      }
      const {x,y,z}=at;
      const e=host.enemies.spawn(def,host.nextId(),host.room,x,y,z,birthHp(def),def.speed,def.contactDamage,new Set(['ego-projection']));
      if(saved&&finite(saved.hp)) e.hp=Math.max(.001,Math.min(e.maxHp,saved.hp));
      if(saved&&finite(saved.face)) e.face=saved.face;
      e.targetId=host.playerId(); e.retarget=0;
      host.register(e);return e;
    },
    alive:e=>e.alive,
    snapshot:e=>({x:e.body.x,y:e.body.y,z:e.body.z,hp:e.hp,face:e.face??0}),
    despawn:e=>{
      // dissolve() does not invoke kill/died or generate loot. Since this Enemies
      // set belongs only to the cave it is safe to remove its inactive list entry.
      host.enemies.dissolve(e);host.unregister(e.id);
      const i=host.enemies.list.indexOf(e);if(i>=0)host.enemies.list.splice(i,1);
    },
  };
}
