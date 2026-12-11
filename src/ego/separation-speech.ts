/** Silent, approximate articulation. Only the exact visible line or question
 * drives these cues. They never delay text, choices, captions, or input. */
export interface MouthShape { jaw:number; round:number; stretch:number; close:number }
export const REST_MOUTH:Readonly<MouthShape>={jaw:0,round:0,stretch:0,close:0};
interface Cue { until:number; shape:Readonly<MouthShape> }
const OPEN={jaw:1,round:.05,stretch:.12,close:0};
const ROUND={jaw:.64,round:1,stretch:0,close:0};
const WIDE={jaw:.45,round:0,stretch:1,close:0};
const SEAL={jaw:.01,round:.15,stretch:0,close:1};
const EDGE={jaw:.25,round:.08,stretch:.28,close:0};
export function planSeparationSpeech(text:string):Cue[] {
  const clean=text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().slice(0,480);
  const tokens=clean.match(/[a-z]+|[.,;:?!…]+/gu)??[];
  const result:Cue[]=[];
  let at=0;
  const cue=(shape:Readonly<MouthShape>,length:number)=>{at+=length;result.push({shape,until:at});};
  // Separate phrase onsets and mouth shapes. Closures are brief and vowels carry
  // weight; second vowels and labials matter more than regular one-word pulses.
  for(const [i,token] of tokens.entries()){
    if(!/^[a-z]/.test(token)){cue(REST_MOUTH,/[.?!…]/.test(token)?.21:.135);continue;}
    const onset=token[0];
    if(/[bmp]/.test(onset))cue(SEAL,.083);
    const vowels=token.match(/[aeiouy]+/g)??[];
    if(!vowels.length)cue(EDGE,.091+Math.min(token.length,5)*.021);
    for(const [j,g] of vowels.entries()){
      const main=g.length>1&&g.includes('a')?'a':g[0];
      const shape=main==='a'?OPEN:/[ou]/.test(main)?ROUND:WIDE;
      const duration=.13+Math.min(.11,token.length*.011)+(g.length>1?.025:0)+(j===0&&i%3===0?.025:0);
      if(j>0)cue(/[bmp]/.test(token)?SEAL:EDGE,.064);
      cue(shape,duration);
    }
    if(/[bmp]$/.test(token))cue(SEAL,.083);
    else if(token.length>=5)cue(EDGE,.065);
  }
  if(!result.length)return [];
  cue(REST_MOUTH,.18);
  // Long lines keep all meaningful pauses; don't flap for the entire time someone reads.
  const scale=Math.min(1,5.25/at);
  if(scale<1)for(const e of result)e.until*=scale;
  return result;
}
export function separationMouthAt(cues:readonly Cue[],seconds:number):Readonly<MouthShape> {
  if(!Number.isFinite(seconds)||seconds<0)return REST_MOUTH;
  return cues.find(e=>e.until>seconds)?.shape??REST_MOUTH;
}
