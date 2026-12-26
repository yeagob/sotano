const sharp=require('sharp'),fs=require('fs');
const paper='#0d0e16',lilac='#ccafff',white='#f5f4fc',soft='#b0b0c5',line='#393849',mint='#b1e878',blue='#89cdf9';
const names=['Distracción','Resistencia','Grillo de sótano'];
const tones=[lilac,blue,mint];
function board(w,h){
 let buf='',ims=[];
 function txt(x,y,text,size=23,col=white,weight=400,align='start',space=0){
  buf+='<text x="'+x+'" y="'+y+'" font-family="'+(weight===700?'Space Grotesk':'Inter')+'" letter-spacing="'+space+'" text-anchor="'+align+'" font-weight="'+weight+'" font-size="'+size+'" fill="'+col+'">'+text+'</text>';
 }
 function rect(x,y,width,height,fill){buf+='<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" fill="'+fill+'"/>'}
 function top(title,num,subtitle){
  rect(48,41,12,12,lilac);rect(63,26,12,12,lilac);rect(63,41,12,12,'#7656a4');
  txt(93,52,'THE ROOTS    /    CRIATURAS',21,lilac,700,'start',2.4);
  txt(w-48,52,num+'    /    03',21,soft,700,'end',2);
  txt(46,125,title,57,white,700);
  txt(49,169,subtitle,25,soft);
 }
 async function put(name,x,y,width,height,crop){
   let img=sharp('shots/'+name+'.png');if(crop)img=img.extract(crop);
   ims.push({input:await img.resize(width,height,{fit:'fill'}).png().toBuffer(),top:y,left:x})
 }
 async function save(name){
  const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+buf+'</svg>');
  await sharp({create:{width:w,height:h,channels:3,background:paper}}).composite([...ims,{input:svg}]).png().toFile(name+'.png');
 }
 return {txt,rect,top,save,put};
}
async function grid(study){
 const main=study===-1;
 const titles=['Modelo actual','Prisma','Talla','Núcleo nocturno'];
 const W=2044,H=1644,b=board(W,H);
 b.top(main?'Tres direcciones para el primer piso':titles[study]+' en movimiento',main?'01':'02',main?'Mismo ángulo y escala por fila. Cada columna combina un modelo y un material distintos.':'Cuatro poses de estudio. El aviso concentra la luz antes de que cambie la silueta.');
 const cap=main?titles:['Reposo','Señal frontal','Movimiento','Vista posterior'];
 const desc=main?['Base de develop','Facetas, reflejos y motas','Capas de piedra y madera','Placas oscuras y luz interior']:['Tres cuartos','Impulso, carga o canto','Giro y gesto lateral','Volumen y articulaciones'];
 for(let c=0;c<4;c++){
   const x=48+490*c;const color=main&&c===1?lilac:white;
   b.rect(x,210,478,3,main&&c===1?lilac:line);
   b.txt(x,253,(main?'0'+c+'   ':'')+cap[c],32,color,700);
   b.txt(x,286,desc[c],22,soft);
 }
 for(let r=0;r<3;r++){
   const y=314+425*r;
   b.txt(49,y+24,names[r],27,tones[r],700);
   b.txt(1995,y+24,['Proyección   /   Pisos 1–5','Jefe   /   Pisos 1–2','Criatura amistosa   /   Pisos 1–2'][r],20,soft,400,'end');
   for(let c=0;c<4;c++){
     const x=48+490*c;
     await b.put('v'+r+(main?c:study)+(main?0:c),x,y+40,478,374,{left:0,top:13,width:900,height:704});
   }
 }
 b.txt(49,1622,main?'Estudio WebGL  ·  Geometría voxel en Three.js  ·  Iluminación de estudio común a las cuatro versiones':'Estudio WebGL  ·  Poses dirigidas para comparar el gesto  ·  La acción no altera las reglas del juego',20,soft);
 await b.save(main?'out/01-Direcciones':study===1?'out/02-Prisma':'extra/Serie-'+study);
}
async function room(){
 const w=1680,h=1670,b=board(w,h);
 b.top('A distancia de juego','03','Sala de prueba del piso 1. Cámara de 75°, misma semilla y mismo instante de simulación.');
 for(const s of [0,1]){
  const y=215+s*579;
  b.txt(48,y+20,s?'01    Prisma':'00    Modelo actual',28,s?lilac:white,700);
  b.txt(w-48,y+20,'Distracción    /    Resistencia    /    Grillo de sótano',21,soft,400,'end');
  await b.put('live'+s,48,y+40,1584,502,{left:0,top:162,width:1280,height:406});
 }
 b.txt(48,1396,'Prueba con niebla',28,white,700);b.txt(w-48,1396,'Misma sala con las figuras colocadas a unos 18–20 bloques',21,soft,400,'end');
 for(let s=0;s<2;s++){
   await b.put('far'+s,48+798*s,1420,786,159,{left:318,top:288,width:644,height:130});
   b.txt(50+s*798,1608,s?'01    Prisma':'00    Modelo actual',20,s?lilac:white,700);
 }
 b.txt(49,1650,'Recortes del lienzo WebGL del sandbox. El grillo pierde detalle a distancia y las antenas son su señal más útil.',20,soft);
 await b.save('out/03-Sala');
}
(async()=>{
 fs.mkdirSync('extra',{recursive:true});
 for(const s of [-1,1,2,3,0])await grid(s);
 await room();
})();
