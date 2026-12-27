import { chromium, devices } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { startRecording } from '../../scripts/recording.mjs';

const [mode = 'desktop', what = 'stills'] = process.argv.slice(2);
const seed = '4EAAAZGP', out = '.local/vigil/out/';
mkdirSync(out, { recursive: true });
const phone = mode === 'mobile';
const server = await createServer({ cacheDir: '.local/vite-vigil-' + mode + what, server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0] + '?test&lang=es&seed=' + seed;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
const { defaultBrowserType, ...device } = devices['iPhone 14 landscape'];
const rec = await startRecording(browser, {
  feature: 'vigil-proposal', slug: 'vigil-' + mode + '-' + what, issue: 1286, title: 'The Vigil in the Roots (' + mode + ')',
  description: 'Three proposed guides, their cards, the lap of the house and the death screen in the real floor 0.',
  designDoc: 'docs/design/not-built/presences/VIGIL.md', url, seed, navigate: false,
  ...(phone ? { context: device } : what === 'lap' ? { viewport: { width: 960, height: 540 } } : { viewport: { width: 1280, height: 720 }, context: { deviceScaleFactor: 2 } }),
});
const p = rec.page, errors = [];
p.setDefaultTimeout(240000);
p.on('pageerror', e => errors.push(e.message));

const save = async name => {
  await p.screenshot({ path: out + mode + '-' + name + '.png' });
  rec.element(name);
  console.log(mode, name);
};

try {
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.S?.game?.floors.has(0));
  await p.evaluate(() => document.querySelector('#play').click());
  await p.waitForTimeout(1500);
  const info = await p.evaluate(async () => {
    const g = window.S.game;
    const { VIGILS } = await import('/tools/vigil-proposal/models.ts');
    const { PRESENCE_BY_ID } = await import('/src/content/presences/index.ts');
    const { arrivalYaw } = await import('/src/game/checkpoint.ts');
    const f = g.floors.get(0);
    g.paused = true;
    for (let i = 0; i < 60; i++) g.step(1 / 60);
    g.frame = () => {};
    const base = PRESENCE_BY_ID.get('elder');
    const [sx, sy, sz] = f.spawn, yaw = arrivalYaw(f);
    const ahead = [-Math.sin(yaw), -Math.cos(yaw)], side = [Math.cos(yaw), -Math.sin(yaw)];
    const seat = { x: sx + ahead[0] * 3.3 + side[0] * 1.75, z: sz + ahead[1] * 3.3 + side[1] * 1.75 };
    const v = window.vigil = {
      f, seat, sy, yaw, being: null,
      put(id) {
        if (v.being) { v.being.alive = false; const old = g.enemies.viewOf(v.being.id); if (old) old.group.visible = false; }
        Object.assign(base, VIGILS.find(q => q.id === id), { id: 'elder' });
        const e = v.being = g.sandboxSpawn('elder', seat.x, sy, seat.z);
        Object.assign(e, { room: -1, spawning: 0, hidden: false, face: Math.atan2(sx - seat.x, sz - seat.z) });
        e.body.x = seat.x; e.body.y = sy; e.body.z = seat.z;
      },
      look(x, y, z, tx, ty, tz) {
        g.player.body.x = x; g.player.body.y = y; g.player.body.z = z;
        const eye = g.player.eye;
        g.player.yaw = Math.atan2(-(tx - eye.x), -(tz - eye.z));
        g.player.pitch = Math.atan2(ty - eye.y, Math.hypot(tx - eye.x, tz - eye.z));
      },
      draw(n = 12) {
        g.enemies.lastDt = 1 / 30; g.enemies.eye = g.player.eye;
        for (let i = 0; i < n; i++) if (v.being) g.enemies.draw(v.being);
        g.time += 1 / 30;
        g.drawBackdrop();
        g.presentRoomLighting(); g.updateDynamicLights();
        g.renderer.clear(); g.renderer.render(g.scene, g.camera);
      },
    };
    v.put('lantern');
    g.player.body.x = sx; g.player.body.y = sy; g.player.body.z = sz;
    g.player.yaw = yaw; g.player.pitch = -0.12;
    for (let i = 0; i < 400; i++) { g.drawBackdrop(); if (g.chunks.prepareBackdrop(g.camera, 60) && g.chunks.meshes.blocks.size) break; await new Promise(r => setTimeout(r, 20)); }
    return { spawn: f.spawn, yaw, rooms: f.rooms.map(r => [r.template, r.x0, r.y0, r.z0, r.x1, r.z1]), hands: Object.keys(g.hands).slice(0, 12) };
  });
  await p.addStyleTag({ content: '#fps,#fps-counter,.fps,#test-panel,.test-panel,#test-bench,#bench-toggle,#toast,#toasts,.toast{display:none!important}' });
  await p.evaluate(() => { for (const e of document.querySelectorAll('body *')) if (/^(FPS|Prueba$)/.test(e.textContent.trim()) && e.children.length < 3) e.style.setProperty('display', 'none', 'important'); });
  if (what === 'stills') {
    for (const id of ['candlestick', 'lantern', 'keeper']) {
      await p.evaluate(id => {
        const g = window.S.game, v = window.vigil;
        v.put(id);
        g.player.body.x = v.f.spawn[0]; g.player.body.z = v.f.spawn[2]; g.player.body.y = v.sy;
        g.player.yaw = v.yaw; g.player.pitch = -0.12;
        v.draw(30);
      }, id);
      await save('spawn-' + id);
      await p.evaluate(() => {
        const g = window.S.game, v = window.vigil, [x, , z] = v.f.spawn;
        const k = 0.42;
        v.look(x + (v.seat.x - x) * k, v.sy, z + (v.seat.z - z) * k, v.seat.x, v.sy + 0.75, v.seat.z);
        v.draw(30);
      });
      await save('near-' + id);
    }
  }
  if (what === 'words') {
    const near = () => p.evaluate(() => {
      const v = window.vigil, [x, , z] = v.f.spawn, k = 0.3;
      v.look(x + (v.seat.x - x) * k, v.sy, z + (v.seat.z - z) * k, v.seat.x, v.sy + (innerHeight < 450 ? 1.35 : 0.45), v.seat.z);
      v.draw(30);
    });
    await near();
    const cards = [
      'Ya duermes. Soy La Vela, lo que en ti se queda despierto.',
      'Esta es tu casa dentro del sueño. Aquí nadie te persigue.',
      'Si pierdes todos los corazones, abrirás los ojos en el mundo de siempre. Eso es volver, no despertar.',
      'Hay otro despertar, el verdadero. El camino baja a lo más hondo y termina en la luz.',
    ];
    for (const [i, line] of cards.entries()) {
      await p.evaluate(line => {
        window.S.game.hud.presenceCard('presence.elder.name', [() => line]);
        document.querySelector('.ribbon b').textContent = 'La Vela';
      }, line);
      await p.waitForTimeout(900);
      await save('card-' + (i + 1));
    }
    await p.evaluate(() => {
      window.S.game.hud.presenceOfferCard('presence.elder.name', undefined, undefined, true);
      document.querySelector('#presence-offer-title').textContent = 'La Vela';
      document.querySelector('#presence-offer-question').textContent = '¿Te enseño la casa?';
      document.querySelector('.offer-accept').textContent = 'Enséñamela';
      document.querySelector('.offer-decline').textContent = 'Ahora no';
      document.querySelector('.offer-controls').textContent = '';
    });
    await p.waitForTimeout(900);
    await save('card-5');
    await p.evaluate(phone => {
      const h = window.S.game.hud;
      h.closePresenceOffer();
      h.showDeath(3, [], 'contact');
      const card = document.querySelector('#death .card'), line = document.createElement('p');
      line.textContent = 'Abres los ojos en el mundo de siempre.';
      card.querySelector('p').after(line);
      card.querySelector('.go').textContent = phone ? 'Toca para volver a dormirte' : 'Mantén R durante 2 segundos para volver a dormirte';
    }, phone);
    await p.waitForTimeout(2500);
    await save('death');
  }
  if (what === 'lap') {
    const [from, to, step] = process.argv.slice(4).map(Number);
    const total = 420;
    mkdirSync(out + 'lap', { recursive: true });
    await p.evaluate(async () => {
      const g = window.S.game, v = window.vigil;
      const { VIGILS } = await import('/tools/vigil-proposal/models.ts');
      const { PRESENCE_BY_ID } = await import('/src/content/presences/index.ts');
      const house = VIGILS.find(q => q.id === 'lantern');
      const lit = house.model.filter(q => q.glow && ['flame', 'tip'].includes(q.joint));
      v.being.alive = false; g.enemies.viewOf(v.being.id).group.visible = false;
      Object.assign(PRESENCE_BY_ID.get('elder'), house, { id: 'elder', model: lit });
      v.being = g.sandboxSpawn('elder', v.seat.x, v.sy, v.seat.z);
      Object.assign(v.being, { room: -1, spawning: 0, hidden: false });
      const at = t => { const r = v.f.rooms.find(q => q.template.startsWith(t)); return [r.x0 + 6.5, r.z0 + 3.5]; };
      const ring = ['roots-hall', 'roots-step', 'roots-dig', 'roots-mend', 'roots-pit', 'roots-bridge', 'roots-seal', 'roots-crates', 'roots-spring', 'roots-gift', 'roots-hall'].map(at);
      ring.push(at('roots-door'));
      const pts = [];
      for (let i = 0; i + 1 < ring.length; i++) for (let k = 0; k < 60; k++) pts.push([0, 1].map(a => ring[i][a] + (ring[i + 1][a] - ring[i][a]) * k / 60));
      pts.push(ring.at(-1));
      const soft = pts.map((_, i) => { let x = 0, z = 0, n = 0; for (let k = -24; k <= 24; k++) { const q = pts[Math.max(0, Math.min(pts.length - 1, i + k))]; x += q[0]; z += q[1]; n++; } return [x / n, z / n]; });
      const run = [0];
      for (let i = 1; i < soft.length; i++) run.push(run[i - 1] + Math.hypot(soft[i][0] - soft[i - 1][0], soft[i][1] - soft[i - 1][1]));
      const place = d => { d = Math.max(0, Math.min(run.at(-1), d)); let i = 1; while (run[i] < d) i++; const k = (d - run[i - 1]) / (run[i] - run[i - 1] || 1); return [0, 1].map(a => soft[i - 1][a] + (soft[i][a] - soft[i - 1][a]) * k); };
      const ease = x => { const e = 0.08; return x < e ? x * x / (2 * e * (1 - e)) : x > 1 - e ? 1 - (1 - x) ** 2 / (2 * e * (1 - e)) : (x - e / 2) / (1 - e); };
      window.lap = async k => {
        const d = ease(k) * (run.at(-1) - 3.4), a = place(d), b = place(d + 3.4), s = k * 30;
        const y = v.sy + 0.7 + 0.12 * Math.sin(s * 1.3), e = v.being;
        e.body.x = b[0]; e.body.z = b[1]; e.body.y = v.sy + 1.5 + 0.16 * Math.sin(s * 2.1);
        e.face = Math.atan2(a[0] - b[0], a[1] - b[1]);
        v.look(a[0], y, a[1], b[0], e.body.y + 0.55, b[1]);
        for (let i = 0; i < 4; i++) g.chunks.update();
        g.chunks.prepareBackdrop(g.camera, 30);
        v.draw(2);
        return g.renderer.domElement.toDataURL('image/jpeg', 0.92);
      };
      for (let i = 0; i <= 24; i++) { await window.lap(i / 24); await new Promise(r => setTimeout(r, 60)); }
    });
    for (let i = Math.max(0, from - 20); i < from; i++) await p.evaluate(k => { window.lap(k); }, i / (total - 1));
    for (let i = from; i < to; i += step) {
      const image = await p.evaluate(k => window.lap(k), i / (total - 1));
      writeFileSync(out + 'lap/' + String(i).padStart(4, '0') + '.jpg', Buffer.from(image.split(',')[1], 'base64'));
    }
  }
  if (errors.length) throw Error(errors.join('\n'));
  await rec.finish({ result: 'pass' });
} catch (e) {
  console.error(e);
  await rec.finish({ result: 'fail', failure: String(e) });
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
