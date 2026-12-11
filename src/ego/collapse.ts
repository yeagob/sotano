import * as THREE from 'three';
import { pal } from '../content/palette';
import { moodOf } from '../render/room-light';
import { PLAYER_LIGHT_RADIUS, playerLightEnergy } from '../render/player-light';
import { ATLAS_COLS, ATLAS_ROWS } from '../content/tiles';
import { CollapseClock, collectCollapse, type CollapseRoom } from './collapse-plan';
import { CollapseSound } from './collapse-sound';

export { collapseBounds } from './collapse-plan';
export interface EgoCollapseOptions extends CollapseRoom {
  /** Snapshot existing torch pools, once per piece. Undefined means the classic lighting setting. */
  firelightAt?:(x:number,y:number,z:number)=>number;
  scene: THREE.Object3D; atlas: THREE.Texture; onRevealCave:()=>void;
}
/** One opaque draw, one static instance buffer, one changing time uniform. No per-frame matrices/voxel edits,
 * no projectiles or pickups, no forced camera tracking and no shared atlas disposal. */
export class EgoCollapse {
  readonly clock:CollapseClock;
  readonly root=new THREE.Group();
  readonly count:number;
  private readonly geom:THREE.InstancedBufferGeometry;
  private readonly material:THREE.ShaderMaterial;
  private readonly score=new CollapseSound();
  private disposed=false;
  constructor(opts:EgoCollapseOptions){
    this.root.name='Ego: the vessel unthreads';
    const pieces=collectCollapse(opts),count=this.count=pieces.length;
    const offsets=new Float32Array(count*3),data=new Float32Array(count*4),life=new Float32Array(count),fire=new Float32Array(count);
    for(let i=0;i<count;i++){
      const p=pieces[i];fire[i]=opts.firelightAt?.(p.x,p.y,p.z)??0;life[i]=p.life;offsets.set([p.x,p.y,p.z],i*3);data.set([p.material,p.delay,p.spin,p.width],i*4);
    }
    const box=new THREE.BoxGeometry(),g=this.geom=new THREE.InstancedBufferGeometry();
    g.setIndex(box.index);for(const [key,value] of Object.entries(box.attributes))g.setAttribute(key,value);
    g.setAttribute('center',new THREE.InstancedBufferAttribute(offsets,3));
    g.setAttribute('fire',new THREE.InstancedBufferAttribute(fire,1));
    g.setAttribute('lifetime',new THREE.InstancedBufferAttribute(life,1));
    g.setAttribute('grain',new THREE.InstancedBufferAttribute(data,4));g.instanceCount=count;
    const mood=moodOf(9);
    this.material=new THREE.ShaderMaterial({
      uniforms:{
        ambient:{value:opts.firelightAt?mood.ambient:1}, torchHue:{value:new THREE.Color(pal(mood.fire))},
        nearEnergy:{value:opts.firelightAt?playerLightEnergy(opts.firelightAt(opts.origin.x,opts.origin.y+1,opts.origin.z)):0},
        atlas:{value:opts.atlas},clock:{value:0},calm:{value:opts.reducedMotion?1:0},
        foot:{value:new THREE.Vector3(opts.origin.x,opts.origin.y,opts.origin.z)}},
      vertexShader:`
        attribute vec3 center; attribute vec4 grain; attribute float lifetime; attribute float fire;
        uniform float clock; uniform float calm; uniform float nearEnergy; uniform vec3 foot;
        varying vec2 tileUv; varying float tile, shade, seam, age,illum;
        mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
        void main(){
          float t=clock-grain.y;
          age=max(t,0.0);
          float release=smoothstep(0.0,0.46,t);
          seam=smoothstep(-.30,-.06,t)*(1.0-smoothstep(-.06,.38,t));
          vec3 local=position, off=center;
          local.x*=grain.w;
          // Before release the room is whole. Afterwards each cube folds down to a small, recognisable held item.
          local*=mix(1.0,.38+.09*grain.z,release);
          if(calm<.5){
            local.xz=turn(age*(grain.z-.45)*2.1)*local.xz;
            local.yz=turn(age*(grain.z-.55)*1.6)*local.yz;
            vec2 away=center.xz-foot.xz;
            off.xz+=away/max(.3,length(away))*age*(.13+.26*grain.z);
            off.y+=seam*.045-age*age*(3.25+grain.z);
          }else{
            // Accessible variant: no twist, camera motion, high-speed rubble or global flash.
            local*=1.0-smoothstep(.15,1.22,age);
            off.y-=.40*smoothstep(0.0,1.2,age);
          }
          local*=1.0-smoothstep(max(0.0,lifetime-.4),max(.001,lifetime),age);
          tile=grain.x;tileUv=uv;
          if(abs(normal.x)<.5) tileUv.x *= grain.w;
          float nearD=length(off-foot-vec3(0.,1.,0.));
          float hand=max(0.0,1.0-nearD*nearD/${(PLAYER_LIGHT_RADIUS**2).toFixed(2)});
          illum=clamp(fire*1.6,0.0,.62)+nearEnergy*hand*hand;
          shade=(.8*abs(normal.x)+.65*abs(normal.z)+max(normal.y,0.)+.50*max(-normal.y,0.))*mix(1.0,.43,smoothstep(.50,1.98,age));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(off+local,1.0);
        }`,
      fragmentShader:`
        uniform sampler2D atlas; uniform float ambient; uniform vec3 torchHue; varying vec2 tileUv; varying float tile,shade,seam,age,illum;
        void main(){
          if(age>2.65)discard;
          vec2 uv=fract(tileUv);vec2 inset=mix(vec2(.02),vec2(.98),uv);
          vec2 at=vec2((mod(tile,${ATLAS_COLS.toFixed(1)})+inset.x)/${ATLAS_COLS.toFixed(1)},1.0-(floor(tile/${ATLAS_COLS.toFixed(1)})+1.0-inset.y)/${ATLAS_ROWS.toFixed(1)});
          vec3 color=texture2D(atlas,at).rgb;
          float edge=1.0-smoothstep(.031,.091,min(min(uv.x,1.0-uv.x),min(uv.y,1.0-uv.y)));
          gl_FragColor=vec4(shade*(color*ambient+illum*(color*2.3+sqrt(color)*.54)*mix(torchHue,vec3(1.),.13)) + color*edge*seam*.22,1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const mesh=new THREE.Mesh(g,this.material);mesh.frustumCulled=false;this.root.add(mesh);opts.scene.add(this.root);
    this.clock=new CollapseClock(!!opts.reducedMotion,c=>this.score.play(c),()=>{this.dispose();opts.onRevealCave();});
  }
  update(dt:number){if(this.disposed)return;this.clock.advance(dt);if(!this.disposed)this.material.uniforms.clock.value=this.clock.scoreTime;}
  skip(){if(!this.disposed)this.clock.complete();}
  dispose(){if(this.disposed)return;this.disposed=true;this.clock.cancel();this.root.removeFromParent();this.geom.dispose();this.material.dispose();this.score.dispose();}
}
