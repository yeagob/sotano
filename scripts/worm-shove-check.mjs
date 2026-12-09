// Start the normal dev build first. A disposable browser save starts a native run for each case.
// Only the fixture position and frame timing are controlled; worm state, physics and input are real.
// ROOTS_WORM_QA_URL=http://127.0.0.1:4223/ node scripts/worm-shove-check.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.ROOTS_WORM_QA_URL || 'http://127.0.0.1:5173/';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const fixtures = [
  { device: 'keyboard', seed: 'F6AAAAAB', action: 'escape', offset: 5.7 },
  { device: 'keyboard', seed: 'F6AAAAAB', action: 'walk', offset: 5.7 },
  { device: 'keyboard', seed: 'F6AAAAAB', action: 'centre', offset: 0.1 },
  { device: 'keyboard', seed: 'F6AAAAAB', action: 'wall', offset: 5.7 },
  { device: 'pad', seed: 'TMMGQ8HF', action: 'escape', offset: 6.55 },
  { device: 'touch', seed: 'F6AAAAAB', action: 'escape', offset: 5.7 },
];
try {
  for (const fixture of fixtures) {
    const { device, seed, action, offset } = fixture;
    const touch = device === 'touch';
    const page = await browser.newPage({ viewport: touch ? { width: 740, height: 400 } : { width: 960, height: 540 }, hasTouch: touch, isMobile: touch });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'getGamepads', { value: () => [window.qaPad ?? null] });
    });
    try {
      await page.goto(url + '?test&seed=' + seed);
      await page.waitForFunction(() => window.S?.game?.floors.has(0), null, { timeout: 180000 });
      await page.locator('#play').click({ timeout: 30000 });
      await page.waitForFunction(() => {
        const hud = window.S.game.hud;
        return hud.menu.started && !hud.overlay.getClientRects().length && !hud.bannerOpen;
      }, null, { timeout: 30000 }); // A still-visible menu deliberately consumes Space before it reaches Input.

      await page.evaluate(async ({ offset, action, touch }) => {
        const { wormDesertCentre } = await import('/src/world/worm-desert.ts');
        const { MAT } = await import('/src/content/materials.ts');
        const { boxHits } = await import('/src/physics/voxel-collide.ts');
        const { WORM } = await import('/src/entities/sand-worm.ts');
        const g = window.S.game, t = g.dw.terrain, p = g.player, w = g.worm, b = p.body;
        if (!w || !t.biomes.outerLandmarks?.desert || p.ghost || p.flying) throw Error('Fixture needs an ordinary modern desert run');
        if (touch) document.documentElement.dispatchEvent(new TouchEvent('touchstart', { bubbles: true }));
        g.paused = true;
        g.frame = () => {}; // the RAF must not consume input edges between the genuine key down and the next step
        g.input.engaged = true;
        const step = () => {
          g.input.poll(1 / 120);
          const input = { move: g.input.move, jump: g.input.hit('jump') };
          g.step(1 / 120); g.input.endFrame();
          return input;
        };
        const blocked = () => boxHits(g.solid.bind(g), b.x, b.y, b.z, b.hw, b.h);
        const [cx, cz] = wormDesertCentre(t.cx, t.cz), x0 = cx + 5;
        g.teleport(x0 + 0.5, t.surfaceY + t.height(x0, cz) + 1, cz + 0.5);
        for (let i = 0; i < 6000 && w.state !== 'cruise'; i++) step();
        if (w.state !== 'cruise') throw Error('Natural first appearance did not reach cruise');
        for (let i = 0; i < 360; i++) step();
        const head = w.segments[0], x = head.x + head.hx * 5.38 - head.hz * offset, z = head.z + head.hz * 5.38 + head.hx * offset;
        g.teleport(x, w.host.ground(x, z), z);
        p.yaw = Math.atan2(-head.hx, -head.hz);
        p.pitch = 0;
        const support = w.support.bind(w), push = p.push.bind(p);
        let shoved = false, kicked = 0, bites = 0;
        p.push = (dx, dy, dz) => {
          if (dy === 0 && Math.hypot(dx, dz) > 5) kicked++;
          if (dy === WORM.bitePush[1] && Math.abs(Math.hypot(dx, dz) - WORM.bitePush[0]) < 0.01) bites++;
          return push(dx, dy, dz);
        };
        w.support = (...args) => {
          const x = b.x, z = b.z, result = support(...args);
          shoved = Math.hypot(b.x - x, b.z - z) > 0.002;
          return result;
        };
        for (let i = 0; i < 90 && !shoved; i++) step();
        if (!shoved || w.rider || blocked()) throw Error('Fixture did not intercept the moving head on a clear floor');
        const hp = p.hp, y = b.y, initialBites = bites, initialKicks = kicked;
        if (action === 'wall') {
          const wx = Math.floor(b.x), wz = Math.floor(b.z) - 1;
          for (let dx = -8; dx <= 8; dx++) for (let q = Math.floor(b.y); q < b.y + 5; q++) g.world.set(wx + dx, q, wz, MAT.diamond);
        }
        window.qaShoveRun = () => {
          const contacts = { clear: null, flank: null, terrain: 0, ridden: 0, count: 0, maxRise: 0, kicked: 0, bites: 0, hpLost: 0 };
          let firstInput, observedWall = false;
          for (let i = 1; i <= 180; i++) {
            const input = step();
            if (i === 1) firstInput = input;
            const h = w.segments[0], cross = h ? -(b.x - h.x) * h.hz + (b.z - h.z) * h.hx : Infinity;
            if (shoved) contacts.count++;
            else if (contacts.clear === null && w.segmentAt(b.x, b.y + b.h * 0.5, b.z, b.hw) === -1) contacts.clear = i;
            if (contacts.flank === null && cross > WORM.radius + b.hw) contacts.flank = i;
            if (blocked()) contacts.terrain++;
            if (w.rider) contacts.ridden++;
            contacts.maxRise = Math.max(contacts.maxRise, b.y - y);
            if (action === 'wall' && b.y > y && Math.abs(b.vz) < 0.001 && Math.floor(b.z) === Math.floor(z)) observedWall = true;
          }
          contacts.kicked = kicked - initialKicks;
          contacts.bites = bites - initialBites;
          contacts.hpLost = hp - p.hp;
          return { ...contacts, firstInput, observedWall, flying: p.flying, phased: g.phasing };
        };
      }, { offset, action, touch });
      if (device === 'keyboard') {
        await page.bringToFront();
        if (action !== 'walk') await page.keyboard.down('w');
        if (action !== 'centre') await page.keyboard.down('d');
        if (action !== 'walk') await page.keyboard.down('Space');

      } else if (device === 'pad') {
        await page.evaluate(() => {
          window.qaPad = { index: 0, connected: true, mapping: 'standard', axes: [0.58, -0.58, 0, 0],
            buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 0, value: i === 0 ? 1 : 0 })) };
        });
      } else {
        await page.evaluate(() => {
          const hud = document.getElementById('touch');
          const jump = hud.querySelector('[data-a="jump"]');
          const send = (target, type, id, x, y) => target.dispatchEvent(new TouchEvent(type, {
            bubbles: true, cancelable: true, changedTouches: [new Touch({ identifier: id, target, clientX: x, clientY: y })],
          }));
          send(hud, 'touchstart', 1, 150, 280);
          send(hud, 'touchmove', 1, 174, 256);
          send(jump, 'touchstart', 2, 650, 310);
        });
      }
      const result = await page.evaluate(() => window.qaShoveRun());
      console.log(JSON.stringify({ fixture, result }));
      assert.equal(result.terrain, 0, 'Worm shove forced a player through solids');
      assert.equal(result.flying || result.phased, false);
      if (action === 'escape') {
        assert.ok(result.firstInput.jump && result.firstInput.move.x > 0.25, 'Expected input did not reach gameplay');
        assert.equal(result.kicked, 1, 'a steered jump must get one recovery');
        assert.equal(result.bites, 0);
        assert.equal(result.ridden, 0);
        assert.ok(result.clear && result.clear <= 4 && result.count <= 4 && result.flank && result.flank <= 80,
          'Still being swept after the departure jump');
        assert.ok(result.maxRise > 1 && result.maxRise < 1.3, 'Vertical takeoff changed');
      } else if (action === 'walk') {
        assert.equal(result.kicked, 0);
        assert.ok(result.clear && result.clear <= 110 && result.flank);
      } else if (action === 'centre') {
        assert.equal(result.kicked, 1);
        assert.equal(result.bites, 1, 'The normal mouth attack still gets a centred player');
        assert.equal(result.hpLost, 8);
      } else {
        assert.equal(result.kicked, 1);
        assert.ok(result.observedWall, 'The jump was not blocked by the real voxel wall');
      }
    } finally { await page.close(); }
  }
} finally { await browser.close(); }

