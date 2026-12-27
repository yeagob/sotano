const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const stage = require('./stage.js'); const BASE = process.env.ROOTS_URL, W = +(process.env.W ?? 1280), H = +(process.env.H ?? 720), LIMIT = +(process.env.N ?? 1e9);
const args = process.argv.slice(2);
const out = n => { const d = path.join(__dirname, process.env.DIR ?? 'f', n); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); return i => path.join(d, String(i).padStart(4, '0') + '.jpg'); };
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage', '--no-sandbox'] });
  for (const a of args) {
    const [name, id, extra] = a.split(':'), t0 = Date.now();
    const page = await (await b.newContext({ viewport: name === 'bestiary' ? (H > W ? { width: 540, height: 960 } : { width: 1280, height: 720 }) : { width: W, height: H }, deviceScaleFactor: name === 'bestiary' ? (H > W ? 2 : 1.5) : 1, locale: id === 'en' ? 'en-US' : 'es-ES' })).newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.setDefaultTimeout(240000);
    const ev = (f, x) => page.evaluate(f, x);
    const grab = async (file, f, x) => {
      const s = await page.evaluate(`(async()=>{const g=window.S.game;await (${f})(g,${JSON.stringify(x ?? null)});return g.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]})()`);
      fs.writeFileSync(file, Buffer.from(s, 'base64'));
    };
    const load = async q => { await page.goto(BASE + q); await page.waitForFunction(() => window.S?.game?.floors, null, { polling: 300 }); };
    try {
      if (name === 'deity') {
        const FL = { panda: 1, koala: 2, elephant: 3, lion: 4, horse: 5 }; const [kind, aid] = extra.split('/');
        await load('?seed=SKYBARK7&sky'); await page.waitForFunction(() => window.S.game.inSky, null, { polling: 300 });
        await ev(async () => { const g = S.game; g.simulateUnlocked = true; g.paused = true; const m = await import('/src/sky/creatures/deities/horse.ts'); window.horseBrain = m.horseBrain; window.horseAttacks = m.HORSE_ATTACKS; });
        console.log(a, JSON.stringify(await ev(stage, { animal: id, floor: FL[id], kind, id: aid })));
        await page.waitForFunction(() => !S.game.sky.set.chunks.busy, null, { polling: 300 });
        if (kind === 'attack') await ev(() => window.fight.run()); else await ev(k => { const g = S.game; if ((k === 'shield') !== (g.polarity === 'negative')) g.togglePolarity(); }, kind);
        const file = out(`${id}-${kind}`);
        for (let i = 0; i < Math.min(LIMIT, kind === 'attack' ? 200 : 90); i++) await grab(file(i), `(g,c)=>{window.fight.cast=c;window.fight.step(2);g.frame(0.0001)}`, kind !== 'attack' && i >= 6 && i < 60);
      } else if (name === 'worm') {
        await load('?test&seed=TMMG-Q8HF'); await page.locator('#play').first().click(); await page.waitForTimeout(1200);
        await ev(() => { const g = S.game; g.input.engaged = true; g.debugZone('desert'); }); await page.waitForTimeout(2500);
        console.log(a, await ev(async () => {
          const { wormDesertCentre } = await import('/src/world/worm-desert.ts'); const g = S.game, t = g.dw.terrain, [cx, cz] = wormDesertCentre(t.cx, t.cz);
          g.simulateUnlocked = true; const x = Math.floor(cx) - 45, z = Math.floor(cz) - 40; g.teleport(x + .5, t.surfaceY + t.height(x, z) + 1, z + .5);
          let n = 0; for (; n < 6000 && g.worm.state !== 'telegraph'; n++) { g.worm.walked += .5; g.step(1 / 60); }
          g.paused = true; window.held = new Set(); const h = g.input.held.bind(g.input); g.input.held = k => held.has(k) || h(k); Object.defineProperty(g.input, 'move', { get: () => ({ x: 0, y: held.has('forward') ? 1 : 0 }) });
          window.look = (tx, ty, tz, k = 1) => { const p = g.player, e = p.eye, dx = tx - e.x, dz = tz - e.z, y = Math.atan2(-dx, -dz), q = Math.atan2(ty - e.y, Math.hypot(dx, dz)); p.yaw += Math.atan2(Math.sin(y - p.yaw), Math.cos(y - p.yaw)) * k; p.pitch += (q - p.pitch) * k; };
          const w = g.worm, bd = g.player.body; look(w.emerge[0], bd.y + 4, w.emerge[1]);
          const ux = bd.x - w.emerge[0], uz = bd.z - w.emerge[1], L = Math.hypot(ux, uz) || 1;
          const px = w.emerge[0] + ux / L * 26 - uz / L * 22, pz = w.emerge[1] + uz / L * 26 + ux / L * 22;
          window.cam = [px, t.surfaceY + t.height(Math.floor(px), Math.floor(pz)) + 2, pz];
          for (let i = 0; i < 3000 && w.state === 'telegraph'; i++) g.step(1 / 60);
          return [n, w.state, g.player.yaw];
        }));
        await ev(async () => { const g = S.game, b = g.player.body, p = [b.x, b.y, b.z]; for (let i = 0; i < 90; i++) { [b.x, b.y, b.z] = cam; const h = g.worm.head; look(h.x, h.y + 3, h.z); g.frame(0.0001); [b.x, b.y, b.z] = p; await new Promise(q => setTimeout(q, 60)); } });
        let file = out('worm-breach');
        for (let i = 0; i < Math.min(LIMIT, 150); i++) await grab(file(i), `(g)=>{g.player.hp=g.maxHp;for(let k=0;k<2;k++)g.step(1/60);const b=g.player.body,p=[b.x,b.y,b.z];b.x=cam[0];b.y=cam[1];b.z=cam[2];const h=g.worm.segments[0]??g.worm.head;look(h.x,h.y+3,h.z,${i}?.12:1);g.frame(0.0001);b.x=p[0];b.y=p[1];b.z=p[2]}`);
        console.log('ride', await ev(() => {
          const g = S.game, w = g.worm; let n = 0;
          for (; n < 20000 && !(w.state === 'cruise' && w.segments.length && Math.max(...w.segments.map(s => s.top)) - Math.min(...w.segments.map(s => s.top)) < 5); n++) { g.player.hp = g.maxHp; g.worm.walked += .5; g.step(1 / 60); }
          const s = w.segments[4]; if (!s) return ['none', w.state, n]; g.player.spawnAt(s.x, s.top + .6, s.z); for (let k = 0; k < 60; k++) g.step(1 / 60);
          return [n, w.state, JSON.stringify(w.rider)];
        }));
        file = out('worm-cruise');
        for (let i = 0; i < Math.min(LIMIT, 120); i++) await grab(file(i), `(g)=>{g.player.hp=g.maxHp;for(let k=0;k<2;k++)g.step(1/60);const w=g.worm,b=g.player.body,p=[b.x,b.y,b.z],s=w.segments[2],a=${i}*.006+.9,ux=s.hx*Math.cos(a)-s.hz*Math.sin(a),uz=s.hz*Math.cos(a)+s.hx*Math.sin(a);const R=${H>W?42:34},K=${H>W?1:10};b.x=s.x+ux*R;b.y=s.top+13;b.z=s.z+uz*R;look(s.x-s.hx*K,s.top-3,s.z-s.hz*K,1);g.hands.scene.visible=false;g.frame(0.0001);g.hands.scene.visible=true;b.x=p[0];b.y=p[1];b.z=p[2]}`);
        file = out('worm-ride');
        for (let i = 0; i < Math.min(LIMIT, 105); i++) await grab(file(i), `(g)=>{g.player.hp=g.maxHp;held.clear();if(${i}>8)held.add('forward');for(let k=0;k<2;k++)g.step(1/60);const w=g.worm,h=w.segments[0];look(h.x+h.hx*10,h.top-1,h.z+h.hz*10,${i}?.15:1);g.frame(0.0001)}`);
        console.log('tame', await ev(() => {
          const g = S.game, w = g.worm; held.clear(); const s = w.segments[0]; g.player.spawnAt(s.x, s.top + .4, s.z); w.warmth = 1990; if (g.polarity !== 'positive') g.togglePolarity();
          g.player.pitch = -1.35; held.add('cast'); let n = 0; for (; n < 900 && !w.tamed; n++) { g.player.hp = g.maxHp; g.step(1 / 60); } held.clear(); while (g.hud.bannerOpen) g.hud.confirmBanner(); for (let k = 0; k < 90; k++) g.step(1 / 60);
          const t = g.dw.terrain; g.player.pitch = -.12; return [n, w.tamed, JSON.stringify(w.rider)];
        }));
        file = out('worm-steer');
        for (let i = 0; i < Math.min(LIMIT, 105); i++) await grab(file(i), `(g)=>{held.clear();held.add('forward');g.player.yaw+=${i > 20 ? .012 : 0};g.player.pitch=-.16;for(let k=0;k<2;k++)g.step(1/60);g.frame(0.0001)}`);
      } else if (name === 'cloud') {
        await load('?seed=SKYBARK7&sky'); await page.waitForFunction(() => S.game.inSky, null, { polling: 300 });
        console.log(a, await ev(async () => { const g = S.game; g.simulateUnlocked = true; g.paused = true; const { cloudWakeView } = await import('/src/sky/floors/cloud-sanctuaries.ts').catch(() => ({})); const src = Object.keys(await import('/src/sky/floors/cloud-sanctuaries.ts')); const c = g.sky.plans.floors[0], v = cloudWakeView(c); window.V = { v, c }; g.player.spawnAt(...v.at); g.player.yaw = Math.atan2(g.player.body.x - c.seat.x - .5, g.player.body.z - c.seat.z - .5); g.player.pitch = v.pitch; g.sky.hush?.(); return JSON.stringify(v); }));
        await page.waitForFunction(() => !S.game.sky.set.chunks.busy, null, { polling: 300 });
        const file = out('cloud'); for (let i = 0; i < Math.min(LIMIT, 100); i++) await grab(file(i), `(g)=>{g.step(1/60);g.step(1/60);g.player.yaw+=.0022;g.player.pitch=V.v.pitch+${.35 * Math.max(0, 1 - i / 40)};g.frame(0.0001)}`);
      } else if (name === 'fall') {
        await load('?test&seed=TMMG-Q8HF'); await ev(() => { const g = S.game; g.hud.menu.started = true; g.act('resume'); g.input.engaged = true; }); await page.waitForTimeout(2500);
        await ev(() => { const g = S.game, h = g.floors.get(0).hole; g.simulateUnlocked = true; g.paused = true; window.held = new Set(); const q = g.input.held.bind(g.input); g.input.held = k => held.has(k) || q(k); Object.defineProperty(g.input, 'move', { get: () => ({ x: 0, y: held.has('forward') ? 1 : 0 }) }); g.teleport(h.x + h.size / 2, h.yTop + 1, h.z - 3.6); g.player.yaw = Math.PI; g.player.pitch = -.5; window.top = h.yTop; window.goal = Math.PI + 2.6; for (let i = 0; i < 60; i++) g.step(1 / 60); });
        const file = out('fall'); for (let i = 0; i < Math.min(LIMIT, 100); i++) await grab(file(i), `(g)=>{held.clear();if(${i}>10&&g.depth===0)held.add('forward');for(let k=0;k<2;k++)g.step(1/60);g.player.pitch+=((g.depth>0?-.05:-.75)-g.player.pitch)*.05;if(g.depth>0||g.player.body.y<window.top-12)g.player.yaw+=(window.goal-g.player.yaw)*.07;g.frame(0.0001)}`);
        console.log(a, await ev(() => S.game.depth));
      } else if (name === 'home') {
        await load(''); await page.locator('#play').first().click(); if (await page.locator('#play-new').first().isVisible().catch(() => false)) await page.locator('#play-new').first().click();
        await ev(() => { const g = S.game; g.paused = true; g.frame = () => {}; });
        for (const who of extra ? extra.split('+') : [id]) {
          const info = await ev(async id => {
            const g = S.game, t = g.dw.terrain; const { homeSites, presenceHomes } = await import('/src/world/presence-homes.ts');
            const site = homeSites(t).find(s => s.id === id), home = presenceHomes(t).find(h => h.id === id); const far = id === 'boundary' ? 3.2 : 4;
            g.teleport(site.at.x + .5, site.at.y, site.at.z + .5); if (site.place === 'tree') for (let i = 0; i < 3; i++) g.growStory(i);
            if (id === 'boundary') for (const c of site.door) g.world.set(c.x, c.y, c.z, 0);
            const solid = (x, y, z) => g.solid(Math.floor(x), Math.floor(y), Math.floor(z));
            const props = home.props.map(q => [q.x + .5, t.surfaceY + q.d + 1, q.z + .5]); const mid = [0, 1, 2].map(k => props.reduce((n, q) => n + q[k], 0) / props.length);
            let best = null;
            const line = (a, b, n = 24) => Array.from({ length: n }, (_, k) => k / n).every(k => !solid(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k));
            const stand = site.points.filter(q => !q.behindDoor || id === 'boundary');
            for (const s of stand) for (let dx = -7; dx <= 7; dx++) for (let dz = -7; dz <= 7; dz++) for (let dy = -1; dy <= 1; dy++) {
              const d = Math.hypot(dx, dz); if (d < far || d > 6.8) continue;
              const x = s.x + dx + .5, y = s.y + dy, z = s.z + dz + .5; if (!solid(x, y - 1, z) || solid(x, y, z) || solid(x, y + 1, z)) continue;
              const eye = [x, y + 1.62, z], sx = s.x + .5, sz = s.z + .5, rx = dz / d * .7, rz = -dx / d * .7;
              if (![[0, .4], [0, 1.2], [0, 2.1]].every(([, h]) => line(eye, [sx, s.y + h, sz])) || !line(eye, [sx + rx, s.y + 1.2, sz + rz]) || !line(eye, [sx - rx, s.y + 1.2, sz - rz])) continue;
              if (props.some(q => { const ax = q[0] - x, az = q[2] - z, al = -(ax * dx + az * dz) / d, la = Math.abs(ax * dz - az * dx) / d; return al < d - .4 && al > -1 && la < 1.5; })) continue;
              if (![-1, 1].every(m => [.3, 1.4].every(h => line(eye, [sx + rx * m * 1.35, s.y + h, sz + rz * m * 1.35])))) continue;
              let sc = 0; for (const q of props) { const ax = q[0] - x, az = q[2] - z, L = Math.hypot(ax, az), c = -(ax * dx + az * dz) / (L * d); if (c > .75 && L > 2 && line(eye, q)) sc += c; }
              if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => solid(x + a * .6, y + 1.6, z + b * .6))) sc -= 2;
              sc -= Math.abs(d - 5) * .25; if (!best || sc > best.sc) best = { sc, x, y, z, s, d };
            }
            if (!best) return 'no view';
            g.homeResidents.clear(); if (window.being) { being.alive = false; const v = g.enemies.viewOf(being.id); if (v) v.group.visible = false; }
            g.teleport(best.x, best.y, best.z); const e = window.being = g.sandboxSpawn(id, best.s.x + .5, best.s.y, best.s.z + .5); e.body.y = best.s.y; e.room = -1; e.spawning = 0; e.hidden = false; e.face = Math.atan2(best.x - e.body.x, best.z - e.body.z);
            g.hands.scene.visible = false; window.shot = { ...best, site, a: Math.atan2(best.x - e.body.x, best.z - e.body.z) };
            window.pose = k => { const p = g.player, a = shot.a + (k - .5) * .16, d = shot.d * (1 - k * .18), b = p.body; b.x = e.body.x + Math.sin(a) * d; b.z = e.body.z + Math.cos(a) * d; const q = p.eye; p.yaw = Math.atan2(-(e.body.x - q.x), -(e.body.z - q.z)); p.pitch = Math.atan2(e.body.y + e.body.h * .5 - q.y, Math.hypot(e.body.x - q.x, e.body.z - q.z)); };
            pose(0); g.homeFittings.update(1, site.at.x, site.at.y, site.at.z); g.enemies.lastDt = 1 / 30; g.enemies.eye = g.player.eye; g.drawBackdrop();
            for (let i = 0; i < 900; i++) { g.chunks.update(); if (g.chunks.prepareBackdrop(g.camera, 60) && g.chunks.meshes.blocks.size) break; await new Promise(r => setTimeout(r, 25)); }
            for (let i = 0; i < 40; i++) g.enemies.draw(e); for (let i = 0; i < 20; i++) { g.time += .1; g.objectScan = 0; g.drawBackdrop(); }
            return JSON.stringify([best.sc, best.d, e.body.h]);
          }, who);
          console.log(who, info); if (info === 'no view') continue;
          const file = out('home-' + who), n = Math.min(LIMIT, 48);
          for (let i = 0; i < n; i++) await grab(file(i), `(g)=>{pose(${i / 47});g.time+=1/30;g.enemies.lastDt=1/30;g.enemies.eye=g.player.eye;g.enemies.draw(being);g.homeFittings.update(1/30,shot.site.at.x,shot.site.at.y,shot.site.at.z);g.drawBackdrop();g.presentRoomLighting();g.updateDynamicLights();const c=g.camera,f=c.fov;c.fov=38;c.updateProjectionMatrix();g.renderer.clear();g.renderer.render(g.scene,c);c.fov=f;c.updateProjectionMatrix()}`);
        }
      } else if (name === 'bestiary') {
        await page.goto(BASE + '?seed=ROOTSV2&lang=' + id); await page.waitForFunction(() => window.S?.game && !document.querySelector('#loading')?.getClientRects().length, null, { polling: 300 });
        await ev(async () => { const g = S.game, { BEINGS } = await import('/src/game/bestiary.ts'); const keep = ['listener', 'elder', 'wanderer', 'gardener', 'cartographer', 'trickster', 'echo']; g.meta.seen = [...keep, 'mossling', 'wonder', 'guardian-panda', 'guardian-lion', 'doubt:black', 'panic:red', 'worm']; });
        await page.locator('[data-page-link="bestiary"]').click(); await page.waitForTimeout(3500); await page.locator('[data-family="presences"]').click(); await page.waitForTimeout(6000);
        const file = out('bestiary-' + id); await page.screenshot({ path: file(0), quality: 95, type: 'jpeg' });
        await page.locator('[data-being="elder"]').click(); await page.waitForTimeout(6000); await page.screenshot({ path: file(1), quality: 95, type: 'jpeg' });
      }
    } catch (e) { console.log('FAIL', a, String(e).slice(0, 700)); }
    console.log('done', a, ((Date.now() - t0) / 1000).toFixed(0) + 's', errs.slice(0, 2)); await page.context().close();
  }
  await b.close();
})();
