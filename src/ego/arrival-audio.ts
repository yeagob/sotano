// The same A-flat as the Shadow gradually becomes a major sixth, then
// the game's native landing tells the player when motion has returned.
import { audioContext, effectsOut, sfx } from '../audio/sfx';
import type { ArrivalCue } from './arrival-plan';

export class EgoArrivalSound {
  private voices=new Set<OscillatorNode>();
  play(cue:ArrivalCue) {
    if(cue==='ground'){sfx.land(2.2);return;}
    const ctx=audioContext(),bus=effectsOut();
    if(!ctx||ctx.state!=='running'||!bus)return;
    const voices=cue==='current'?[[69,74,1.8,.044,-.42],[138,147,1.9,.018,.38]]:
      [[92,103.5,2,.043,-.27],[138,172.5,1.46,.027,.41],[207,207,.84,.014,-.04]];
    for(const [a,b,t,v,pan] of voices){
      const o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner(),at=ctx.currentTime;
      o.frequency.setValueAtTime(a,at);o.frequency.exponentialRampToValueAtTime(b,at+t);
      p.pan.value=pan;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.24);
      g.gain.exponentialRampToValueAtTime(.0001,at+t);o.connect(g);g.connect(p);p.connect(bus);
      this.voices.add(o);o.onended=()=>{o.disconnect();g.disconnect();p.disconnect();this.voices.delete(o);};
      o.start(at);o.stop(at+t+.03);
    }
  }
  dispose(){for(const v of this.voices)v.stop();this.voices.clear();}
}
