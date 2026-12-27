const { chromium } = require('playwright'); const fs = require('fs');
const R = process.env.ROOT, J = JSON.parse(fs.readFileSync('script.json')), url = f => 'file://' + (f.startsWith('/') ? f : __dirname + '/' + f);
const T = {
  es: { ver: 'VERSIÓN 0.6.1', free: 'Gratis en tu navegador', cards: [
    ['cover', 'Presencias', 'Diez seres con cuerpo, historia y hogar. Guardianes del cielo renacidos. Y el gran gusano, listo para cabalgar.'],
    ['presences', 'Diez Presencias', 'Cada una con su cuerpo, su historia y su casa.'],
    ['worm', 'Cabalga el gran gusano', 'Camina por su lomo, llega a su cabeza, cálmalo y guíalo.'],
    ['sky', 'Los guardianes del cielo', 'Lo negativo choca contra su escudo. Lo positivo les hace sonreír.'],
    ['bestiary', 'Tu bestiario', 'Cada ser que ves de verdad se queda contigo.'],
    ['clouds', 'Tu partida sigue contigo', 'Las partidas de versiones anteriores despiertan en las nubes.']] },
  en: { ver: 'VERSION 0.6.1', free: 'Free in your browser', cards: [
    ['cover', 'Presences', 'Ten beings with a body, a story and a home. The sky’s guardians, reborn. And the great worm, ready to ride.'],
    ['presences', 'Ten Presences', 'Each with its own body, story and home.'],
    ['worm', 'Ride the great worm', 'Walk along its back, reach its head, calm it and guide it.'],
    ['sky', 'The guardians of the sky', 'The negative breaks on their shield. The positive makes them smile.'],
    ['bestiary', 'Your bestiary', 'Every being you truly see stays with you.'],
    ['clouds', 'Your run stays with you', 'Runs from earlier versions wake up in the clouds.']] },
};
const order = ['gardener', 'mender', 'child', 'elder', 'cartographer', 'listener', 'echo', 'boundary', 'trickster', 'wanderer'];
const Y = { gardener: 60, mender: 38, child: 88, elder: 48, cartographer: 12, listener: 10, echo: 10, boundary: 36, trickster: 14, wanderer: 34 };
const SZ = { 'x-16x9': [1600, 900], 'instagram-4x5': [1080, 1350] };
const D = { h: process.env.HD ?? 'h', v: process.env.VD ?? 'v' };
const img = (f, x = '') => `<div class="im" style="background-image:url('${url(f)}');${x}"></div>`;
const art = (k, wide, lang) => {
  const d = wide ? D.h : D.v, fr = (n, i) => `${d}/${n}/${String(i).padStart(4, '0')}.jpg`;
  if (k === 'cover') return img(wide ? fr('worm-breach', 30) : fr('home-wanderer', 40));
  if (k === 'worm') return img(wide ? fr('worm-cruise', 30) : fr('worm-breach', 30));
  if (k === 'clouds') return img(fr('cloud', 60));
  if (k === 'sky') return `<div class="two ${wide ? 'row' : 'col'}">${img(`${D.h}/elephant-shield/0034.jpg`)}${img(`${D.h}/panda-positive/0040.jpg`, 'background-position:36% 60%')}</div>`;
  if (k === 'bestiary') return img(`${wide ? D.h : D.v}/bestiary-${lang}/0000.jpg`, wide ? 'background-size:112% auto;background-position:50% 0' : 'background-size:78% auto;background-position:50% 128px;background-repeat:no-repeat');
  return `<div class="grid ${wide ? 'g5' : 'g2'}">${order.map(w => `<div class="cell">${img(`${D.v}/home-${w}/0010.jpg`, `background-size:100% auto;background-position:50% ${Y[w]}%`)}<b>${J.names[lang][w]}</b></div>`).join('')}</div>`;
};
const EDGE = {
  es: { opening: ['THE ROOTS', 'Presencias', 'Versión 0.6.1'], closing: ['Juega gratis', 'en tu navegador', 'theroots.localplayer.dev'] },
  en: { opening: ['THE ROOTS', 'Presences', 'Version 0.6.1'], closing: ['Play free', 'in your browser', 'theroots.localplayer.dev'] },
};
const edge = (kind, lang, w, h) => {
  const [a, c, d] = EDGE[lang][kind], u = w / (w > h ? 1920 : 1080), m = kind === 'opening';
  return `<!doctype html><meta charset=utf8><style>
@font-face{font-family:P;src:url('${url('fonts/pixelify.ttf')}')}@font-face{font-family:I;src:url('${url('fonts/Inter-Bold.otf')}')}
*{box-sizing:border-box;margin:0}body{width:${w}px;height:${h}px;background:#0e0b10;overflow:hidden;position:relative;color:#ede4d0;text-align:center}
.bg{position:absolute;inset:${-20 * u}px;background:url('${url('umbral-bg.png')}') 50% 100%/cover;filter:blur(${5 * u}px) brightness(.6)}
.box{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${30 * u}px;padding:${60 * u}px}
.a{font:400 ${(m ? 70 : w > h ? 150 : 130) * u}px/1 P;color:${m ? '#ede4d0' : '#f2c14e'};letter-spacing:${m ? 10 * u : 0}px}.c{font:400 ${(m ? (w > h ? 190 : 160) : 84) * u}px/1 P;color:${m ? '#f2c14e' : '#ede4d0'}}.l{width:${220 * u}px;height:${7 * u}px;background:#f2c14e}.d{font:700 ${(m ? 50 : 58) * u}px/1.2 I;color:#ede4d0}
</style><div class=bg></div><div class=box><div class=a>${a}</div><div class=c>${c}</div><div class=l></div><div class=d>${d}</div></div>`;
};
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--allow-file-access-from-files'] });
  for (const lang of ['es', 'en']) for (const [s, [w, h]] of Object.entries(SZ)) {
    fs.mkdirSync(`cards/${lang}/${s}`, { recursive: true }); const p = await b.newPage({ viewport: { width: w, height: h } }), wide = w > h;
    for (const [i, [k, title, text]] of T[lang].cards.entries()) {
      fs.writeFileSync('card.html', `<!doctype html><meta charset=utf8><style>
@font-face{font-family:P;src:url('${url('fonts/pixelify.ttf')}')}@font-face{font-family:I;src:url('${url('fonts/Inter-Medium.otf')}');font-weight:500}@font-face{font-family:I;src:url('${url('fonts/Inter-Bold.otf')}');font-weight:700}
*{box-sizing:border-box;margin:0}body{width:${w}px;height:${h}px;background:#0e0b10;color:#ede4d0;font:500 ${wide ? 30 : 36}px/1.35 I;overflow:hidden;position:relative}
.art{position:absolute;inset:0;${k === 'presences' || k === 'sky' ? `bottom:${wide ? 235 : 290}px` : ''}}.im{width:100%;height:100%;background-size:cover;background-position:center}.two{display:flex;height:100%;gap:6px}.col{flex-direction:column}.two .im{flex:1;min-height:0}
.grid{display:grid;height:100%;gap:6px}.g5{grid-template:repeat(2,1fr)/repeat(5,1fr)}.g2{grid-template:repeat(4,1fr)/repeat(20,1fr)}.cell{position:relative;overflow:hidden}.g2 .cell{grid-column:span 10}
.g2{grid-template:repeat(3,1fr)/repeat(12,1fr)}.g2 .cell{grid-column:span 4}.g2 .cell:nth-child(-n+4){grid-column:span 3}
.cell b{position:absolute;left:0;bottom:0;background:#0e0b10d9;color:#f2c14e;font:400 ${wide ? 25 : 27}px P;padding:5px 12px}
.shade{position:absolute;inset:auto 0 0 0;height:${wide ? 62 : 58}%;background:linear-gradient(#0e0b1000,#0e0b10e6 62%,#0e0b10)}
.txt{position:absolute;left:${wide ? 70 : 60}px;right:${wide ? 70 : 60}px;bottom:${wide ? 44 : 52}px}h1{font:400 ${wide ? 76 : 70}px/1 P;color:#f2c14e;margin-bottom:14px}.txt p{max-width:${wide ? 1050 : 960}px}
.foot{display:flex;justify-content:space-between;margin-top:${wide ? 18 : 26}px;font:700 ${wide ? 23 : 26}px I;color:#c4b8a3}.ver{position:absolute;top:${wide ? 36 : 44}px;left:${wide ? 70 : 60}px;font:400 ${wide ? 32 : 38}px P;background:#0e0b10d9;color:#ede4d0;padding:9px 18px;border-left:6px solid #f2c14e}
</style><div class=art>${art(k, wide, lang)}</div>${k === 'presences' || k === 'sky' ? '' : '<div class=shade></div>'}${k === 'presences' ? '' : `<div class=ver>THE ROOTS · ${T[lang].ver}</div>`}<div class=txt><h1>${title}</h1><p>${text}</p><div class=foot><span>${k === 'presences' ? 'THE ROOTS · ' + T[lang].ver : T[lang].free}</span><span>theroots.localplayer.dev</span></div></div>`);
      await p.goto(url('card.html')); await p.waitForTimeout(400); await p.screenshot({ path: `cards/${lang}/${s}/${i + 1}-${k}.png` });
    }
  }
  for (const lang of ['es', 'en']) for (const [dir, w, h] of [['x-16x9', 1600, 900], ['instagram-4x5', 1080, 1350], ['video-h', 1920, 1080], ['video-v', 1080, 1920]]) {
    fs.mkdirSync(`cards/${lang}/${dir}`, { recursive: true }); const p = await b.newPage({ viewport: { width: w, height: h } });
    for (const [kind, n] of [['opening', 0], ['closing', 7]]) {
      fs.writeFileSync('edge.html', edge(kind, lang, w, h)); await p.goto(url('edge.html')); await p.waitForTimeout(300); await p.screenshot({ path: `cards/${lang}/${dir}/${n}-${kind}.png` });
    }
  }
  await b.close();
})();
