export async function run({p,rec,snap,mode}){
  for(let i=0;i<3;i++)for(let s=0;s<4;s++){
    for(let k=0;k<(mode==='full'?4:1);k++){
      const W=mode==='full'?900:430,H=mode==='full'?730:360;
      const yaw=[i===0?.60:.49,0, -.93,2.38][k];
      const pitch=[.25,.04,.16,.4][k];
      const pulse=[0,.85,.3,0][k];
      await snap('shots/v'+i+s+k+'.png',{i,s,t:[.35,1.3,1.8,2.4][k],w:W,h:H,yaw,pitch,pulse,motion:k===2?1:0,zoom:(i===0?[.98,1.10,1.06,1.08]:[.89,1,.97,.99])[k]});
    }
    rec.element('subject '+i+' study '+s);
  }
}
