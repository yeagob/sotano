import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { startRecording } from '../../../scripts/recording.mjs';
import '../prepare.mjs';

const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } });
await server.listen();
const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/tools/creature-viewer/?manual';
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'] });
const rec = await startRecording(browser, {
  feature: 'distraction-01l', slug: 'faces', issue: 1259, title: 'Distraction · six faces',
  description: 'Eye seams at grazing angles, six faces, loose sparks, poses, tiers and coats',
  designDoc: 'docs/art/light-01l/README.md', url, navigate: false, viewport: { width: 960, height: 640 },
});
const p = rec.page, errors = [], dir = rec.dir + '/proof/', half = Math.PI / 2;
p.on('pageerror', e => errors.push(e.message));
mkdirSync(dir, { recursive: true });

const shots = {};
Object.entries({ front: [0, 0], back: [Math.PI, 0], left: [half, 0], right: [-half, 0], top: [0, half - .001], bottom: [0, .001 - half] })
  .forEach(([name, [yaw, pitch]]) => { shots['face-' + name] = { yaw, pitch }; });
for (const [height, pitch] of [['low', -.7], ['mid', .1], ['high', .7]])
  for (let i = 0; i < 8; i++) shots['turn-' + height + i] = { yaw: i * Math.PI / 4, pitch };
for (const side of [-1, 1]) for (const yaw of [.8, 1.2, 1.45, 1.57, 1.75, 2.1]) for (const pitch of [-.45, 0, .45])
  shots['seam-' + (side < 0 ? 'R' : 'L') + yaw + '-' + pitch] = { yaw: side * yaw, pitch, focus: true, zoom: .5 };
for (const [pose, t] of [['move', .27], ['windup', 1.45], ['dart', 1.87], ['recover', 2.5]])
  for (const yaw of [-1.4, -.6, 0, .6, 1.4, 2.6]) shots['pose-' + pose + yaw] = { yaw, pitch: .15, t, motion: 1, zoom: 1.2 };
for (let finish = 0; finish < 6; finish++) for (const yaw of [-1.3, -.5, .5, 1.3])
  shots['coat-' + finish + yaw] = { finish, yaw, pitch: .15, t: 1.45, motion: 1, zoom: 1.25 };
for (const zoom of [1, 4, 10]) for (const yaw of [-1.3, -.5, .5, 1.3]) shots['far-' + zoom + yaw] = { yaw, pitch: .1, zoom };

try {
  rec.step('Open ' + url);
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => window.lab, null, { timeout: 30000 });
  const stats = await p.evaluate(() => [0, 5].map(s => lab.draw({ id: 'distraction', s, finish: 0, iso: true })));
  for (const [name, shot] of Object.entries(shots)) {
    const data = await p.evaluate(({ focus, ...o }) => {
      const canvas = lab.canvas, options = { id: 'distraction', s: 5, finish: 0, w: 480, h: 400, ...o };
      lab.draw(options);
      if (focus) {
        const anchor = lab.pool[5].view.parts.get('tell')[o.yaw > 0 ? 0 : 1];
        const at = anchor.getWorldPosition(lab.camera.position.clone());
        lab.camera.position.add(at);
        lab.renderer.render(lab.scene, lab.camera);
      }
      return canvas.toDataURL();
    }, shot);
    writeFileSync(dir + name + '.png', Buffer.from(data.split(',')[1], 'base64'));
  }
  if (await p.evaluate(() => lab.renderer.getContext().getError())) throw Error('WebGL error');
  if (errors.length) throw Error(errors.join(', '));
  rec.element('Distraction 01L', 'six faces, seams, poses, tiers and coats');
  console.log(dir, JSON.stringify(stats));
  await rec.finish({ result: 'pass', run: { stats } });
} catch (e) {
  console.error(e);
  await rec.finish({ result: 'fail', failure: e.message });
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
