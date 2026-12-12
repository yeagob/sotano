// Isolated Web Audio instrument. Supply the game's SFX bus; never opens audio, observes game state or routes to speakers.
export type Note = readonly [at:number, length:number, from:number, to:number, level:number, attack:number,
  timbre?:OscillatorType|'air', pan?:number, ring?:number, travel?:number];
export type Gesture = { notes: readonly Note[] };
export type SoundHandle = { stop:()=>void };
const air = new WeakMap<BaseAudioContext,AudioBuffer>();
function breath(ctx:BaseAudioContext) {
  let b=air.get(ctx);
  if(!b){
    b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*3),ctx.sampleRate);
    const d=b.getChannelData(0);let x=0x93d765ab;
    for(let i=0;i<d.length;i++){x^=x<<13;x^=x>>>17;x^=x<<5;d[i]=((x>>>0)/2147483648)-1;}
    air.set(ctx,b);
  }
  return b;
}
/** Pressed glass, breath, and bowed metal share one small ADSR. Each gesture is <= 5 oscillators + 3 noise slices. */
export function strike(ctx:BaseAudioContext,out:AudioNode,gesture:Gesture,at=ctx.currentTime,position=0,level=1):SoundHandle {
  const sources=new Set<AudioScheduledSourceNode>(),group=ctx.createGain();group.gain.value=Math.min(1,Math.max(0,level));group.connect(out);
  const clamp=(n:number)=>Math.max(-1,Math.min(1,n));
  for (const [delay,life,f0,f1,weight,rise,kind='sine',pan=0,ring=1.1,travel=pan] of gesture.notes){
    const t=at+delay,end=t+life,p=ctx.createStereoPanner(),g=ctx.createGain();
    const nodes:AudioNode[]=[p,g];let source:OscillatorNode|AudioBufferSourceNode;
    const sweep=(v:AudioParam)=>{v.setValueAtTime(f0,t);v.exponentialRampToValueAtTime(f1,end);};
    if(kind==='air'){
      const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter();n.buffer=breath(ctx);n.loop=true;
      filter.type='bandpass';filter.Q.value=ring;sweep(filter.frequency);n.connect(filter).connect(g);source=n;nodes.push(filter);
    }else{
      const osc=ctx.createOscillator();osc.type=kind;sweep(osc.frequency);osc.connect(g);source=osc;
    }
    const crest=t+rise;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(weight,crest);
    g.gain.exponentialRampToValueAtTime(Math.max(.00004,weight*.35),crest+(end-crest)*.38);
    g.gain.exponentialRampToValueAtTime(.000035,end-.003);g.gain.linearRampToValueAtTime(0,end);
    p.pan.setValueAtTime(clamp(position+pan),t);p.pan.linearRampToValueAtTime(clamp(position+travel),end);
    g.connect(p).connect(group);nodes.push(source);sources.add(source);
    source.onended=()=>{sources.delete(source);for(const n of nodes)n.disconnect();if(!sources.size)group.disconnect();};
    source.start(t);source.stop(end+.004);
  }
  let stopped=false;return {stop(){if(stopped)return;stopped=true;if(!sources.size)return;
    const t=ctx.currentTime;group.gain.cancelScheduledValues(t);group.gain.setValueAtTime(group.gain.value,t);
    group.gain.linearRampToValueAtTime(0,t+.025);for(const s of sources)s.stop(t+.03);
  }};
}
