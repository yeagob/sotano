import { hash3 } from '../core/rng';
import { egoCaveColumn, egoCaveLanes, egoCaveProfile, egoCaveSafe, EGO_CAVE_CHUNKS, EGO_CAVE_HALF_WIDTH, EGO_CAVE_PITCH, type CavePoint } from '../world/ego-cave';

const ANCHORS = 20;
const SHUFFLE_SALT = 683;
type Bank = -1 | 0 | 1;
type Candidate = CavePoint & { bank: Bank; rank: number };

/**
 * Seed-local positions, not identity rolls. Collect only banks connected to the
 * walkable lanes by shallow dry steps, then greedily space a seeded shuffle.
 * Keep the roster's (chunk, slot) identity independent of its position.
 */
export function egoProjectionLayout(seed: number, chunk: number): readonly CavePoint[] {
  if(!Number.isInteger(chunk)||chunk<0||chunk>=EGO_CAVE_CHUNKS) return [];
  const start=chunk*EGO_CAVE_PITCH;
  const rows=Array.from({length:EGO_CAVE_PITCH},(_,i)=>egoCaveProfile(seed,start+i));
  const coords:{x:number;z:number;y:number}[]=[];
  const seen=new Set<number>();
  const add=(x:number,z:number,y?:number)=>{
    if(z<start||z>=start+rows.length||Math.abs(x)>EGO_CAVE_HALF_WIDTH)return;
    const k=(z-start)*128+x+64;
    if(seen.has(k))return;
    const c=rows[z-start](x);
    if(c.wall||c.lava||c.rim||c.ceiling-c.floor<4||(y!==undefined&&Math.abs(c.floor-y)>1))return;
    seen.add(k);
    coords.push({x,z,y:c.floor});
  };
  for(let i=0;i<rows.length;i++){
    const z=start+i;
    for(const lane of egoCaveLanes(seed,z)) add(lane,z);
  }
  for(let n=0;n<coords.length;n++){
    const {x,y,z}=coords[n];
    add(x+1,z,y);add(x-1,z,y);add(x,z+1,y);add(x,z-1,y);
  }
  const eligible:Candidate[]=[];
  for(const p of coords){
    if(p.z<start+3||p.z>=start+rows.length-2||(chunk===0&&p.z<9))continue;
    const [left,,right]=egoCaveLanes(seed,p.z);
    const bank:Bank=p.x<=left+1?-1:p.x>=right-1?1:0;
    const solidNeighbour=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>{
      const c=egoCaveColumn(seed,p.x+dx,p.z+dz);
      return !egoCaveSafe(seed,p.x+dx,p.z+dz)||c.floor>p.y||c.floor<p.y-1;
    });
    if(solidNeighbour)continue;
    // Minor sub-cell offsets break the perfect cell-centre look without leaving the voxel.
    const jitter=(k:number)=>(hash3(seed,p.x,p.z,k)-.5)*.24;
    eligible.push({x:p.x+.5+jitter(685),y:p.y,z:p.z+.5+jitter(686),bank,rank:hash3(seed,p.x,p.z,SHUFFLE_SALT)});
  }
  eligible.sort((a,b)=>a.rank-b.rank);
  const out:CavePoint[]=[];
  const slots=[-1,1,0,1,-1,0,0,-1,1] as const;
  const salt=Math.floor(hash3(seed,chunk,0,684)*slots.length);
  for(let i=0;i<ANCHORS;i++){
    const want=slots[(i+salt)%slots.length];
    const spaced=(p:Candidate,min:number)=>out.every(o=>Math.hypot(o.x-p.x,o.z-p.z)>=min);
    const pick=eligible.find(p=>p.bank===want&&spaced(p,4.6))??
      eligible.find(p=>p.bank===want&&spaced(p,3))??eligible.find(p=>spaced(p,3))??eligible.find(p=>spaced(p,1.1));
    if(!pick)break;
    out.push({x:pick.x,y:pick.y,z:pick.z});
  }
  return out;
}
