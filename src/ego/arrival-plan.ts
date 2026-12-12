/** Pure clock for the passage. No side effects on the cave or the old run. */
export const ARRIVAL = { drift: 1.65, assembly: 2.95, landing: 1.2, rest: .35, height: 2.2 } as const;
export type ArrivalCue = 'current' | 'join' | 'ground';
export const arrivalDuration = (quiet: boolean) => quiet ? 3.75 : 6.15;
export function arrivalEase(a:number,b:number,x:number):number {
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);
}
export function arrivalFrame(seconds: number, quiet:boolean) {
  const length=arrivalDuration(quiet), time=Math.min(length,Math.max(0,seconds));
  const score=time/length*arrivalDuration(false);
  return {
    score,
    reveal:arrivalEase(ARRIVAL.drift,ARRIVAL.drift+ARRIVAL.assembly,score),
    void:1-arrivalEase(3.28,4.6,score),
    offset:ARRIVAL.height*(1-arrivalEase(4.6,5.8,score)),
    grounded:score>=5.8-1e-6,
    ended:time>=length,
  };
}
export class EgoArrivalClock {
  private seconds=0;
  private sawReveal=false;private touched=false;private heard=false;private done=false;
  constructor(readonly quiet:boolean,private readonly reveal:()=>void,private readonly ground:()=>void,
    private readonly heardCue:(cue:ArrivalCue)=>void,private readonly finish:()=>void){}
  get frame(){return arrivalFrame(this.seconds,this.quiet);}
  update(dt:number){
    if(this.done||!Number.isFinite(dt)||dt<=0)return;
    const was=this.frame.score;
    this.seconds=Math.min(arrivalDuration(this.quiet),this.seconds+dt);
    const f=this.frame;
    if(!this.heard&&f.score>=.09){this.heard=true;if(f.score-was<.5&&!this.quiet)this.heardCue('current');}
    if(!this.sawReveal&&f.score>=ARRIVAL.drift){this.sawReveal=true;this.reveal();if(!this.done&&f.score-was<.5)this.heardCue('join');}
    if(!this.touched&&f.grounded&&!this.done){this.touched=true;this.heardCue('ground');this.ground();}
    if(f.ended&&!this.done){this.done=true;this.finish();}
  }
  dispose(){this.done=true;}
}
