// Issue #608: the tree's roots crossing the air of rooms on floors 1 to 5, seen from inside the room.
// For each floor asked, the room with the most root at body height is chosen, and the player stands just inside the
// door farthest from the roots, looking at them. Interface and hands hidden.
//   node scripts/roots-volume-capture.mjs <seed number> <floor>[:<room id>] [...]   (a room id picks that room)
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { startRecording } from './recording.mjs';

const [seedArg, ...floorArgs] = process.argv.slice(2);
const seedNumber = Number(seedArg ?? 42), picks = (floorArgs.length ? floorArgs : ['1', '3', '5']).map(a => a.split(':').map(Number));
const floors = picks.map(([k]) => k);
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const { encodeSeed } = await server.ssrLoadModule('/src/core/seed.ts');
const seed = encodeSeed(seedNumber);
const url = server.resolvedUrls.local[0] + '?test&seed=' + seed;
let browser, rec;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  rec = await startRecording(browser, {
    feature: 'roots-volume', slug: `seed-${seedNumber}-floors-${picks.map(p => p.join('r')).join('-')}`, issue: 608,
    title: `Roots crossing rooms, seed ${seedNumber}, floors ${floors.join(', ')}`,
    description: 'For each floor, the room with the most root at body height, seen from just inside its door farthest from the roots. Info capture for the owner: no assertion beyond the game loading.',
    seed, url, navigate: false, designDoc: 'docs/design/built/levels/README.md',
  });
  const page = rec.page;
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => window.S?.game?.floors.has(0), null, { timeout: 180000 });
  await page.locator('#play').click();
  await page.addStyleTag({ content: 'body > :not(canvas#game) {visibility:hidden !important}' });
  const views = [];
  for (const [k, roomId] of picks) {
    const view = await page.evaluate(([k, roomId]) => {
      const g = window.S.game;
      g.paused = true;
      for (let f = 1; f <= k; f++) if (!g.floors.has(f)) g.carve(f);
      const f = g.floors.get(k), w = g.dw, ROOT = 44;
      let best = null;
      for (const r of f.rooms) {
        if (roomId !== undefined && r.id !== roomId) continue;
        let n = 0, sx = 0, sy = 0, sz = 0;
        for (let row = 0; row < r.d; row++) for (let col = 0; col < r.w; col++) {
          if (!r.open[col + row * r.w]) continue;
          for (let y = r.y0; y < r.y0 + r.height; y++) if (w.get(r.x0 + col, y, r.z0 + row) === ROOT) {
            const body = y < r.y0 + 3 ? 1 : 0;
            n += body; sx += r.x0 + col + 0.5; sy += y + 0.5; sz += r.z0 + row + 0.5;
            n += 0.25;
          }
        }
        if (n > 0 && (!best || n > best.n)) best = { n, r, c: [sx, sy, sz] };
      }
      if (!best) return null;
      const { r } = best, total = best.n;
      let count = 0;
      for (let row = 0; row < r.d; row++) for (let col = 0; col < r.w; col++) for (let y = r.y0; y < r.y0 + r.height; y++)
        if (r.open[col + row * r.w] && w.get(r.x0 + col, y, r.z0 + row) === ROOT) count++;
      const c = best.c.map(v => v / count);
      // the door positions of the home cell (standing in the doorway), the one farthest from the roots' centre
      const spots = { W: [r.hx - 0.6, r.hz + 3.5], E: [r.hx + 13.6, r.hz + 3.5], N: [r.hx + 6.5, r.hz - 0.6], S: [r.hx + 6.5, r.hz + 7.6] };
      const open = s => { const [x, z] = spots[s]; return w.get(Math.floor(x), r.y0, Math.floor(z)) === 0 && w.get(Math.floor(x), r.y0 + 1, Math.floor(z)) === 0; };
      const sides = (Object.keys(r.doors).length ? Object.keys(r.doors) : Object.keys(spots)).filter(open);
      if (!sides.length) return null;
      let at = null, far = -1;
      for (const s of sides) { const [x, z] = spots[s], d = Math.hypot(x - c[0], z - c[2]); if (d > far) { far = d; at = [x, z, s]; } }
      const p = g.player, eye = r.y0 + 1.6;
      p.body.x = at[0]; p.body.z = at[1]; p.body.y = r.y0;
      p.body.vx = p.body.vy = p.body.vz = 0;
      p.yaw = Math.atan2(-(c[0] - at[0]), -(c[2] - at[1]));
      p.pitch = Math.max(-0.5, Math.min(0.5, Math.atan2(c[1] - eye, far))) * 0.6;
      p.walkPhase = 0;
      g.hands.scene.visible = false;
      return { floor: k, room: r.id, template: r.template, door: at[2], rootVoxels: count, weight: total, at: [at[0], r.y0, at[1]], look: c.map(v => +v.toFixed(1)) };
    }, [k, roomId]);
    if (!view) { rec.step(`floor ${k}: no room with roots`); continue; }
    await page.waitForTimeout(3500);
    const label = `seed-${seedNumber}-floor-${k}-${view.template}`;
    rec.step(`${label}: room ${view.room}, from door ${view.door}, ${view.rootVoxels} root voxels`);
    await rec.shot(label);
    views.push(view);
  }
  if (errors.length) throw new Error(errors.join('\n'));
  await rec.finish({ result: 'info', run: { seedNumber, views } });
  console.log(rec.dir);
  console.log(JSON.stringify(views, null, 1));
} catch (error) {
  if (rec) await rec.finish({ result: 'fail', failure: String(error) });
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
