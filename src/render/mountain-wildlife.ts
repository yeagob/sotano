import type { View } from '../entities/enemies';
import type { MountainFrame } from '../game/mountain-wildlife';

/** A continuous territorial gait and wing pose applied to the live actor's own voxel rig. */
export function poseMountainWildlife(v: View, s: MountainFrame) {
  const part=(name:string)=>v.parts.get(name)?.[0];
  if (s.species==='mountain-goat') {
    const nape=part('goat-nape'), skull=part('goat-skull');
    const charge=s.stage==='charge', warn=s.stage==='warn';
    if (nape) nape.rotation.x=-.25+(charge ? .51 : warn ? .67*s.tell : -.04*Math.sin(s.time*2.7));
    if (skull) skull.rotation.z=warn ? .065*Math.sin(s.time*12)*(1-s.tell) : .03*Math.sin(s.time*2.4);
    for(let i=0;i<4;i++) {
      const leg=part('goat-hoof-'+i);
      if (!leg) continue;
      const p=((i===0||i===3)?0:Math.PI);
      const walking=Math.sin(s.time*(charge?17:8)+p)*Math.min(1,s.speed/2.5)*(charge?.63:.31);
      leg.rotation.x=warn && i===1 ? -.56*Math.sin(Math.PI * 3 * s.tell)**2 : walking;
    }
  } else {
    const left=part('eagle-wing-left'), right=part('eagle-wing-right');
    const warn=s.stage==='warn', recover=s.stage==='recover';
    const dove=s.stage==='dive', fold=s.stage==='diveTell' ? s.tell : dove ? 1 : 0;
    const flip=dove ? -.16 : s.stage==='gust' ? Math.sin(s.time*15)*.64 :
      warn ? .53 - .38*Math.cos(s.tell*Math.PI) : recover ? -.25 + Math.sin(s.time*9)*.35 :
      .06 + Math.sin(s.time*5.7)*.14;
    const bend=fold*.95 + (warn ? .13*s.tell : 0);
    v.group.rotation.x=dove ? .38 : recover ? -.09 : 0;
    if(left) {left.rotation.z=-flip+s.bank; left.rotation.y=-bend;}
    if(right) {right.rotation.z=flip+s.bank; right.rotation.y=bend;}
  }
}
