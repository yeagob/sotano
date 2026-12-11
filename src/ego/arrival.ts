import * as THREE from 'three';
import { pal } from '../content/palette';
import { EgoArrivalClock, type ArrivalCue } from './arrival-plan';
import { EgoCaveAssembly } from './cave-assembly';
import { EgoArrivalSound } from './arrival-audio';
import type { CollapsePoint } from './collapse-plan';

export interface EgoArrivalOptions {
  scene: THREE.Object3D;
  /** Already-streamed actual-cave geometry. This class never generates a chunk or changes cave occupancy. */
  terrain: THREE.Object3D;
  seed?:number;
  entry: CollapsePoint;
  lowDetail?:boolean;
  reducedMotion?:boolean;
  onReveal:()=>void;
  onGround:()=>void;
  playSound?:(cue:ArrivalCue)=>void;
}
const voidColor=new THREE.Color(pal('ink.void'));

/** Post-collapse only. A fold in the air curves around the player in the same fixed space as the cave, not a starfield.
 * The revealed mesh really is the live cave renderer. Its original materials are restored at the end. */
export class EgoArrival {
  readonly clock:EgoArrivalClock;
  readonly root=new THREE.Group();
  private readonly time={value:0};
  private readonly rim={value:1};
  private readonly exit:{value:THREE.Vector3};
  private readonly reduced:{value:number};
  private readonly assembly:EgoCaveAssembly;
  private readonly veil:THREE.Mesh<THREE.SphereGeometry,THREE.ShaderMaterial>;
  private readonly sound=new EgoArrivalSound();
  private readonly previousVisible:boolean;
  private disposed=false;
  revealed=false;

  constructor(private readonly options:EgoArrivalOptions){
    const { entry,scene,terrain }=options;
    const quiet=!!options.reducedMotion;
    this.previousVisible=terrain.visible;
    this.exit={value:new THREE.Vector3(entry.x,entry.y,entry.z)};
    this.reduced={value:quiet?1:0};
    this.root.name='Ego: between the chamber and the cave';
    this.veil=new THREE.Mesh(new THREE.SphereGeometry(49,options.lowDetail?14:22,options.lowDetail?10:16), new THREE.ShaderMaterial({
      depthWrite:false, depthTest:false, side:THREE.BackSide,
      uniforms:{ passage:this.time, rim:this.rim, quiet:this.reduced, dark:{value:voidColor},
        cool:{value:new THREE.Color(pal('el.water.surface'))},warm:{value:new THREE.Color(pal('el.lava.hot'))},
        pearl:{value:new THREE.Color(pal('cold.rim'))}, shift:{value:((options.seed??0)&15)*.15} },
      vertexShader:`
        varying vec3 vSlope;
        void main(){vSlope=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `,
      fragmentShader:`
        varying vec3 vSlope;
        uniform vec3 dark,cool,warm,pearl; uniform float passage,rim,quiet,shift;
        void main(){
          vec3 n=normalize(vSlope);
          float broad=sin(1.7*n.x+2.9*n.z+shift);
          float wander=(1.0-quiet)*passage;
          float y=n.y + .22*broad + .18*sin(2.4*n.z-.34*wander);
          float a=.5+.5*sin(18.0*y+2.0*broad+4.0*n.z-3.2*wander);
          float b=.5+.5*sin(9.0*y-3.7*n.z-1.6*wander);
          float pulse=pow(a,2.8)*.72 + pow(b,2.4)*.36;
          float grain=.8+.20*sin(8.0*n.x-7.5*n.z+13.0*n.y);
          float light=smoothstep(.04,.57,passage)*rim;
          light*=mix(1.0,.62,quiet);
          vec3 dye=mix(mix(cool,warm,smoothstep(-.40,.32,broad-n.y*.62)),pearl,.18);
          gl_FragColor=vec4(dark+dye*pulse*grain*light*.135,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.veil.position.copy(this.exit.value);this.veil.renderOrder=-500;this.veil.frustumCulled=false;
    this.root.add(this.veil);scene.add(this.root);terrain.visible=false;
    this.assembly=new EgoCaveAssembly(terrain,entry,this.time,this.reduced,!!options.lowDetail);
    this.clock=new EgoArrivalClock(quiet,()=>{
      this.revealed=true;terrain.visible=true;options.onReveal();
    },options.onGround,options.playSound??(cue=>this.sound.play(cue)),()=>this.dispose());
  }

  get footY(){return this.options.entry.y+this.clock.frame.offset;}
  get grounded(){return this.clock.frame.grounded;}
  update(dt:number){
    if(this.disposed)return;
    this.clock.update(dt);
    if(this.disposed)return;
    const f=this.clock.frame;
    this.time.value=f.score;this.rim.value=f.void;
    // At reveal the cave still sits mostly in shadow; the surrounding void need not linger once the safe pad is whole.
    this.veil.visible=f.void>.001;
  }
  dispose(){
    if(this.disposed)return;this.disposed=true;this.clock.dispose();
    this.assembly.dispose();
    this.options.terrain.visible=this.revealed||this.previousVisible;
    this.root.removeFromParent();this.veil.geometry.dispose();this.veil.material.dispose();this.sound.dispose();
  }
}
