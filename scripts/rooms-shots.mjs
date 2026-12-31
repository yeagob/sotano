import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)('playwright');
const words = process.argv.slice(2).flatMap(a => a.split(',')).filter(Boolean);
const floors = words.filter(w => /^\d$/.test(w)).map(Number), only = words.filter(w => !/^\d$/.test(w));
const out = join(root, '.local/rooms/shots');
mkdirSync(out, { recursive: true });

const server = await createServer({ root, logLevel: 'error', server: { port: 0, hmr: false, watch: null }, cacheDir: join(root, `node_modules/.vite-rooms-${process.pid}`) });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const started = new Date(), errors = [], shots = [];
try {
  const page = await (await browser.newContext({ viewport: { width: 740, height: 416 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true })).newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${server.resolvedUrls.local[0]}?test&seed=1`, { waitUntil: 'load', timeout: 300000 });
  await page.waitForFunction(() => window.S?.game?.floors?.has(0), null, { timeout: 300000 });
  await page.evaluate(() => document.querySelector('#play')?.click());
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: 'body > *:not(#game), body > *:not(#game) *{visibility:hidden!important}' });
  await page.evaluate(async () => {
    const [{ ROOM_TEMPLATES }, { FLOOR_DESIGNS, versionsOf }] = await Promise.all([import('/src/content/rooms.ts'), import('/src/content/floors/index.ts')]);
    const all = [...ROOM_TEMPLATES], chosen = ['normal', 'path', 'challenge'], left = new Map();
    const filler = { id: 'filler', types: chosen, weight: 1e-6, rows: Array(7).fill('.............') };
    window.__rooms = {
      want: (k, only) => {
        left.clear();
        for (const t of FLOOR_DESIGNS.find(d => d.floor === k).rooms.flatMap(versionsOf)) if (!only.length || only.includes(t.id) || only.includes(t.family)) left.set(t.id, t);
        return left.size;
      },
      next: (k, seed) => {
        const g = window.S.game;
        ROOM_TEMPLATES.splice(0, ROOM_TEMPLATES.length, ...[...left.values()].map(t => ({ ...t, family: undefined, weight: 1 })), filler, ...all.filter(t => !t.types.some(q => chosen.includes(q))));
        g.newRun(seed);
        for (let i = 1; i <= k; i++) if (!g.floors.has(i)) g.carve(i);
        g.activate(k);
        g.player.invulnT = 1e9;
        g.fovNow = 88;
        for (const v of Object.values(g.hands)) if (v?.isObject3D) v.visible = false;
        const rooms = g.floors.get(k).rooms.filter(r => left.delete(r.template));
        for (const r of g.floors.get(k).rooms) { const s = g.roomState.get(r.id); if (s) s.cleared = true; }
        return { left: left.size, rooms: rooms.map(r => ({ id: r.id, t: r.template, x: r.x0, y: r.y0, z: r.z0, w: r.w, d: r.d, h: r.height, a: r.ambience, hx: r.hx, hz: r.hz, doors: Object.keys(r.doors) })) };
      },
      view: r => {
        const w = window.S.game.world, tops = [], F = Math.floor;
        for (let z = 0; z < r.d; z++) for (let x = 0; x < r.w; x++) { let y = r.y + r.h - 1; while (y > r.y - 3 && !w.get(r.x + x, y, r.z + z)) y--; tops.push([r.x + x + 0.5, y + 1.15, r.z + z + 0.5]); }
        const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 5); for (let i = 1; i < n; i++) if (w.get(...a.map((v, q) => F(v + (b[q] - v) * i / n)))) return false; return true; };
        const c = [r.x + r.w / 2, r.y - 0.5, r.z + r.d / 2];
        let best = null;
        for (const h of [Math.min(5.6, r.h - 1.3), 3.6]) for (let x = 0.7; x < r.w; x += (r.w - 1.4) / 6) for (let z = 0.7; z < r.d; z += (r.d - 1.4) / 4) {
          const e = [r.x + x, r.y + h, r.z + z];
          if (w.get(...e.map(F)) || w.get(F(e[0]), F(e[1] - 1), F(e[2]))) continue;
          for (const k of [0.15, 0.4]) {
            const t = [c[0] + (c[0] - e[0]) * k, c[1], c[2] + (c[2] - e[2]) * k], f = t.map((v, i) => v - e[i]), L = Math.hypot(...f);
            let n = 0;
            for (const q of tops) { const v = q.map((u, i) => u - e[i]), V = Math.hypot(...v); if (V >= 1.2 && (v[0] * f[0] + v[1] * f[1] + v[2] * f[2]) / V / L >= 0.66 && clear(e, q)) n++; }
            if (!best || n > best.n) best = { n, from: [e[0], e[1] - 1.6, e[2]], to: t };
          }
        }
        const side = { N: [6.5, 0.8], S: [6.5, 6.2], W: [0.8, 3.5], E: [12.2, 3.5] }[r.doors[0]] ?? [6.5, 6.2];
        const eye = [r.hx + side[0], r.y, r.hz + side[1]];
        return [best, { from: eye, to: [c[0], r.y + 1.2, c[2]] }];
      },
      hold: ({ from, to }) => {
        const g = window.S.game, p = g.player;
        clearInterval(window.__h);
        const tick = () => {
          Object.assign(p.body, { x: from[0], y: from[1], z: from[2], vx: 0, vy: 0, vz: 0 });
          p.invulnT = 1e9;
          const dx = to[0] - from[0], dy = to[1] - from[1] - 1.6, dz = to[2] - from[2];
          p.yaw = Math.atan2(-dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz));
        };
        tick();
        window.__h = setInterval(tick, 8);
      },
      settle: async frames => {
        const g = window.S.game;
        for (let i = 0; i < 60; i++) { for (let j = 0; j < 20; j++) g.chunks.update(); if (!g.chunks.busy && i > 2) break; await new Promise(q => setTimeout(q, 40)); }
        for (let i = 0; i < frames; i++) await new Promise(q => requestAnimationFrame(q));
      },
    };
  });
  for (const k of floors.length ? floors : [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    if (!await page.evaluate(([k, only]) => window.__rooms.want(k, only), [k, only])) continue;
    for (let seed = 1; seed <= 40; seed++) {
      const { left, rooms } = await page.evaluate(([k, s]) => window.__rooms.next(k, s), [k, seed * 7717]);
      for (const r of rooms) {
        const views = await page.evaluate(r => window.__rooms.view(r), r);
        const files = [];
        for (const [i, v] of views.entries()) {
          await page.evaluate(v => window.__rooms.hold(v), v);
          await page.evaluate(n => window.__rooms.settle(n), i ? 4 : 6);
          const file = join(out, `${k}-${r.t}-${i ? 'door' : 'above'}.png`);
          await page.screenshot({ path: file });
          files.push(file);
        }
        execFileSync('montage', [...files, '-tile', '2x1', '-geometry', '+4+4', '-background', '#111', '-fill', '#eee', '-title', `${k} · ${r.t} · ${r.a ?? ''} · ${r.w}x${r.d}x${r.h}`, join(out, `${k}-${r.t}.png`)], { stdio: 'ignore' });
        shots.push(`${k}-${r.t}.png`);
        console.log(`${k} ${r.t}`);
      }
      if (!left) break;
    }
  }
} finally {
  await browser.close();
  await server.close();
}
writeFileSync(join(out, `metadata-${floors.join('') || 'all'}.json`), JSON.stringify({
  title: 'Every room of each floor, from above and from a door', feature: { slug: 'rooms', designDoc: 'docs/architecture/ROOMS.md' }, issue: 1418,
  startedAt: started.toISOString(), durationSeconds: Math.round((Date.now() - started) / 1000), url: '?test&seed=1', viewport: '740x416, touch',
  result: errors.length ? 'fail' : 'pass', failure: errors.join('; ') || null, files: shots,
}, null, 1));
for (const e of errors) console.log(`✗ ${e}`);
process.exit(errors.length ? 1 : 0);
