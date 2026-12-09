import { AIR, MAT } from '../content/materials';

// Roof and skyline, independent of the maze seed. One immutable 2-bit stamp is shared
// across runs. Sampling a streamed voxel is O(1), with no cell-level RNG, objects or meshes.
export const KEEP_SPAN = 55;
export const KEEP_TOP = 48;
const LOW = -8, SIDE = KEEP_SPAN + 17, HEIGHT = KEEP_TOP + 1;
const DIAMOND = 1, GLASS = 2, VOID = 3;
let shared: Uint8Array | undefined;

function sculpt() {
  const shape = new Uint8Array(Math.ceil(SIDE * SIDE * HEIGHT / 4));
  const set = (u: number, h: number, v: number, ink = DIAMOND) => {
    const n = (u - LOW) + SIDE * ((v - LOW) + SIDE * h), s = (n & 3) * 2;
    shape[n >> 2] = (shape[n >> 2] & ~(3 << s)) | ink << s;
  };
  const B = KEEP_SPAN, mid = B >> 1;
  for (let v = 0; v <= B; v++) for (let u = 0; u <= B; u++) {
    const ex = Math.min(u,B-u), ez = Math.min(v,B-v), edge = Math.min(ex,ez);
    const roof = 13 + Math.min(5,Math.floor(edge / 3));
    // Continuous stepped roof: every pair of columns shares a solid height, even on a pitch.
    set(u,roof,v); set(u,roof+1,v);
    if (edge !== 0) continue;
    const run = ex === 0 ? v : u, dx = u === 0 ? -1 : u === B ? 1 : 0, dz = v === 0 ? -1 : v === B ? 1 : 0;
    for (let h=1; h<=16; h++) {
      // The entrance still has exactly one diamond wall at head height, rather than a multi-layer solid plug.
      set(u,h,v);
      if (h === 3 || h === 13 || h === 14) set(u+dx,h,v+dz);
      if (run % 10 <= 1 && !(v===0 && Math.abs(u-mid)<8)) {
        const width = h <= 3 ? 2 : h <= 8 ? 1 : 0;
        for (let k=1; k<=width; k++) set(u+dx*k,h,v+dz*k);
      }
    }
    if (run % 5 < 3) { set(u,17,v); set(u,18,v); }
    // Paired recessed lancets, with a diamond backstone behind the smoked pane. A damaged
    // window never becomes a cheap walk-in path. At a distance windows read as dark strokes.
    const gw = Math.abs(run % 12 - 6);
    if (gw <= 2 && run>6 && run<B-6 && !(v===0 && Math.abs(u-mid)<9)) {
      for (let h=8;h<=11+(gw===0?2:gw===1?1:0);h++) {
        if (gw===0 || h===10) { set(u,h,v); continue; }
        set(u,h,v,GLASS); set(u-dx,h,v-dz);
      }
      for (const h of [7,13]) set(u+dx,h,v+dz);
    }
  }

  // Octagonal towers have a battered base, a tall shaft, a projecting crown,
  // then a stepped crystalline spire. The centre keep rises above every other peak.
  const tower = (cx:number,cz:number,r:number,base:number,crown:number,peak:number) => {
    const norm = (x:number,z:number) => Math.max(Math.abs(x),Math.abs(z),Math.ceil((Math.abs(x)+Math.abs(z))*0.72));
    for (let h=base;h<=peak;h++) {
      const t = (h-crown)/Math.max(1,peak-crown);
      const rr = h>=crown ? Math.max(0,Math.ceil((r+1)*(1-t))) : r + (h===crown-3 || h===crown-2 ? 1 : 0);
      for (let z=-rr;z<=rr;z++) for (let x=-rr;x<=rr;x++) {
        const n = norm(x,z);
        if(n>rr) continue;
        const u=cx+x,v=cz+z;
        // Projected corner bases keep the galleries fully passable inside the curtain.
        if (h<8 && u>0 && u<B && v>0 && v<B) continue;
        const rim = n===rr, roof = h>=crown;
        if(!rim && !roof) continue;
        if(roof) {
          if (n>=rr-1 || h===crown || h===peak) set(u,h,v);
          continue;
        }
        const offset = Math.min(Math.abs(x),Math.abs(z));
        const start = Math.max(9,crown-11);
        const window = offset>=1 && offset<=2 && h>=start && h<=crown-5-(offset===2?1:0) && h!==start+2 && (Math.abs(x)===rr || Math.abs(z)===rr);
        set(u,h,v,window?GLASS:DIAMOND);
        if(window) set(u-(Math.abs(x)===rr?Math.sign(x):0),h,v-(Math.abs(z)===rr?Math.sign(z):0));
      }
    }
  };
  for (const x of [1,B-1]) for (const z of [1,B-1]) tower(x,z,5,0,23,34);
  tower(mid,mid+4,10,14,32,KEEP_TOP);
  // Four miniature pinnacles carry the central drum's silhouette around its main spire.
  for (const x of [-7,7]) for (const z of [-7,7]) tower(mid+x,mid+4+z,2,23,34,40);
  // A pair of narrower towers frame the central portcullis; short enough for the central keep to show.
  for (const x of [mid-7,mid+7]) tower(x,1,3,5,18,26);
  for (let u=mid-4;u<=mid+4;u++) {
    const a=Math.abs(u-mid), arch = 7-Math.max(0,a-1);
    for(let v=-3;v<=2;v++) {
      for(let h=arch;h<=12;h++) set(u,h,v);
      if (a===4) for(let h=1;h<arch;h++) set(u,h,v);
    }
    for (let h=12;h<=15+(4-a);h++) set(u,h,0);
  }
  // Carve the reveal but leave its thin portcullis intact. Blind recessed glass
  // hatches and diamond mullions above it signal a separate entrance from the curtain.
  for(let u=mid-2;u<=mid+2;u++) {
    for(let h=1;h<=5;h++) {
      for(let v=-2;v<0;v++) set(u,h,v,VOID);
      set(u,h,0);
    }
    for(let h=7;h<=10-Math.abs(u-mid);h++) {
      set(u,h,-3,Math.abs(u-mid)%2===0 ? DIAMOND : GLASS);
      set(u,h,-2);
    }
  }
  return shape;
}

export function fortressAt(u: number, h: number, v: number): number {
  if (u<LOW || v<LOW || u>=LOW+SIDE || v>=LOW+SIDE || h<0 || h>KEEP_TOP) return -1;
  shared ??= sculpt();
  const i = u-LOW+SIDE*(v-LOW+SIDE*h), n=(shared[i>>2]>>((i&3)*2))&3;
  return n===DIAMOND ? MAT.diamond : n===GLASS ? MAT.meteorglass : n===VOID ? AIR : -1;
}
