import { BoxGeometry, Color, Float32BufferAttribute, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, MeshBasicMaterial, Object3D, Vector3 } from 'three';
import { pal, type PalToken } from '../content/palette';
import { planSeparationSpeech, REST_MOUTH, separationMouthAt, type MouthShape } from './separation-speech';
import { EGO_TOUCH, type EgoPoint } from './separation-encounter';

type Part = 'mask'|'pin'|'socket'|'eye'|'pupil'|'brow'|'lip'|'throat';
interface Tessera { x:number;y:number;z:number; w:number;h:number;d:number; side:number; phase:number; part:Part; rot:number; color:PalToken; tip?:Vector3 }
export interface FaceFrame { speaking?:boolean; voice?:number; /** 0–9 */ beat?:number; /** 0–1 */ dissolve?:number; reducedMotion?:boolean }
const up=new Vector3(0,1,0);
const clamp = (n:number) => Math.min(1,Math.max(0,n));
const noise=(i:number,j:number)=>{const a=Math.sin(i*17.743+j*83.27+12.21)*43758.54;return a-Math.floor(a);};
/** An inverted reliquary: the cage is also the expression. Pointed iron facets grow in three dimensions.
 * No teeth or skin, one batched draw, baked per-facet tone, no scene lights. */
export class SeparationFace {
  readonly root=new Group();
  readonly mesh:InstancedMesh;
  private readonly cells:Tessera[]=[];
  private readonly dummy=new Object3D();
  private time=0;
  private articulation:MouthShape={...REST_MOUTH};
  private utterance:ReturnType<typeof planSeparationSpeech>=[];
  private utteranceTime=0;
  private hasUtterance=false;
  private readonly axisX=new Vector3(1,0,0);
  private readonly hinge=new Object3D();
  private readonly cache=new Map<PalToken,Color>();
  constructor(anchor:Readonly<EgoPoint>=EGO_TOUCH) {
    this.setAnchor(anchor);
    const cell=(x:number,y:number,z:number,w:number,h:number,d:number,part:Part,color:PalToken,rot=0,phase=0)=>{
      this.cells.push({x,y,z,w,h,d,part,color,rot,phase,side:Math.sign(x)});
    };
    // Local +Y ends in a true apex; the direction describes the outward tip in world geometry.
    const tip=(x:number,y:number,z:number,dx:number,dy:number,dz:number,w:number,h:number,d:number,color:PalToken,phase:number)=>{
      const direction=new Vector3(dx,dy,dz).normalize();
      this.cells.push({x:x+direction.x*h/2,y:y+direction.y*h/2,z:z+direction.z*h/2,w,h,d,
        side:Math.sign(x),phase,part:'pin',rot:0,color,tip:direction});
    };
    // Two asymmetric, wind-combed plates. The central joint is never completely shut.
    for(let i=-9;i<=9;i++) for(let j=-10;j<=10;j++){
      const x=i*.375,y=j*.375; const t=(y+3.75)/7.5;
      const silhouette=Math.sqrt(Math.max(0,1-((y-.18)/4.05)**2))*(2.35+1.3*t);
      if(Math.abs(x)>silhouette||Math.abs(x)<.14&&j>3)continue;
      const n=noise(i,j), ax=Math.abs(x);
      const socket=((ax-1.21)/1.07)**2+((y-.70)/.57)**2;
      if(socket<.98||ax<1.38 && Math.abs(y+1.25+.13*(x*x))<.38)continue;
      const nose=.50*Math.exp(-x*x*2.7-(y-.02)**2*.75);
      const cheek=.4*Math.exp(-((ax-1.63)**2+(y+.40)**2)*1.6);
      const z= -.65 +.045*(x*x)+.024*y*y-nose-cheek;
      const plane=.54+(.10*y)-(.11*x)+.22*Math.cos(ax*1.5+y*.64)+.095*(n-.5);
      const c:PalToken=plane>.84?'ego.iron.rust':plane>.50?'ego.iron.oxide':plane>.16?'ego.iron.soot':'ego.iron.black';
      cell(x,y,z,.39,.39,.7,'mask',c);
      // The forward-facing fan emerges from the temples/forehead, never from lip or socket.
      if ((ax>1.78||y>1.53) && n>.55 && (i+j)%2===0) {
        const a=Math.sign(x)*(.22+.24*t);
        tip(x,y,z-.40,a,.34+.21*n,-1,.19+n*.09,.41+n*.59,.17+n*.16,n>.86?'ego.iron.cut':'ego.iron.edge',n*5);
      }
    }
    // A dented crown with wide, leaning fans on both sides. Long serrations tilt forwards
    // and out, so the sharp ends silhouette in profile rather than getting lost behind the cheeks.
    for(let k=0;k<57;k++){
      const a=k*Math.PI*2/57+.039*Math.sin(k*2.7), nx=Math.cos(a), ny=Math.sin(a);
      const n=noise(k,61), reach=.55+n*.77+(k%4===0?.88:0)+(ny>.24?.57:0);
      const px=nx*(2.44+.47*ny),py=.22+ny*3.48;
      const color=n>.74?'ego.iron.cut':n>.36?'ego.iron.edge':'ego.iron.rust';
      tip(px,py,.50+nx*.28,nx+.08,ny,-.22-n*.36,.24+n*.17,reach,.43+n*.22,color,n*5);
      if(k%3===0)tip(px*.97,py*.97,.82+nx*.28,nx,ny,-.48,.20,reach*.66,.32,'ego.iron.oxide',n*4);
    }
    // A keystone under tension: two interlocked wedge stacks form the nose bridge,
    // interrupted by a narrow channel rather than an anatomical nose or nostrils.
    for(let k=0;k<8;k++)for(const side of [-1,1]){
      const f=k/7;
      cell(side*(.15+.12*f),.88-k*.18,-1.03-.59*f,.21+.16*f,.21,.40,
        'mask',side<0?'ego.iron.edge':'ego.iron.oxide',side*.10);
    }
    // Split out toward the cheek edge. Stagger the short intermediate thorns so even
    // oblique views expose their apex, and keep the high-contrast eye area clear.
    for(const side of [-1,1])for(let k=0;k<7;k++){
      const f=k/6;
      tip(side*(.4+1.4*f),1.44+1.81*f,-.92+.48*f,side*.56,.65,-.69,.13+.14*f,.36+.46*f,.24,
        k%3?'ego.iron.edge':'ego.iron.cut',k*.58);
      tip(side*(1.46+.47*f),-.58-1.69*f,-.98+.24*f,side*.82,-.43,-.65,.18,.54+.25*f,.31,
        k%2?'ego.iron.edge':'ego.iron.rust',k*.53);
    }
    for(const side of [-1,1]){
      const x=side*1.17;
      cell(x,.73,-.60,1.94,.83,.5,'socket','ink.void',side*.10);
      cell(x,.68,-.92,1.31,.27,.11,'eye','ego.iron.cut',side*.10);
      cell(x-side*.15,.69,-1.03,.31,.31,.12,'pupil','cold.white');
      // Deliberately unequal brows; planes relax and lift through ten answers.
      for(let q=0;q<4;q++)cell(side*(.46+q*.48),.98+q*.10+(side>0?.11:0),-.92+q*.035,.54,.22,.35,'brow',q%2?'ego.iron.edge':'ego.iron.cut',side*.17,q/4);
    }
    for(let i=-4;i<=4;i++){
      const x=i*.29,y=-1.24-.13*x*x;
      cell(x,y,-.61,.32,.71,.16,'socket','ink.void');
      cell(x,y-.05,-.76,.31,.0625,.07,'throat','ego.iron.oxide',0);
      for(const row of [-1,1])cell(x,y+row*.16,-.88,.313,.16,.34,'lip',row>0?'ego.iron.edge':'ego.iron.cut',
        -.18*x,row);
    }
    const geo=new BoxGeometry(1,1,1);
    // Duplicate normal groups, pre-colour each side instead of adding dynamic lights.
    const normals=geo.getAttribute('normal');
    const colors=new Float32Array(normals.count*3);
    for(let v=0;v<normals.count;v++){const l=.72+.12*normals.getY(v)-.16*normals.getZ(v)-.05*normals.getX(v);colors.fill(l,v*3,v*3+3);}
    geo.setAttribute('color',new Float32BufferAttribute(colors,3));
    geo.setAttribute('egoPointed',new InstancedBufferAttribute(Float32Array.from(this.cells,p=>p.tip?1:0),1));
    const mat=new MeshBasicMaterial({vertexColors:true});
    // Four upper corners meet at one true apex; there is no blunt box at any tip.
    // Box/non-box share geometry and material to keep the single WebGL draw and
    // preserve engine fog, colour management, and distance clipping.
    mat.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float egoPointed;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.xz *= 1.0 - egoPointed * (position.y + 0.5);');
    };
    mat.customProgramCacheKey=()=> 'ego-iron-apex-v1';
    this.mesh=new InstancedMesh(geo,mat,this.cells.length);
    this.mesh.name='Illusion of separation • two plates, one light';this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    for(let i=0;i<this.cells.length;i++){const c=this.cells[i].color;if(!this.cache.has(c))this.cache.set(c,new Color(pal(c)));this.mesh.setColorAt(i,this.cache.get(c)!);}
    this.mesh.frustumCulled=false;this.root.add(this.mesh);this.update(0,{});
  }
  /** Render the exact contact anchor instead of inventing a second movement. */
  setAnchor(anchor:Readonly<EgoPoint>,facing=0):void {
    this.root.position.set(anchor.x+Math.sin(facing)*1.1,anchor.y+1.6,anchor.z+Math.cos(facing)*1.1);
    this.root.rotation.y=facing;
  }
  /** Starts a new phrase immediately on line render; an empty phrase settles the jaw. */
  say(text:string):void {
    this.hasUtterance=true;this.utterance=planSeparationSpeech(text);this.utteranceTime=0;
  }
  update(dt:number,frame:FaceFrame={}):void {
    const delta=Number.isFinite(dt)?Math.min(.2,Math.max(0,dt)):0;this.time+=delta;
    const t=this.time,beat=clamp((frame.beat??0)/9),rel=clamp(frame.dissolve??0),still=frame.reducedMotion;
    const target=(frame.voice??0)>0?{jaw:(frame.voice??0)*.91,round:.52,stretch:.16,close:0}:this.hasUtterance?separationMouthAt(this.utterance,this.utteranceTime):
      frame.speaking?{jaw:.25,round:.1,stretch:.1,close:0}:REST_MOUTH;
    this.utteranceTime+=delta;
    const gain=1-Math.exp(-(target.close>.5?29:19)*delta);
    for(const key of ['jaw','round','stretch','close'] as const)this.articulation[key]+=(target[key]-this.articulation[key])*gain;
    const {round,stretch,close}=this.articulation;
    const jaw=this.articulation.jaw*(still?.42:1);
    const angle=-jaw*.39;this.hinge.quaternion.setFromAxisAngle(this.axisX,angle);
    const ca=Math.cos(angle),sa=Math.sin(angle);
    const blink=still?1:1-.88*Math.pow(Math.max(0,Math.cos(t*1.07+1.5)),72);
    for(let i=0;i<this.cells.length;i++){
      const p=this.cells[i];let x=p.x,y=p.y,z=p.z,w=p.w,h=p.h,rz=p.rot;
      if(p.tip&&!still){const b=.5+.5*Math.sin(t*.85+p.phase+p.y*.43), travel=(b*.27-.19)*(1-beat*.65);
        x+=p.tip.x*travel;y+=p.tip.y*travel;z+=p.tip.z*travel;
      }
      if(p.part==='brow'){y+=(beat*.18+(still?0:Math.sin(t*.77+p.side)*.045))*(1-p.phase);rz-=p.side*beat*.22;}
      if(p.part==='eye'||p.part==='pupil'){h*=blink;if(p.part==='pupil'&&!still)x+=.095*Math.sin(t*.61)*Math.cos(t*.25);}
      const lip=p.part==='lip', lower=(lip&&p.phase<0)||((p.part==='mask'||p.part==='pin')&&p.y<-1.78&&Math.abs(p.x)<1.9);
      if(lip){
        const edge=Math.abs(x)/1.16,cross=1-.28*round+.18*stretch;
        x*=cross;w*=cross;rz+=p.side*(.16*round-.11*stretch);
        y+=beat*(p.x*p.x*.13)+(edge-.6)*stretch*.10+p.phase*(.08*round-.12*close);
        if(p.phase>0)y+=.057*jaw;
        z-=.15*round-.035*close;
      }
      if(lower){
        const py=y+1.24,pz=z+.16;
        y=py*ca-pz*sa-1.24-.24*jaw;
        z=py*sa+pz*ca-.16+.095*jaw;
      }
      // Dark geometry continues behind the opening as the jaw hinges under it.
      if(p.part==='throat'){h+=jaw*.19;w*=1-.275*round+.14*stretch;y-=.10*jaw;}
      if(p.part==='socket'&&p.y<0){h+=jaw*.54;y-=jaw*.21;}
      // The seam parts, then each plate drifts into still, white light. No flash toggles.
      const r=clamp((rel-.12*Math.abs(y)/4)/.89);const d=r*r;
      if(rel>0){x+=p.side*d*(1.2+Math.abs(y)*.33);y+=d*1.7;z-=d*.9;}
      this.dummy.position.set(x,y,z);if(p.tip)this.dummy.quaternion.setFromUnitVectors(up,p.tip);else this.dummy.rotation.set(0,0,rz);if(lower)this.dummy.quaternion.premultiply(this.hinge.quaternion);this.dummy.scale.set(w*(1-d*.999),h*(1-d*.999),p.d*(1-d*.999));
      this.dummy.updateMatrix();this.mesh.setMatrixAt(i,this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate=true;this.root.visible=rel<1;
  }
  dispose():void {this.root.removeFromParent();this.mesh.dispose();this.mesh.geometry.dispose();(this.mesh.material as MeshBasicMaterial).dispose();}
}
