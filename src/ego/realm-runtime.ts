// The unconnected runtime of the tenth-floor realm.  It owns no Game globals:
// the live Game supplies the native projection/physics adapter and decides when
// to install and release this isolated realm.
import * as THREE from 'three';
import { AIR, MAT } from '../content/materials';
import { EL_LAVA, SOURCE, elemByte } from '../content/elements';
import { egoCaveCell, egoCaveChunk, egoCaveSafe, egoCaveWindow, EGO_CAVE_CHUNKS, EGO_CAVE_FOG, EGO_CAVE_LANDMARKS, EGO_CAVE_PITCH, type CavePoint } from '../world/ego-cave';
import { EgoCaveView } from '../render/ego-cave-view';

/** Stable cave actor identity; no collisions with dungeon room IDs. */
export interface CaveSpawn { readonly chunk:number; readonly slot:number; readonly key:string; readonly position:CavePoint }
/** An opaque snapshot belongs to the caller's native enemy serializer. */
export type ProjectionSnapshot = Readonly<Record<string, unknown>>;
export interface CaveRosterSave { readonly version:1; readonly slots:Readonly<Record<string, 'dead' | ProjectionSnapshot>> }
export interface CaveActorAdapter<Handle> {
  /** Spawns one real hostile projection already aggroed toward player. Null means retry later. */
  spawn(spec:CaveSpawn, saved:ProjectionSnapshot | undefined):Handle | null;
  alive(actor:Handle):boolean;
  /** Serialize native position, current hp/state, etc. without causing death/loot. */
  snapshot(actor:Handle):ProjectionSnapshot;
  /** Despawn without invoking death, rewards, allied conversion or ordinary room completion. */
  despawn(actor:Handle):void;
}
export interface CaveViewAdapter { update(z:number):void; dispose():void; readonly group:THREE.Object3D }
export interface CaveRuntimeOptions<Handle> {
  readonly seed:number; readonly scene:THREE.Object3D; readonly actors:CaveActorAdapter<Handle>;
  /** Actual created actors per frame. Prewarm the two chunks ahead without a frame-long burst. */
  readonly spawnBudget?:number; readonly saved?:CaveRosterSave;
  /** Test seam only: production uses the original voxel/texture renderer. */
  readonly view?:CaveViewAdapter;
}
const own=(x:object,k:string)=>Object.prototype.hasOwnProperty.call(x,k);
function clampChunk(z:number) { return Math.min(EGO_CAVE_CHUNKS-1,Math.max(0,Math.floor(z/EGO_CAVE_PITCH))); }
function isRecord(v:unknown):v is Record<string,unknown> {return typeof v==='object' && v!==null && !Array.isArray(v);}

/** Managed serializable roster. Max 4 chunks × 20 while progressing normally. */
export class EgoRealmRuntime<Handle> {
  readonly view:CaveViewAdapter;
  readonly entry=EGO_CAVE_LANDMARKS.entry;
  readonly platform=EGO_CAVE_LANDMARKS.platform;
  readonly face=EGO_CAVE_LANDMARKS.face;
  readonly fog=EGO_CAVE_FOG;
  private readonly live=new Map<string,Handle>();
  private readonly states=new Map<string,'dead'|ProjectionSnapshot>();
  private readonly specs=new Map<string,CaveSpawn>();
  private readonly budget:number;
  private ended=false;
  constructor(private readonly options:CaveRuntimeOptions<Handle>) {
    this.view=options.view ?? new EgoCaveView(options.seed);
    this.budget=Math.max(1,Math.min(20,Math.floor(options.spawnBudget??4)));
    const slots=options.saved?.version===1 && isRecord(options.saved.slots) ? options.saved.slots : {};
    for (const [k,v] of Object.entries(slots)) {
      if(!/^([0-9]|[12][0-9]|3[01]):([0-9]|1[0-9])$/.test(k))continue;
      if(v==='dead' || isRecord(v))this.states.set(k,v);
    }
    options.scene.add(this.view.group);
  }
  /** Must be called after native damage/death handling, each active gameplay frame. */
  update(z:number):void {
    if(this.ended || !Number.isFinite(z))return;
    const window=egoCaveWindow(z), active=new Set(window);
    this.view.update(z);
    // Do not run generic cave spawning in the boss chamber (chunk 31); the
    // SeparationEncounter exclusively maintains its local encounter roster.
    for(const [key,actor] of [...this.live]) {
      const spec=this.specs.get(key)!;
      const alive=this.options.actors.alive(actor);
      if(!alive || !active.has(spec.chunk) || spec.chunk===31) {
        this.states.set(key,alive?this.options.actors.snapshot(actor):'dead');
        this.options.actors.despawn(actor);this.live.delete(key);this.specs.delete(key);
      }
    }
    const here=clampChunk(z), order=[...window].filter(i=>i<31).sort((a,b)=>Math.abs(a-here)-Math.abs(b-here)||a-b);
    let left=this.budget;
    for(const chunk of order) {
      const points=egoCaveChunk(this.options.seed,chunk).spawns;
      for(let slot=0;slot<points.length && left>0;slot++) {
        const key=chunk+':'+slot, state=this.states.get(key);
        if(this.live.has(key)||state==='dead')continue;
        const spec:CaveSpawn={chunk,slot,key,position:points[slot]};
        const a=this.options.actors.spawn(spec,state);
        if(a!==null){this.live.set(key,a);this.specs.set(key,spec);left--;}
      }
      if(left<=0)break;
    }
  }
  /** Current life/death state. The Game owns validating and persisting this object. */
  snapshot():CaveRosterSave {
    const slots:Record<string,'dead'|ProjectionSnapshot>={};
    for(const [key,state] of this.states)slots[key]=state;
    for(const [key,actor] of this.live)slots[key]=this.options.actors.alive(actor)?this.options.actors.snapshot(actor):'dead';
    return {version:1,slots};
  }
  get activeKeys():readonly string[] {return [...this.live.keys()];}
  /** Instantly release renderer, actors and ownership; never change the departed dungeon. */
  dispose():void {
    if(this.ended)return;this.ended=true;
    for(const a of this.live.values())this.options.actors.despawn(a);
    this.live.clear();this.specs.clear();this.options.scene.remove(this.view.group);this.view.dispose();
  }
  /** Function suitable for Player.update and native enemy collision. */
  solid(x:number,y:number,z:number):boolean {
    if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))return true;
    const c=egoCaveCell(this.options.seed,Math.floor(x),Math.floor(y),Math.floor(z));
    return c!=='air'&&c!=='lava';
  }
  /** Value for the world adapter; lava is an element, not a blocking cube. */
  material(x:number,y:number,z:number):number {
    const c=egoCaveCell(this.options.seed,Math.floor(x),Math.floor(y),Math.floor(z));
    return c==='air'||c==='lava'?AIR:c==='ice'||c==='blueIce'?MAT.ice:MAT.obsidian;
  }
  element(x:number,y:number,z:number):number {
    return egoCaveCell(this.options.seed,Math.floor(x),Math.floor(y),Math.floor(z))==='lava'?elemByte(EL_LAVA,SOURCE):0;
  }
  /** Native enemy hazard/flow adapter should reject all cells with unsafe lava/rims. */
  unsafe(x:number,z:number):boolean {return !Number.isFinite(x)||!Number.isFinite(z)||!egoCaveSafe(this.options.seed,x,z);}
  /** Calls never mutate player's controls or state; installed only while in cave. */
  allowsIntention(polarity:'positive'|'negative'):boolean{return !this.ended && polarity==='negative';}
  allowsBomb():boolean{return false;}
}
// Deliberately testable utility for robust safe state validation by Game's decoder.
export function isCaveRosterSave(value:unknown):value is CaveRosterSave {
  return isRecord(value)&&value.version===1&&own(value,'slots')&&isRecord(value.slots)
    &&Object.entries(value.slots).every(([k,v])=>/^([0-9]|[12][0-9]|3[01]):([0-9]|1[0-9])$/.test(k)&&(v==='dead'||isRecord(v)));
}
