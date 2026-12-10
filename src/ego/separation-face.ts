import { BoxGeometry, Color, Float32BufferAttribute, DynamicDrawUsage, Group, InstancedMesh, MeshBasicMaterial, Object3D } from 'three';
import { pal, type PalToken } from '../content/palette';
import { EGO_TOUCH, type EgoPoint } from './separation-encounter';

type Part = 'mask'|'pin'|'socket'|'eye'|'pupil'|'brow'|'lip'|'throat';
interface Tessera { x:number;y:number;z:number; w:number;h:number;d:number; side:number; phase:number; part:Part; rot:number; color:PalToken }
export interface FaceFrame { speaking?:boolean; /** 0–9 */ beat?:number; /** 0–1 */ dissolve?:number; reducedMotion?:boolean }
const clamp = (n:number) => Math.min(1,Math.max(0,n));
const noise=(i:number,j:number)=>{const a=Math.sin(i*17.743+j*83.27+12.21)*43758.54;return a-Math.floor(a);};
/** An inverted reliquary: the cage is also the expression. Built from stepped square
 * pins, no teeth or skin, one batched draw, baked per-face tonal ramp, no scene lights. */
export class SeparationFace {
  readonly root=new Group();
  readonly mesh:InstancedMesh;
  private readonly cells:Tessera[]=[];
  private readonly dummy=new Object3D();
  private time=0;
  private jaw=0;
  private readonly cache=new Map<PalToken,Color>();
  constructor(anchor:Readonly<EgoPoint>=EGO_TOUCH) {
    this.root.position.set(anchor.x,anchor.y+1.6,anchor.z+1.1);
    const cell=(x:number,y:number,z:number,w:number,h:number,d:number,part:Part,color:PalToken,rot=0,phase=0)=>{
      this.cells.push({x,y,z,w,h,d,part,color,rot,phase,side:Math.sign(x)});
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
      const c:PalToken=plane>.85?'rock.f3.hi':plane>.48?'rock.f3.base':plane>.20?'cold.deep':'mat.obsidian.hi';
      cell(x,y,z,.39,.39,.7,'mask',c);
      // Striated face; selective pale cutting edges outline its two independently shifting halves.
      if ((ax>1.3||y>1.45) && n>.34) {
        const a=Math.sign(x)*(.13+.22*t);
        cell(x,y,z-.43,.125,.44,.1875,'pin',n>.87?'cold.rim':'rock.f3.hi',a,n*5);
      }
    }
    // A non-circular broken crown. Four stepped cuboids read as a single tapered splinter.
    for(let k=0;k<52;k++){
      const a=k*Math.PI*2/52, nx=Math.cos(a), ny=Math.sin(a);
      const n=noise(k,61), reach=.34+n*.67+(k%4===0?.81:0)+(ny>.22?.62:0);
      const px=nx*(2.65+.55*ny),py=.22+ny*3.65;
      for(let s=0;s<5;s++){
        const f=s/5; const r=.125+f*reach;
        cell(px+nx*r, py+ny*r, .05+.14*s, .38*(1-.87*f),.3+reach*.22,.54*(1-.80*f),'pin',
          s===4?'cold.rim':s===3?'cold.dim':s===2?'rock.f3.hi':s===1?'cold.deep':'mat.obsidian.hi',-Math.atan2(nx,ny),n*5);
      }
    }
    // A keystone under tension: two interlocked wedge stacks form the nose bridge,
    // interrupted by a narrow channel rather than an anatomical nose or nostrils.
    for(let k=0;k<8;k++)for(const side of [-1,1]){
      const f=k/7;
      cell(side*(.15+.12*f),.88-k*.18,-1.03-.59*f,.21+.16*f,.21,.40,
        'mask',side<0?'rock.f3.hi':'cold.deep',side*.10);
    }
    for(const side of [-1,1])for(let k=0;k<9;k++){
      const f=k/8;
      cell(side*(.36+1.42*f),1.39+1.94*f,-1.0+.60*f,.12+.12*f,.48,.21,
        'pin',k%3?'cold.deep':'rock.f3.hi',-side*.39,k*.58);
      cell(side*(.58+.77*f),-2.0-.89*f,-.87+.09*f,.16,.34,.23,
        'pin',k%3?'rock.f3.hi':'cold.deep',side*.41,k*.41);
    }
    // Six oblique vanes cross each temple. Their stacked foils slope inward
    // towards the listening pupil: these are shutters, not a row of teeth.
    for(const side of [-1,1])for(let row=0;row<6;row++)for(let q=0;q<5;q++){
      const x=side*(1.15+.30*q),y=.2-.36*row+.18*q;
      if(row===0&&q<2)continue;
      cell(x,y,-1.03+.135*q,.46-.039*q,.16,.23,'pin',q===0?'cold.dim':q<3?'rock.f3.hi':'cold.deep',side*.40,row*.85);
    }
    for(const side of [-1,1]){
      const x=side*1.17;
      cell(x,.73,-.60,1.94,.83,.5,'socket','ink.void',side*.10);
      cell(x,.68,-.92,1.31,.27,.11,'eye','cold.dim',side*.10);
      cell(x-side*.15,.69,-1.03,.31,.31,.12,'pupil','cold.white');
      // Deliberately unequal brows; planes relax and lift through ten answers.
      for(let q=0;q<4;q++)cell(side*(.46+q*.48),.98+q*.10+(side>0?.11:0),-.92+q*.035,.54,.22,.35,'brow',q%2?'rock.f3.hi':'cold.dim',side*.17,q/4);
    }
    for(let i=-4;i<=4;i++){
      const x=i*.29,y=-1.24-.13*x*x;
      cell(x,y,-.61,.32,.71,.16,'socket','ink.void');
      cell(x,y-.05,-.76,.31,.0625,.07,'throat','cold.dim',0);
      for(const row of [-1,1])cell(x,y+row*.16,-.88,.313,.16,.34,'lip',row>0?'rock.f3.hi':'cold.dim',
        -.18*x,row);
    }
    const geo=new BoxGeometry(1,1,1);
    // Duplicate normal groups, pre-colour each side instead of adding dynamic lights.
    const normals=geo.getAttribute('normal');
    const colors=new Float32Array(normals.count*3);
    for(let v=0;v<normals.count;v++){const l=.72+.12*normals.getY(v)-.16*normals.getZ(v)-.05*normals.getX(v);colors.fill(l,v*3,v*3+3);}
    geo.setAttribute('color',new Float32BufferAttribute(colors,3));
    const mat=new MeshBasicMaterial({vertexColors:true});
    this.mesh=new InstancedMesh(geo,mat,this.cells.length);
    this.mesh.name='Illusion of separation • two plates, one light';this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    for(let i=0;i<this.cells.length;i++){const c=this.cells[i].color;if(!this.cache.has(c))this.cache.set(c,new Color(pal(c)));this.mesh.setColorAt(i,this.cache.get(c)!);}
    this.mesh.frustumCulled=false;this.root.add(this.mesh);this.update(0,{});
  }
  update(dt:number,frame:FaceFrame={}):void {
    const delta=Number.isFinite(dt)?Math.min(.2,Math.max(0,dt)):0;this.time+=delta;
    const t=this.time,beat=clamp((frame.beat??0)/9),rel=clamp(frame.dissolve??0),still=frame.reducedMotion;
    this.jaw+=(Number(!!frame.speaking)-this.jaw)*(1-Math.exp(-14*delta));
    const phrase=this.jaw*(still?.24:.12+.54*(.5+.5*Math.sin(t*7.7))*(.8+.2*Math.sin(t*2.7)));
    const blink=still?1:1-.88*Math.pow(Math.max(0,Math.cos(t*1.07+1.5)),72);
    for(let i=0;i<this.cells.length;i++){
      const p=this.cells[i];let x=p.x,y=p.y,z=p.z, h=p.h,rz=p.rot;
      if(p.part==='pin'&&!still){const b=Math.sin(t*.85+p.phase+p.y*.43);x+=p.side*b*.04;y+=b*.025;z+=b*.14+beat*.16;}
      if(p.part==='brow'){y+=(beat*.18+(still?0:Math.sin(t*.77+p.side)*.045))*(1-p.phase);rz-=p.side*beat*.22;}
      if(p.part==='eye'||p.part==='pupil'){h*=blink;if(p.part==='pupil'&&!still)x+=.095*Math.sin(t*.61)*Math.cos(t*.25);}
      if(p.part==='lip'){y+=p.phase*(phrase*.41+beat*.032)+beat*(p.x*p.x*.14);rz+=beat*.13*p.x;}
      if(p.part==='throat')h+=phrase*.22;
      // The seam parts, then each plate drifts into still, white light. No flash toggles.
      const r=clamp((rel-.12*Math.abs(y)/4)/.89);const d=r*r;
      if(rel>0){x+=p.side*d*(1.2+Math.abs(y)*.33);y+=d*1.7;z-=d*.9;}
      this.dummy.position.set(x,y,z);this.dummy.rotation.set(0,0,rz);this.dummy.scale.set(p.w*(1-d*.999),h*(1-d*.999),p.d*(1-d*.999));
      this.dummy.updateMatrix();this.mesh.setMatrixAt(i,this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate=true;this.root.visible=rel<1;
  }
  dispose():void {this.root.removeFromParent();this.mesh.dispose();this.mesh.geometry.dispose();(this.mesh.material as MeshBasicMaterial).dispose();}
}
