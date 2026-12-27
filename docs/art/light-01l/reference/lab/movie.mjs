export async function run({p,rec,save}){
  await p.evaluate(()=>{
    const sheet=document.createElement('canvas');
    sheet.width=1280;sheet.height=720;
    const c=sheet.getContext('2d',{alpha:false});
    function text(msg,x,y,f,col){
      c.font=f+'px "DejaVu Sans"';c.fillStyle=col;c.fillText(msg,x,y);
    }
    const ink='#10101a',white='#faf7ff',gray='#aaa9c3';
    const smooth=x=>x*x*(3-2*x);
    const step=(x,a,b)=>smooth(Math.min(1,Math.max(0,(x-a)/(b-a))));
    window.frameAt=(index)=>{
      const i=Math.floor(index/150),t=(index%150)/30;
      const col=['#cda5ff','#8ddcff','#bbec75'][i];
      const peak=step(t,1.58,2.14)-step(t,2.36,2.99);
      const motion=step(t,2.14,2.4)-step(t,2.6,3.2);
      const yaw=.86-1.72*step(t,.04,4.87);
      const pitch=.27-.18*Math.sin(t*.64)+.1*step(t,3,5);
      const zoom=(i===0?1.12:1)+peak*.08;
      c.fillStyle=ink;c.fillRect(0,0,1280,720);
      for(let s=0;s<2;s++){
        lab.draw({i,s,t,w:620,h:512,yaw,pitch,pulse:peak*.85,motion,zoom});
        c.drawImage(lab.canvas,16+628*s,116);
      }
      text('THE ROOTS    /    LABORATORIO 3D',34,35,'bold 15',col);
      text(['Distracción','Resistencia','Grillo de sótano'][i],32,87,'bold 39',white);
      text('0'+(i+1)+'   /   03',1140,52,'bold 19',gray);
      for(let k=0;k<2;k++){
        text(k?'01    Prisma':'00    Modelo actual',40+k*628,159,'bold 20',k?col:white);
      }
      text('WEBGL     /     ESTUDIO DE MOVIMIENTO',36,681,'bold 15',gray);
      c.textAlign='right';
      text((t<1.58?'Reposo':t<2.35?['Anticipación','Preparación de carga','Canto'][i]:t<3.12?['Impulso','Embestida','Aleteo'][i]:'Recuperación'),1244,682,'bold 21',col);
      c.textAlign='left'; c.fillStyle=col;c.fillRect(0,715,1280*(index+1)/450,5);
      return sheet.toDataURL('image/jpeg',.965);
    };
  });
  for(let n=0;n<450;n++){
    if(n%150===0)rec.element('comparing current to prism · '+n/150);
    save('frames/f'+String(n).padStart(4,'0')+'.jpg',await p.evaluate(n=>window.frameAt(n),n));
  }
}
