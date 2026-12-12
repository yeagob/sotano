// Detect a genuine journey from the tree instead of a teleport or loading an old distant save.
export type JourneyEvent = 'start' | 'stop' | null;
export class CardinalJourney {
  private last: { x:number; z:number; ms:number } | null = null;
  private armed = false;
  private active = false;
  private spent = false;
  private outwardSince: number | null = null;
  private inwardSince: number | null = null;
  reset() { this.last=null; this.armed=false; this.active=false; this.spent=false; this.outwardSince=null; this.inwardSince=null; }
  sample(x:number,z:number,cx:number,cz:number,eligible:boolean,ms:number,nearGround=true):JourneyEvent {
    if (!eligible || !Number.isFinite(x+z+ms)) {
      const was=this.active; this.reset(); return was ? 'stop' : null;
    }
    const distance=Math.hypot(x-cx,z-cz), prev=this.last;
    this.last={x,z,ms};
    if (distance<35) { const was=this.active; this.armed=true; this.active=false; this.spent=false; this.outwardSince=null; this.inwardSince=null; return was?'stop':null; }
    if (!prev || ms<=prev.ms || ms-prev.ms>1500) { this.outwardSince=null; return null; }
    const dx=x-prev.x,dz=z-prev.z, step=Math.hypot(dx,dz);
    if (step>12) { const was=this.active; this.reset(); return was?'stop':null; }
    const prevDist=Math.hypot(prev.x-cx,prev.z-cz), radial=distance-prevDist;
    if (this.active) {
      if (radial < -.05) {
        this.inwardSince ??= prev.ms;
        if(ms-this.inwardSince>=650) {this.active=false;this.spent=true;this.inwardSince=null;return 'stop';}
      } else if(radial>.02) this.inwardSince=null;
      return null;
    }
    if (!this.armed || this.spent || distance<=50 || !nearGround) { this.outwardSince=null; return null; }
    const dominant=Math.max(Math.abs(x-cx),Math.abs(z-cz));
    const direction=Math.max(Math.abs(dx),Math.abs(dz));
    const outward=step>.03 && radial>step*.7 && dominant>=distance*.88 && direction>=step*.9;
    if(!outward) {this.outwardSince=null;return null;}
    this.outwardSince ??= prev.ms;
    if(ms-this.outwardSince>=1500) {this.active=true;this.spent=true;this.outwardSince=null;return 'start';}
    return null;
  }
}
