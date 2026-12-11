// An unravelling chord: Shadow's A-flat (69 Hz) loses its upper partials, the far impacts are smaller,
// then a single low note opens the cave. No music file, audio context, timer, or per-block sound.
import { audioContext, effectsOut } from '../audio/sfx';
import type { CollapseCue } from './collapse-plan';
const score:Record<CollapseCue,readonly [number,number,number,number,OscillatorType][]> = {
  thread:[[276,207,.92,.035,'sine'],[414,345,.65,.012,'triangle']],
  stone:[[104,40,.75,.115,'triangle'],[69,47,.88,.065,'sine']],
  far:[[84,43,.63,.055,'triangle']],
  wall:[[138,69,1.35,.055,'triangle'],[74,36,1.5,.075,'sine']],
  ice:[[828,621,1.08,.022,'sine'],[1104,827,.82,.014,'triangle']],
  roof:[[100,34,1.53,.1,'triangle'],[52,32,1.31,.063,'sine']],
  last:[[69,69,1.22,.056,'sine'],[103.5,103.5,1.2,.018,'sine']],
};
export class CollapseSound {
  private voices=new Set<OscillatorNode>();
  play(cue:CollapseCue) {
    const ctx=audioContext(),bus=effectsOut();
    if(!ctx||ctx.state!=='running'||!bus) return;
    for(const [a,b,t,v,shape] of score[cue]){
      const osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
      osc.type=shape;osc.frequency.setValueAtTime(a,now);osc.frequency.exponentialRampToValueAtTime(b,now+t);
      gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(v,now+Math.min(.045,t/5));
      gain.gain.exponentialRampToValueAtTime(.0001,now+t);
      osc.connect(gain);gain.connect(bus);this.voices.add(osc);
      osc.onended=()=>{osc.disconnect();gain.disconnect();this.voices.delete(osc);};
      osc.start(now);osc.stop(now+t+.01);
    }
  }
  dispose(){for(const v of this.voices){v.stop();}this.voices.clear();}
}
