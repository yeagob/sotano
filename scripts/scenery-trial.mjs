import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const [mode, out, ...picks] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const phone = mode === 'phone';
const server = await createServer({ logLevel: 'error', server: { port: 0, hmr: false, watch: null }, cacheDir: `node_modules/.vite-trial-${process.pid}` });
await server.listen();
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext(phone ? { viewport: { width: 740, height: 416 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 960, height: 540 }, deviceScaleFactor: mode === 'list' ? 0.6 : 1.5 });
const page = await ctx.newPage(), errors = [], report = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (/Shader Error|VALIDATE/.test(m.text())) errors.push(m.text()); });
const STATES = { before: {}, tiles: { tiles: true, tint: true }, step: { tiles: true, tint: true, frames: true, plants: true, rubble: true }, plants: { plants: true }, arches: { arches: true }, windows: { windows: true }, rubble: { rubble: true }, chosen: { tiles: true, tint: true, plants: true, arches: true, rubble: true } };
try {
  await page.goto(`${server.resolvedUrls.local[0]}?test&seed=1`, { timeout: 300000 });
  await page.waitForFunction(() => window.S?.game?.floors?.has(0), null, { timeout: 300000 });
  await page.evaluate(() => document.querySelector('#play')?.click());
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: 'body > *:not(#game), body > *:not(#game) *{visibility:hidden!important}' });
  await page.evaluate(() => {
    const g = window.S.game;
    g.newRun(7717);
    for (let i = 1; i <= 9; i++) if (!g.floors.has(i)) g.carve(i);
    window.T = {
      floor: k => {
        g.activate(k); g.player.invulnT = 1e9;
        for (const v of Object.values(g.hands)) if (v?.isObject3D) v.visible = false;
        for (const r of g.floors.get(k).rooms) { const s = g.roomState.get(r.id); if (s) s.cleared = true; }
        return g.floors.get(k).rooms.map(r => ({ id: r.id, t: r.template, a: r.ambience, w: r.w, d: r.d }));
      },
      stand: (k, id, corner, pitch) => {
        const r = g.floors.get(k).rooms.find(q => q.id === id), p = g.player, w = g.world;
        const inset = 1.5, spots = [[r.x0 + inset, r.z0 + inset], [r.x0 + r.w - inset, r.z0 + inset], [r.x0 + inset, r.z0 + r.d - inset], [r.x0 + r.w - inset, r.z0 + r.d - inset]];
        const [x, z] = spots[corner];
        let y = r.y0; while (w.get(Math.floor(x), y, Math.floor(z)) && y < r.y0 + r.height - 2) y++;
        const tx = r.x0 + r.w / 2, tz = r.z0 + r.d / 2;
        clearInterval(window.__h);
        const tick = () => { Object.assign(p.body, { x, y, z, vx: 0, vy: 0, vz: 0 }); p.invulnT = 1e9; p.yaw = Math.atan2(-(tx - x), -(tz - z)); p.pitch = pitch; };
        tick(); window.__h = setInterval(tick, 8);
      },
      look: async s => {
        window.__look = { tiles: !!s.tiles, tint: !!s.tint, frames: !!s.frames };
        g.scene.traverse(o => { if (o.name?.startsWith('trial-')) { o.visible = !!s[o.name.slice(6)]; if (o.name === 'trial-arches') o.material = g.chunks.material; } });
        const t0 = performance.now();
        g.chunks.remeshAll?.();
        for (let i = 0; i < 400; i++) { for (let j = 0; j < 20; j++) g.chunks.update(); if (!g.chunks.busy && i > 2) break; await new Promise(q => setTimeout(q, 30)); }
        for (let i = 0; i < 5; i++) await new Promise(q => requestAnimationFrame(q));
        return Math.round(performance.now() - t0);
      },
      stats: async () => {
        const i = g.renderer.info, one = () => new Promise(q => requestAnimationFrame(q));
        i.autoReset = false;
        await one(); i.reset(); await one();
        const s = { calls: i.render.calls, triangles: i.render.triangles };
        i.autoReset = true;
        return s;
      },
    };
  });
  if (mode === 'list') for (const k of picks.map(Number)) {
    const rooms = await page.evaluate(k => window.T.floor(k), k);
    await page.evaluate(() => window.T.look({}));
    for (const r of rooms) for (const c of [0, 3]) {
      await page.evaluate(([k, id, c]) => window.T.stand(k, id, c, -0.12), [k, r.id, c]);
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${out}/${k}-${r.id}-${c}.png` });
      console.log(k, r.id, c, r.t, r.a);
    }
  } else for (const pick of picks) {
    const [k, id, c, states = 'before,chosen', pitch = '-0.1'] = pick.split(':');
    await page.evaluate(k => window.T.floor(k), +k);
    await page.evaluate(([k, id, c, q]) => window.T.stand(k, id, c, q), [+k, +id, +c, +pitch]);
    for (const s of states.split(',')) {
      const ms = await page.evaluate(s => window.T.look(s), STATES[s]);
      await page.waitForTimeout(400);
      const stats = await page.evaluate(() => window.T.stats());
      await page.screenshot({ path: `${out}/${k}-${id}-${c}-${s}.png` });
      report.push({ k, id, c, s, ms, ...stats });
      console.log(JSON.stringify(report.at(-1)));
    }
  }
} finally { await browser.close(); await server.close(); }
writeFileSync(`${out}/metadata-${mode}-${picks[0].split(':').slice(0, 3).join('-')}.json`, JSON.stringify({ title: 'Scenery trial: before and after', issue: null, date: new Date().toISOString(), seed: 7717, result: errors.length ? 'fail' : 'info', failure: errors.join('; ') || null, report }, null, 1));
for (const e of errors) console.log('ERR', e.slice(0, 400));
process.exit(0);
