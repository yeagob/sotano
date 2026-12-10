// Adapter from the bounded cave roster to the game's real projection system.
// A Game host must supply an isolated Enemies instance and its own actor registry.
import { ENEMY_BY_ID } from '../content/enemies';
import { hash3 } from '../core/rng';
import { birthHp, type Enemy } from '../enemies/types';
import type { Enemies } from '../entities/enemies';
import { egoCaveSafe } from '../world/ego-cave';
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
  playerId():number;
  nextId():number;
  register(enemy:Enemy):void;
  unregister(id:number):void;
}
const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
export function nativeCaveProjections(host:NativeCaveProjectionHost):CaveActorAdapter<Enemy> {
  return {
    spawn(spec:CaveSpawn,saved:ProjectionSnapshot|undefined) {
      const idx=Math.min(EGO_CAVE_PROJECTION_KINDS.length-1,Math.floor(hash3(host.seed,spec.chunk,spec.slot,881)*EGO_CAVE_PROJECTION_KINDS.length));
      const def=ENEMY_BY_ID.get(EGO_CAVE_PROJECTION_KINDS[idx]);if(!def)return null;
      const p=spec.position;
      // A malformed save never teleports actors out of the walkable cave or heals
      // their damage. A native snapshot belongs to exactly this deterministic slot.
      const hasPos=saved&&finite(saved.x)&&finite(saved.y)&&finite(saved.z)&&saved.z>=0&&saved.z<1024&&egoCaveSafe(host.seed,saved.x,saved.z);
      const x=hasPos?Number(saved!.x):p.x, y=hasPos?Number(saved!.y):p.y, z=hasPos?Number(saved!.z):p.z;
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
