// Laboratory model space: texels, Y up, face towards +Z. Rotations are radians.
export function sculpt(id, style) {
  const parts = [];
  function box(x, y, z, w, h, d, m, r, j) {
    parts.push({ p: [x, y, z], s: [w, h, d], m, ...(r && { r }), ...(j && { j }) });
  }
  const builders = { distraction: comet, resistance: gate, chirper: cricket };
  if (!builders[id] || ![1, 2, 3].includes(Number(style))) throw new Error('Unknown laboratory sculpt');
  builders[id](box, Number(style));
  return parts;
}

function comet(b, style) {
  // The head stays intact while the two ends of the flight path shear away.
  b(0, 2.5, 0, 6, 4, 4, 'body');
  b(0, 2.5, 2.12, 6, 3.8, 1, 'socket');
  b(-1.5, 2.65, 2.76, 2, 2, .5, 'eye');
  b(1.45, 2.95, 2.77, 2, 2, .5, 'eye');
  b(0, .6, 1.65, 4, .75, 1.5, 'dark');
  if (style === 1) {
    // Unequal sizes and a broken rhythm keep the wake from reading as a necklace.
    b(.4, 4.65, .05, 5, 1.15, 4, 'high', [.02, .08, .08]);
    b(1.7, 5.35, -.6, 2.8, .65, 2.4, 'rim', [0, -.12, .09]);
    b(-2.8, 3.5, -.8, 2, 3.6, 4.1, 'high', [-.18, -.12, .27]);
    b(-3.3, 4.55, .1, 1, .7, 2.3, 'rim', [-.18, -.12, .27]);
    b(3.05, 2.55, -.2, 1, 3.4, 3.6, 'high', [.05, .06, -.06]);
    b(3.6, 2.7, .2, .32, 1.5, 1.4, 'accent');
    const wake = [
      [-3.9,4.2,-2.1,3.8,'body'],[-5.2,5.25,-3.6,3,'high'],
      [-6.6,5.65,-4.75,1.8,'rim'],[-7.7,6.45,-6.4,1.1,'high'],
      [-4.3,2.4,-3.7,2.1,'dark'],[-5.7,2.35,-4.8,1.35,'accent'],
      [3.7,1,-1.45,2.5,'body'],[4.9,.35,-2.6,1.8,'high'],
      [5.9,-.35,-3.65,1.1,'rim'],[6.9,-.25,-5,.65,'accent'],
    ];
    wake.forEach(([x,y,z,k,m], i) => {
      const j = x < 0 ? 'left' : 'right';
      const r = [.18 + i % 2 * .18, .24 - i % 3 * .15, .55 - i % 3 * .29];
      b(x,y,z,k,k * .8,k,m,r,j);
      if (k >= 2.4) b(x-.1,y+k*.37,z+.05,k*.76,k*.14,k*.79,'rim',r,j);
    });
    b(-3.7,6.45,-2.5,.75,.75,.75,'lit',[.4,.15,.54],'left');
    b(-6.8,3.7,-3.9,.65,.65,.65,'rim',[.2,.35,.3],'left');
    b(3,4.95,-3,.55,.55,.55,'high',[.3,.1,.6],'right');
  } else if (style === 2) {
    // Wedged plates stack like a moth folding its wings into a dry seed husk.
    b(0,4.55,0,6.7,1.05,4.6,'high',[0,.03,.05]);
    b(1,5.2,-.25,4,.65,3,'body');
    for (const sign of [-1,1]) {
      const j = sign < 0 ? 'left' : 'right';
      for (let n=0; n<4; n++) {
        const x=sign*(3.25+n*.94), y=2.65-sign*(.55+n*.82), z=-.65-n*.68;
        const r=[-.15,-sign*.29,.52];
        b(x,y,z,1.7,3.15-n*.43,3.65-n*.45,n%2?'body':'high',r,j);
        b(x+.12,y+.23,z+1.71-n*.22,1.02,.36,.33,'dark',r,j);
      }
    }
    b(-2.2,4.2,2.62,1.3,.45,.4,'accent',[0,0,.2]);
    b(1,4.35,2.64,2.5,.44,.4,'accent',[0,0,.05]);
    b(-.4,.68,2.5,3.7,.45,.45,'high');
    b(3.09,2.2,-.4,.38,1.7,2.3,'rim');
    b(3.3,2.22,-.18,.2,.3,1.45,'dark');
  } else {
    b(0,4.9,0,4.8,.85,3.9,'dark',[0,.06,.12]);
    b(0,4.43,-.1,4,.45,3.6,'lit');
    b(0,.27,-.25,4,.75,3.55,'high');
    for (const sign of [-1,1]) {
      const j=sign<0?'left':'right';
      const y=2.5-sign*.9;
      b(sign*3.48,y,-.4,.65,2.8,2.9,'lit',[0,0,.1],j);
      b(sign*4.25,y+.18,-.5,.92,3.6,3.7,'dark',[.05,sign*.15,.22],j);
      b(sign*4.95,y-sign*1.6,-2.3,2,.8,2.4,'high',[.15,.18,.4],j);
      b(sign*5.6,y-sign*2.35,-3,1.4,2.2,.72,'dark',[.2,sign*.24,.44],j);
      b(sign*6.45,y-sign*2.9,-4.1,.7,.7,.7,'accent',[.25,.25,.35],j);
      b(sign*4.22,y+1.78,-.2,1.05,.35,2.6,'rim',[0,0,.17],j);
      b(sign*3.5,y-sign*1.9,-2.1,.5,.5,.5,'lit',[.1,.12,.43],j);
    }
    b(0,2.4,-2.6,2.7,2.7,1.25,'lit',[0,0,.76]);
    b(0,2.6,-3.45,2.3,2.3,.8,'dark',[0,0,.76]);
  }
}

function gate(b, style) {
  // The lintel projects past both jambs. Feet and hinge bands wrap to the rear.
  for (const sign of [-1,1]) {
    const x=sign*8, leg=sign<0?'left':'right';
    b(x,4.45,0,6.4,7.3,7.7,'dark',null,leg);
    b(x,2,1,7.7,3.5,10.4,'body',null,leg);
    b(x,1,2.8,8.5,2,8,'high',null,leg);
    b(x,5.65,0,7,1.45,8.2,'rim',null,leg);
  }
  b(0,16.3,-1.6,24,18.3,9,'dark');
  for (const sign of [-1,1]) {
    b(sign*5.4,15.9,2,10.3,17.4,8,'body');
    b(sign*5.4,15.15,6,8.6,14.4,1.2,'dark');
    b(sign*5.4,14.9,6.6,7.3,12.6,.9,'body');
    b(sign*12,15.7,-.4,3.1,16.2,12.7,'high');
    b(sign*12,8.6,-.3,4.25,3,14,'body');
    b(sign*12.2,23.1,-.3,4.2,3.4,13.8,'body');
    b(sign*5.9,21.5,7.1,5,3.5,1.4,'socket');
    b(sign*5.9,21.75,8,2.3,2,.6,'eye');
    b(sign*6,23.2,7.1,6.6,1.25,2.25,'high',[0,0,sign*.065]);
  }
  b(0,25.25,-.2,28,3.85,14.3,'body');
  b(0,27.15,-.4,29.3,1.35,14.9,'high');
  b(0,28.17,-.55,24.5,.85,12.7,'rim');
  b(0,12.3,6.54,1.1,8.5,.7,'accent');
  if (style === 1) {
    b(0,17.2,7.55,5.8,5.8,2.1,'socket',[0,0,.785]);
    b(0,17.2,8.72,4.45,4.45,1.75,'high',[0,0,.785]);
    b(0,17.3,9.78,2.8,2.8,.8,'lit',[0,0,.785]);
    b(0,16.95,10.27,1.05,2,.4,'socket');
    b(0,10.95,7.17,.54,6.65,.42,'lit');
    for(const side of [-1,1]){
      b(side*11.87,18.05,6.07,.6,6,.45,'lit');
      b(side*11.87,13.85,6.07,.6,1.6,.45,'accent');
    }
    for (const sign of [-1,1]) {
      b(sign*8.9,13.75,7.23,1.5,8.8,.8,'high',[0,0,-sign*.09]);
      b(sign*10.8,25.2,7.05,3,2.65,2,'high',[0,0,sign*.14]);
      b(sign*12.6,18.3,-2,2.45,8.1,4.1,'body',[sign*.12,0,sign*.07]);
      b(sign*13.9,18.7,-2.1,.85,6.3,1.3,'accent',[sign*.12,0,sign*.07]);
      b(sign*8,26.8,7.35,6.2,.65,.65,'rim');
    }
    b(0,26,6.9,4.5,4.5,2.6,'body',[0,0,.785]);
    b(0,26.5,8.4,2,2,.7,'rim',[0,0,.785]);
  } else if (style === 2) {
    for (const sign of [-1,1]) {
      b(sign*5.45,16.1,7.65,9.2,2.4,1.6,'high');
      for (const y of [10.6,13,18.4]) {
        b(sign*(y===13?5.5:6.7),y,7.2,y===13?6.6:4.7,.58,.65,'dark');
      }
      for (const y of [11.3,18.5,25]) b(sign*12.25,y,-.3,3.8,1.15,13.5,'dark');
      b(sign*3.1,26,7.15,5.5,2,1.7,'body',[0,0,sign*.12]);
    }
    b(.4,16.2,8.75,5.6,5.7,2,'dark');
    b(.4,16,10.05,4.3,3.9,1.2,'high');
    b(.4,16.45,10.85,2.15,1.55,.65,'socket');
    b(.4,15.45,10.85,.88,1.6,.65,'socket');
  } else {
    // A clamped vault: one strip of light peeks around each hovering guard.
    b(0,16,7.35,2,15,.8,'lit');
    for (const sign of [-1,1]) {
      b(sign*9,13.1,7.5,2.6,8.4,1.3,'high',[0,0,-sign*.16]);
      b(sign*14.15,16.3,-.4,1.4,10.4,8.5,'accent');
      b(sign*15.65,16.45,-.5,1.9,12.3,10.2,'dark',[.07,0,sign*.045]);
      b(sign*15.8,22.7,-.5,2.3,.8,9.4,'rim');
    }
    b(0,16.4,8.7,7.3,7.3,1.55,'socket',[0,0,.785]);
    b(0,16.4,9.7,5.35,5.35,1,'lit',[0,0,.785]);
    b(0,16.4,10.5,4.25,4.25,.8,'dark',[0,0,.785]);
    b(0,16.4,11.1,1.15,2.65,.55,'accent');
  }
}

function cricket(b, style) {
  // Bent jumping legs, a short abdomen and a tilted pair of feelers make a cricket.
  b(0,3,-.65,3.3,2.65,4.7,'dark');
  b(0,3.85,-.6,3.45,1.85,3.65,'body');
  b(0,3,-3.05,2.55,1.95,1.8,'high',[.15,0,0]);
  b(0,3.1,-4,1.65,1.25,.8,'lit',[.15,0,0]);
  b(0,4.65,2,3.75,2.85,2.65,'body',[-.08,0,.04]);
  b(0,3.85,3.15,2.45,.85,1.2,'high',[-.1,0,0],'jaw');
  b(0,3.63,3.78,1.15,.26,.23,'dark',null,'jaw');
  b(0,6.12,1.87,2.4,.55,2,'high');
  for (const sign of [-1,1]) {
    const wing=sign<0?'left':'right', feeler=sign<0?'antennaL':'antennaR';
    b(sign*1.48,5.12,2.99,1.28,1.66,1.28,'high',[0,sign*.16,0]);
    b(sign*1.56,5.18,3.45,1.06,1.32,.93,'socket',[0,sign*.16,0]);
    b(sign*1.43,5.5,3.98,.38,.38,.18,'white');
    b(sign*.92,6.48,2.21,.43,1.75,.48,'dark',[.16,0,-sign*.24],feeler);
    b(sign*1.5,7.74,2.57,.46,1.48,.45,'body',[.37,0,-sign*.45],feeler);
    b(sign*1.92,8.62,2.91,.80,.85,.82,'lit',[.37,0,-sign*.45],feeler);
    b(sign*1.72,2.65,-.47,.85,2.9,1.1,'high',[-.67,0,-sign*.38]);
    b(sign*2.34,2.55,-1.75,.62,3.2,.68,'body',[.65,0,-sign*.18]);
    b(sign*2.61,1.14,-2.87,.74,.5,1.32,'dark');
    b(sign*1.47,2.69,1.42,.5,1.5,.55,'body',[-.44,0,sign*.32]);
    b(sign*1.73,2.03,1.95,.7,.4,1.04,'high');
    if (style === 1) {
      // Small, folded elytra with a single bevel and a forward shoulder.
      const r=[-.13,sign*.24,-sign*.13];
      b(sign*1.43,4.27,-1.18,1.7,.85,4.5,'high',r,wing);
      b(sign*1.5,4.68,-.93,1.04,.26,3.8,'rim',r,wing);
      b(sign*1.72,4.55,-.55,.4,.4,2.2,'accent',r,wing);
      b(sign*1.82,3.91,-3.17,.92,.6,1.4,'body',r,wing);
    } else if (style === 2) {
      const r=[-.11,sign*.29,-sign*.09];
      b(sign*1.65,4.26,-1.35,1.75,.8,4.7,'high',r,wing);
      b(sign*1.63,4.71,-1.23,.37,.22,4,'dark',r,wing);
      for (const z of [-2.18,-.97,.2]) {
        b(sign*1.66,4.74+(z+.97)*.1,z,.9,.22,.33,'body',[-.11,sign*.52,0],wing);
      }
    } else {
      const r=[-.19,sign*.38,-sign*.23];
      b(sign*1.38,4.28,-1.24,1.13,.53,4.5,'lit',r,wing);
      b(sign*2.12,4.63,-1.15,1.32,.65,3.3,'dark',r,wing);
      b(sign*2.36,4.02,-3.26,.98,.45,1.28,'rim',r,wing);
      b(sign*1.86,5.06,-.75,.5,.26,2.3,'high',r,wing);
    }
  }
  if (style === 2) b(0,5.98,2.4,.8,.42,1.8,'accent');
  if (style === 3) b(0,3.15,-4.52,1.22,1.22,.55,'accent',[0,0,.785]);
}
