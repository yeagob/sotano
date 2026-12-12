// Native Cielo and castle pickup, ordinary keyboard, and a short course shaved into the real deck.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
try {
  const url = process.env.ROOTS_CLOUD_JOURNEY_URL || 'http://127.0.0.1:4286/';
  await page.goto(url + '?test&seed=F6AAAAAB&v=53');
  await page.waitForFunction(() => window.S?.game?.floors.has(0), null, { timeout: 150_000 });
  await page.locator('#play').click({ timeout: 30_000 });
  await page.waitForFunction(() => !window.S.game.hud.overlay.getClientRects().length, null, { timeout: 30_000 });
  const initial = await page.evaluate(async () => {
    const { MAT, AIR } = await import('/src/content/materials.ts');
    const g = S.game, p = g.player;
    g.paused = true; g.frame = () => {}; g.input.engaged = true;
    const fakeFrame = (count = 1) => {
      for (let i = 0; i < count; i++) { g.input.poll(1 / 120); g.step(1 / 120); }
    };
    const travel = (x, y, z) => {
      g.teleport(x, y, z); p.yaw = 0; p.pitch = 0; fakeFrame();
    };
    const pulses = [], original = g.dashAfterimage.bind(g);
    g.dashAfterimage = (x, y, z, h, quiet, tint) => {
      if (h === .20) pulses.push({ time: g.time, quiet: !!quiet, tint: tint && [...tint] });
      original(x, y, z, h, quiet, tint);
    };
    const cloud = () => g.passRealm({ to: 'sky', at: [113.5, 32, 168.5], float: false });
    cloud();
    const measure = (feet = 32, x = 113.5) => {
      const ii = pulses.length, b = p.body;
      travel(x, feet, 168.5);
      const ox = b.x;
      let active = false;
      for (let i = 0; i < 108; i++) { fakeFrame(); active ||= p.sandGliding; }
      return { distance: b.x - ox, active, endY: b.y, pulses: pulses.slice(ii) };
    };
    const w = g.world;
    if (w.get(113, 31, 168) !== MAT.cloud) throw Error('Fixture is not the native deck');
    const shave = (low, high, y) => {
      for (let x = low; x <= high; x++) for (let z = 166; z <= 170; z++)
        if (g.world.get(x, y, z) !== AIR) assertBroken(x, y, z);
    };
    const assertBroken = (x, y, z) => {
      if (!g.breakBlock(x, y, z, 'intent', 'cloud-qa', false) || g.world.get(x, y, z) !== AIR)
        throw Error('Could not shave native cloud from the deck');
    };
    const course = () => {
      shave(111, 119, 31); shave(123, 133, 31);
      const b = p.body;
      travel(113.5, 31, 168.5);
      let steps = 0, launches = 0, launchAt = -1, peak = 0, landed = false, prevY = b.y, prevVy = b.vy;
      for (let i = 0; i < 205; i++) {
        fakeFrame();
        if (b.onGround && prevY < 31.99 && b.y >= 31.99) steps++;
        if (b.vy > 3 && prevVy <= 0) { launches++; launchAt = i; }
        if (launchAt >= 0 && !landed) peak = Math.max(peak, b.y - 32);
        if (launchAt >= 0 && i > launchAt + 10 && b.onGround) landed = true;
        prevY = b.y; prevVy = b.vy;
      }
      return { steps, launches, peak, landed, finalY: b.y };
    };
    window.cloudJourney = { g, p, w, MAT, AIR, measure, travel, cloud, shave, course, pulses, fakeFrame };
    return { realm: g.realm, deck: w.get(113, 31, 168), expected: MAT.cloud };
  });
  assert.equal(initial.realm, 'sky');
  assert.equal(initial.deck, initial.expected);
  await page.keyboard.down('d');
  const normal = await page.evaluate(() => cloudJourney.measure());
  await page.keyboard.up('d');
  assert.ok(normal.distance > 3.5 && !normal.active && !normal.pulses.length);
  const prize = await page.evaluate(() => {
    const { g, cloud, fakeFrame } = cloudJourney;
    const q = g.pickups.list.find(q => q.outerRewardId === 'desert:journey' && !q.taken);
    if (q) throw Error('The active Sky must not own dungeon pickups');
    g.passRealm({ to: 'dungeon', at: [128, 0, 128], float: false });
    const award = g.pickups.list.find(q => q.outerRewardId === 'desert:journey' && !q.taken);
    if (!award) throw Error('No genuine castle Journey pickup');
    g.teleport(award.x, award.y, award.z); fakeFrame(25);
    if (g.hud.bannerOpen) g.hud.confirmBanner();
    const picked = award.taken && g.inventory.has('journey');
    cloud();
    return picked;
  });
  assert.equal(prize, true);
  await page.keyboard.down('d');
  const flat = await page.evaluate(() => cloudJourney.measure());
  const silver = await page.evaluate(async () => (await import('/src/sky/cloud-travel.ts')).CLOUD_JOURNEY_RAMP);
  assert.ok(flat.active && Math.abs(flat.distance / normal.distance - 2) < 0.035);
  assert.ok(flat.pulses.length > 5 && flat.pulses.every((p, i) => !p.quiet && p.tint.join() === silver.join() &&
    (!i || p.time - flat.pulses[i - 1].time >= 0.075 - 1e-6)));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const quiet = await page.evaluate(() => cloudJourney.measure());
  assert.ok(quiet.pulses.length > 1 && quiet.pulses.length < flat.pulses.length);
  assert.ok(quiet.pulses.every((p, i) => p.quiet && (!i || p.time - quiet.pulses[i - 1].time >= 0.18 - 1e-6)));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const crest = await page.evaluate(() => cloudJourney.course());
  assert.equal(crest.steps, 1);
  assert.equal(crest.launches, 1);
  assert.ok(crest.landed && crest.peak > .15 && crest.peak < .39, JSON.stringify(crest));
  const roof = await page.evaluate(() => {
    const { g, MAT, course } = cloudJourney; g.world.set(123, 34, 168, MAT.heartwood); return course();
  });
  assert.equal(roof.launches, 0);
  const gap = await page.evaluate(() => {
    const { g, AIR, shave, course } = cloudJourney;
    g.world.set(123, 34, 168, AIR); shave(123, 125, 30); return course();
  });
  assert.equal(gap.launches, 0);
  const cage = await page.evaluate(() => {
    const { g, MAT, measure } = cloudJourney;
    const w = g.world;
    for (let x = 111; x <= 119; x++) for (let z = 166; z <= 170; z++) w.setTransient(x, 32, z, MAT.cloud, g.time + 25, 851);
    return measure(33);
  });
  assert.ok(!cage.active && cage.pulses.length === 0 && Math.abs(cage.distance - normal.distance) < .02);
  const totality = await page.evaluate(() => {
    const { g, p, fakeFrame } = cloudJourney, s = g.sky;
    const t = s.plans.totality, last = t.platforms.at(-1), gates = s.plans.tree.gates;
    const closedBefore = gates.map(a => g.world.get(a.x, a.y, a.z));
    p.spawnAt(last.x + .5, last.y, last.z + .5); p.body.onGround = true;
    const footing = !!g.skyDune(g.solid.bind(g));
    fakeFrame(10);
    const closedAfter = gates.map(a => g.world.get(a.x, a.y, a.z));
    return { footing, glide: p.sandGliding, began: s.ascension.started, sameGates: closedBefore.join() === closedAfter.join() };
  });
  await page.keyboard.up('d');
  assert.deepEqual(totality, { footing: false, glide: false, began: false, sameGates: true });
  console.log(JSON.stringify({ initial, prize, normal, flat, quiet, crest, roof, gap, cage, totality }));
} finally {
  await browser.close();
}
