import type { Scene, Texture } from 'three';
import { Pickups } from '../entities/pickups';
import { DebrisSystem, type ImpactFn } from '../physics/debris';
import { CrackView, DebrisView } from '../render/debris-view';
import type { EgoCaveWorld } from './cave-world';

/** Native loose cubes and cracks, but never the dungeon's actors, debris or render resources. */
export class EgoBlockPlay {
  readonly debris:DebrisSystem;
  readonly pickups:Pickups;
  private readonly debrisView:DebrisView;
  private readonly cracks:CrackView;
  constructor(readonly world:EgoCaveWorld,scene:Scene,atlas:Texture,onImpact:ImpactFn,capacity=96){
    this.debris=new DebrisSystem(capacity,(x,y,z)=>world.solid(x,y,z),onImpact);
    this.pickups=new Pickups(scene);
    this.debrisView=new DebrisView(scene,atlas,capacity);
    this.cracks=new CrackView(scene);
  }

  update(dt:number){
    this.debris.update(dt);
    this.pickups.update(dt,(x,y,z)=>this.world.solid(x,y,z));
  }

  draw(){
    this.debrisView.update(this.debris);
    this.cracks.update(this.world);
  }

  dispose(){
    this.pickups.dispose();
    this.debrisView.dispose();
    this.cracks.dispose();
  }
}
