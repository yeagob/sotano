// Real browser client: dodge an unchanged ray before the pickup, then test the saved former Freediving.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const build = process.env.ROOTS_WU_WEI_URL || 'http://127.0.0.1:4231/';
const old = process.env.ROOTS_WU_WEI_OLD_URL;
const version = process.env.ROOTS_PORT_QA_VERSION || '53';
const query = '?test&seed=F6AAAAAB&v=' + version;
const browser = await chromium.launch({args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport: {width: 1280, height: 720}});
const loaded = async (url) => {
  await page.goto(url + query);
  await page.waitForFunction(() => window.S?.game?.floors.has(0), null, {timeout: 180_000});
};
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
try {
  await loaded(build);
  await page.locator('#play').click({timeout: 30_000});
  const dodged = await page.evaluate(() => {
    const g = window.S.game, p = g.player, t = g.dw.terrain, v = t.biomes.village;
    const reef = g.harbour;
    const hp = p.hp, x = v.x + .5 + t.biomes.coastAxis * 45, z = v.z - 14.5;
    let tells = 0, contacts = 0, a = null, up = false;
    const origWarn = reef.host.warn.bind(reef.host), origTouch = reef.host.touch.bind(reef.host);
    reef.host.warn = e => { a = e; tells++; origWarn(e); };
    reef.host.touch = e => { contacts++; origTouch(e); };
    const mv = g.input.touchMove, originalHeld = g.input.held.bind(g.input);
    g.input.held = key => key === 'jump' ? up : originalHeld(key);
    g.paused = true;
    g.teleport(x, t.surfaceY - 3.05, z + 2.8);
    g.input.engaged = true; p.yaw = 0; p.pitch = 0;
    try {
      const dt = 1 / 120;
      for (let i = 0; i < 140 && !a; i++) g.step(dt);
      if (!a || !a.alive) throw Error('A real ray did not warn: ' + JSON.stringify(p.body));
      // Swim perpendicular to its lock-on, then surface. No attack, teleport or stat override during the dodge.
      const kx = p.body.x - a.body.x, kz = p.body.z - a.body.z, length = Math.hypot(kx, kz);
      mv.x = -kz / length; mv.y = -kx / length;
      for (let i = 0; i < 92; i++) g.step(dt);
      up = true; mv.x = mv.y = 0;
      for (let i = 0; i < 340 && g.bodyMedium(p.body,p.eyeHeight).head?.key === 'water'; i++) g.step(dt);
      return {tells, contacts, hp, hpAfter: p.hp, live: a.alive && !a.hidden, noPractice: !g.inventory.has('freediving'),
        surfaced: g.bodyMedium(p.body,p.eyeHeight).head?.key !== 'water', depth: p.body.y - t.surfaceY, spent: reef.snapshot()};
    } finally { reef.host.warn = origWarn; reef.host.touch = origTouch; g.input.held = originalHeld; mv.x = mv.y = 0; }
  });
  assert(dodged.tells >= 1);
  assert.equal(dodged.hp, dodged.hpAfter);
  assert.deepEqual([dodged.contacts,dodged.live,dodged.noPractice,dodged.surfaced,dodged.spent],[0,true,true,true,[]],JSON.stringify(dodged));

  let source;
  if (old) {
    await loaded(old);
    await page.locator('#play').click({timeout: 30_000});
    source = await page.evaluate(async () => {
      const g = window.S.game, t = g.dw.terrain, v = t.biomes.village;
      const {IndexedDbRunStore} = await import('/src/save/run-store.ts');
      const {browserStore} = await import('/src/game/meta.ts');
      const q = g.pickups.list.find(o => o.outerRewardId === 'port:freediving' && !o.taken);
      g.paused = true; g.teleport(q.x,q.y,q.z); g.touchPickups();
      const originalLabel = g.inventory.items.find(o => o.def.id === 'freediving')?.def.name;
      if (originalLabel !== 'Freediving') throw Error('Old client must have the unrenamed practice');
      if (g.hud.bannerOpen) g.hud.confirmBanner();
      g.teleport(v.x + .5, t.surfaceY + 3.01, v.z + .5);
      for (let i = 0; i < 130; i++) g.step(1 / 120);
      if (!g.runSave.saveNow(g)) throw Error('No genuine plain old checkpoint');
      await g.runSave.flush();
      const raw = await new IndexedDbRunStore().read();
      return { originalLabel, header: raw.header, bytes: [...raw.bytes], achievement: g.saveRecord.achievements['landmark.port'], metaRaw: browserStore.read() };
    });
    await loaded(build);
    await page.evaluate(async ({header,bytes,metaRaw}) => {
      const { IndexedDbRunStore } = await import('/src/save/run-store.ts');
      const { browserStore } = await import('/src/game/meta.ts');
      if(!await new IndexedDbRunStore().write({header,bytes:new Uint8Array(bytes)})) throw Error('Could not port the old browser slot');
      // Record belongs to a separately stored old profile, like a browser already running the previous build.
      if (typeof metaRaw !== 'string') throw Error('Old browser profile was not persisted');
      browserStore.write(metaRaw);
    }, source);
    await page.reload();
    await page.locator('#continue-run').click({timeout: 120_000});
    await page.waitForFunction(id => window.S?.game?.runId === id, source.header.runId, {timeout: 120_000});
  } else {
    await page.evaluate(() => {
      const g = window.S.game, q = g.pickups.list.find(o => o.outerRewardId === 'port:freediving' && !o.taken);
      g.paused = true; g.teleport(q.x,q.y,q.z); g.touchPickups();
      if (g.hud.bannerOpen) g.hud.confirmBanner();
    });
  }

  const owned = await page.evaluate(async () => {
    const g = window.S.game, t = g.dw.terrain, v = t.biomes.village, p = g.player;
    const q = g.pickups.list.filter(o => o.outerRewardId === 'port:freediving' && !o.taken);
    const item = g.inventory.items.filter(o => o.def.id === 'freediving');
    const { HARBOUR_RAY } = await import('/src/game/harbour-ray.ts');
    const src = { x: v.x + .5 + t.biomes.coastAxis * 45, y: t.surfaceY - 3.7, z: v.z - 14.5 };
    const e = g.enemies.spawn(HARBOUR_RAY, g.actors.newId(), -1, src.x, src.y, src.z + .7, 1000, 0, 0, new Set(['creature']));
    e.faction = 'neutral'; e.spawning = 0; g.actors.add(e);
    const hurt = (damage,owner = p.id,polarity = undefined,kind='intent') => {
      e.hp = 1000;
      g.damageActor(e, damage, kind, 'intent', owner, 0, 0, polarity && {polarity,warm:false});
      return +(1000 - e.hp).toFixed(4);
    };
    g.paused = true; g.teleport(src.x,src.y,src.z);
    const headWater = g.bodyMedium(p.body,p.eyeHeight).head?.key === 'water',
      upperWater = g.elementAt(e.body.x,e.body.y+e.body.h*.8,e.body.z)?.key === 'water';
    const wet = hurt(3.5), cap = hurt(80), world = hurt(8,'world'), mend = hurt(10,p.id,'positive');
    e.body.y = t.surfaceY + 2; const dryTarget = hurt(8);
    e.body.y = src.y;
    g.teleport(v.x + .5,t.surfaceY + 3.01,v.z + .5);
    const dryPlayer = hurt(8);
    g.removeHabitatMember(e);
    return {owned: item.length, label: item[0]?.def.name, capacity: g.stats.get('breath'), uncollected:q.length,
      wet,cap,world,mend,dryTarget,dryPlayer,headWater,upperWater,achievement:g.saveRecord.achievements['landmark.port']};
  });
  assert.deepEqual([owned.owned,owned.label,owned.capacity,owned.uncollected],[1,'Wu Wei',32,0]);
  assert.deepEqual([owned.headWater,owned.upperWater,owned.wet,owned.cap,owned.world,owned.mend,owned.dryTarget,owned.dryPlayer],
    [true,true,4.725,86,8,0,8,8]);
  if(old) assert.equal(owned.achievement, source.achievement);
  assert.equal(errors.length,0,errors.join('; '));
  console.log(JSON.stringify({version, dodged, oldSave: source?.originalLabel ?? 'not supplied', owned}));
} finally { await browser.close(); }
