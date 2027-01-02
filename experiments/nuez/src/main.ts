import * as THREE from 'three';
import { buildAtlas, prepareBakedAtlas } from '../../../src/render/atlas';
import { Kit, capture, lang, type Mode, type ModeName } from './kit';
import { replay } from './sound';
import { makeStory } from './story';
import { makePlanet } from './planet';
import { makeZen } from './zen';

document.documentElement.lang = lang;
const query = new URLSearchParams(location.search), canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const kit = new Kit();
await Promise.all([prepareBakedAtlas(), kit.load()]);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: capture });
const atlas = buildAtlas();
const make: Record<ModeName, (kit: Kit, atlas: THREE.Texture) => Mode> = { story: makeStory, zen: makeZen, planet: makePlanet };
let mode: Mode, name: ModeName;

function size() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 900 ? 2 : 1.5));
  renderer.setSize(innerWidth, innerHeight, false);
  mode.camera.aspect = innerWidth / innerHeight;
  mode.camera.updateProjectionMatrix();
}

function enter(to: ModeName) {
  const before = mode as Mode | undefined;
  kit.forget();
  before?.close?.();
  before?.scene.remove(kit.sparks.mesh);
  before?.scene.traverse(o => {
    if (!(o instanceof THREE.Mesh) && !(o instanceof THREE.Sprite)) return;
    if (o instanceof THREE.Mesh) o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose();
  });
  kit.hud.hint = false;
  kit.hud.dim = 0;
  kit.hud.setPetals(0);
  kit.hud.friends([]);
  kit.hud.tally('');
  name = to;
  kit.hud.mode(to);
  mode = make[to](kit, atlas);
  size();
}

let moving = false;
kit.go = to => { if (moving) return; moving = true; kit.hud.cover(true); setTimeout(() => { enter(to); moving = false; kit.hud.cover(false); }, capture ? 0 : 1150); };
kit.hud.pressed = to => { kit.hear(); if (to === 'zen' || to === 'planet') kit.go(to); else mode.tap?.(to); };

const wanted = (['zen', 'planet', 'story'] as const).find(m => query.has(m));
enter(wanted ?? (kit.save.awake ? 'planet' : 'story'));
addEventListener('resize', size);

let finger = -1;
canvas.addEventListener('pointerdown', e => {
  if (finger >= 0) return;
  finger = e.pointerId;
  canvas.setPointerCapture?.(e.pointerId);
  kit.hear();
  mode.press(e.clientX, e.clientY);
});
canvas.addEventListener('pointermove', e => { if (e.pointerId === finger) mode.drag(e.clientX, e.clientY); });
for (const end of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(end, e => { if (e.pointerId === finger) { finger = -1; kit.hear(); mode.lift(); } });
addEventListener('contextmenu', e => e.preventDefault());
const KEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'], down = new Set<string>();
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.target instanceof HTMLButtonElement || !KEYS.includes(e.code)) return;
  e.preventDefault();
  if (e.repeat) return;
  kit.hear();
  down.add(e.code);
  mode.key(e.code, true);
});
addEventListener('keyup', e => { if (down.delete(e.code)) mode.key(e.code, false); });
addEventListener('blur', () => { for (const c of down) mode.key(c, false); down.clear(); finger = -1; mode.lift(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { kit.keep(); void kit.live?.suspend(); } else void kit.live?.resume(); });

function tick(dt: number) {
  kit.tick(dt);
  mode.tick(dt);
}

document.body.classList.add('ready');
if (capture) {
  kit.hear();
  Object.assign(window, { N: {
    step: async (dt: number, draw = true) => { tick(dt); for (let i = 0; i < 8; i++) await Promise.resolve(); if (draw) renderer.render(mode.scene, mode.camera); },
    press: (x: number, y: number) => mode.press(x, y), drag: (x: number, y: number) => mode.drag(x, y), lift: () => mode.lift(), key: (c: string, d: boolean) => mode.key(c, d),
    kit, enter, tap: (n: string) => mode.tap?.(n),
    get mode() { return name; },
    get probe() { return (mode as unknown as { probe: Record<string, unknown> }).probe; },
    info: () => ({ ...renderer.info.render }),
    film: async (seconds: number) => {
      const mix = await replay(kit.sound!.calls, kit.voices, seconds), out = new Int16Array(mix.length * 2);
      for (let c = 0; c < 2; c++) { const d = mix.getChannelData(c); for (let i = 0; i < d.length; i++) out[i * 2 + c] = Math.max(-1, Math.min(1, d[i]!)) * 32767; }
      let text = '';
      const bytes = new Uint8Array(out.buffer);
      for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return btoa(text);
    },
  } });
  renderer.render(mode!.scene, mode!.camera);
} else {
  let then = performance.now();
  renderer.setAnimationLoop(() => {
    const t = performance.now(), dt = Math.min(0.05, (t - then) / 1000);
    then = t;
    tick(dt);
    renderer.render(mode.scene, mode.camera);
  });
}
