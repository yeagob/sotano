// ?gallery: deterministic captures of everything the player sees (docs/art/DECISIONS.md §12.5).
// Same palette, atlas painters, icon renderer and creature/pickup builders as the game; no world
// generation, no physics, no randomness. A developer tool: English only, like the debug readout.
//
//   ?gallery                 every section
//   ?gallery=materials|items|parts|enemies|pickups|missiles|bombs|chests|hud|palette|spirit|touch
//   ?gallery=book            the Roots' wall panels, every page, both languages, every device (gallery/book.ts;
//                            only by name: it is not part of `all`)
//   ?gallery=sky-<part>      one sky section (docs/architecture/SKY.md §11): blocks, the five animals,
//                            totality, hindrances-core|ground|hold|flow
//   &filter=grey|deutan|protan|tritan|silhouette
//   &angle=35                turntable angle for enemies and pickups (degrees)
//   &id=critic               one enemy or item only
//   &tier=yellow|red|all     the enemies in a colour tier (tiers.ts), or every tier side by side
//   &ally=1                  the enemies as allies too (every colour inverted; DECISIONS §14.6)

import * as THREE from 'three';
import { ENEMIES } from '../content/enemies';
import { HUD_ICONS } from '../content/hud-icons';
import { ITEMS } from '../content/items';
import { MATERIALS } from '../content/materials';
import { PALETTE, PATH_GLYPH, PATHS, pal, palCss, type PalToken } from '../content/palette';
import { PART_ICONS } from '../content/part-icons';
import { flaskDef } from '../content/potions';
import { CRACK_STAGES } from '../content/tiles';
import { BAR_LIFT, buildBar, buildModel, paintAllied, setBar } from '../entities/enemies';
import { TIERS, type Tier } from '../enemies/tiers';
import { pickupMesh } from '../entities/pickups';
import { doorTexture, logTopCanvas, materialCanvas, paintCracks, type DoorLook } from '../render/atlas';
import { buildChest } from '../render/chest-model';
import { applyPaletteCss, hudIconUrl, iconCanvas, iconDisplaySize } from '../render/icons';
import { bombsGallery } from './gallery/bombs';
import { bookGallery } from './gallery/book';
import { skyBlocksGallery } from './gallery/sky-blocks';
import { skyElephantGallery } from './gallery/sky-elephant';
import { skyHindrancesCoreGallery } from './gallery/sky-hindrances-core';
import { skyHindrancesFlowGallery } from './gallery/sky-hindrances-flow';
import { skyHindrancesGroundGallery } from './gallery/sky-hindrances-ground';
import { skyHindrancesHoldGallery } from './gallery/sky-hindrances-hold';
import { skyHorseGallery } from './gallery/sky-horse';
import { skyKoalaGallery } from './gallery/sky-koala';
import { skyLionGallery } from './gallery/sky-lion';
import { skyPandaGallery } from './gallery/sky-panda';
import { skyTotalityGallery } from './gallery/sky-totality';
import { spiritGallery } from './gallery/spirit';
import { touchGallery } from './gallery/touch';

/** What a gallery part gets to draw its section with. */
export interface GalleryKit {
  root: HTMLElement;
  head(title: string): void;
  row(): HTMLElement;
  fig(r: HTMLElement, el: HTMLElement, label: string, cls?: string): void;
  scaled(src: HTMLCanvasElement, k: number): HTMLCanvasElement;
  /** Turntable angle, radians. */
  angle: number;
  only: string | null;
}

/** The sky's sections, one part file each, written once (K0). */
const SKY_SECTIONS: readonly [string, (g: GalleryKit) => void][] = [
  ['sky-blocks', skyBlocksGallery],
  ['sky-panda', skyPandaGallery],
  ['sky-koala', skyKoalaGallery],
  ['sky-elephant', skyElephantGallery],
  ['sky-lion', skyLionGallery],
  ['sky-horse', skyHorseGallery],
  ['sky-totality', skyTotalityGallery],
  ['sky-hindrances-core', skyHindrancesCoreGallery],
  ['sky-hindrances-ground', skyHindrancesGroundGallery],
  ['sky-hindrances-hold', skyHindrancesHoldGallery],
  ['sky-hindrances-flow', skyHindrancesFlowGallery],
];
import { LOVE_BLAST, MISSILE_TRAIL, MissileView, type MissileState } from '../render/missile-view';
import type { Polarity } from '../combat/polarity';

// Machado et al. 2009 at full severity (the same matrices as tests/art.test.ts), applied in sRGB here
const CVD: Record<string, number[]> = {
  deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};

const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
function lightness(n: number) {
  const Y = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y;
}

export function runGallery(params: URLSearchParams) {
  applyPaletteCss(HUD_ICONS);
  const section = params.get('gallery') || 'all';
  const filter = params.get('filter') ?? '';
  const angle = Number(params.get('angle') ?? 35) * Math.PI / 180;
  const only = params.get('id');
  const tierParam = params.get('tier');
  const tiers: readonly Tier[] = tierParam === 'all' ? TIERS : TIERS.includes(tierParam as Tier) ? [tierParam as Tier] : ['black'];
  const sides = params.get('ally') ? [false, true] : [false];
  document.body.innerHTML = '';
  document.body.style.overflow = 'auto';
  document.body.style.userSelect = 'text';
  const style = document.createElement('style');
  style.textContent = `
    body { padding: 16px; background: var(--pal-ink-panel); }
    h2 { font-size: 20px; letter-spacing: 2px; margin: 18px 0 8px; color: var(--ui-text); }
    .row { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; }
    figure { margin: 0; text-align: center; font-size: 12px; color: var(--ui-text-2); }
    figure canvas, figure img { display: block; image-rendering: pixelated; margin-bottom: 3px; }
    .sw { width: 92px; height: 40px; }
    .on-black { background: var(--pal-ink-void); padding: 6px; } .on-white { background: var(--pal-sky-albedo); padding: 6px; }
  `;
  document.head.appendChild(style);
  const root = document.createElement('div');
  document.body.appendChild(root);
  if (filter) root.style.filter = filterCss(filter);

  const show = (name: string) => section === 'all' || section === name;
  const head = (t: string) => { const h = document.createElement('h2'); h.textContent = t; root.appendChild(h); };
  const row = () => { const r = document.createElement('div'); r.className = 'row'; root.appendChild(r); return r; };
  const fig = (r: HTMLElement, el: HTMLElement, label: string, cls = '') => {
    const f = document.createElement('figure');
    if (cls) f.className = cls;
    f.append(el, document.createTextNode(label));
    r.appendChild(f);
  };
  const scaled = (src: HTMLCanvasElement, k: number) => {
    const c = document.createElement('canvas');
    c.width = src.width * k; c.height = src.height * k;
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0, c.width, c.height);
    return c;
  };

  const practiceIconAt = (def: Parameters<typeof iconCanvas>[0], scale: number) => {
    const source = iconCanvas(def, scale);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = iconDisplaySize(scale);
    const g = canvas.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas;
  };

  if (show('palette')) {
    head('Palette (token · L*)');
    const r = row();
    for (const t of Object.keys(PALETTE) as PalToken[]) {
      const d = document.createElement('div');
      d.className = 'sw';
      d.style.background = palCss(t);
      fig(r, d, `${t} · ${lightness(pal(t)).toFixed(0)}`);
    }
  }

  if (show('materials')) {
    head('Materials (×6) and cracks of light, stages 1–4');
    const tiles: [string, string, () => HTMLCanvasElement, boolean][] = MATERIALS.filter(m => m.id !== 0).flatMap(m => {
      const own: [string, string, () => HTMLCanvasElement, boolean][] = [[m.key, m.concept ?? '', () => materialCanvas(m.id), isFinite(m.hp)]];
      if (m.key === 'log') own.push(['log top', 'end grain (every trunk bark)', logTopCanvas, true]);
      return own;
    });
    for (const [key, concept, canvas, breaks] of tiles) {
      const r = row();
      fig(r, scaled(canvas(), 6), `${key} · ${concept}`);
      for (let s = 0; s < CRACK_STAGES; s++) {
        const c = canvas();
        if (breaks) paintCracks(c.getContext('2d')!, 0, 0, s);
        fig(r, scaled(c, 6), `stage ${s + 1}`);
      }
      const tile = canvas(), big = document.createElement('canvas');
      big.width = big.height = tile.width * 3;
      const g = big.getContext('2d')!;
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) g.drawImage(tile, x * tile.width, y * tile.height);
      fig(r, scaled(big, 2), '3 × 3');
    }
  }

  if (show('materials')) {
    head('Door leaves (3 × 3 blocks, ×3)');
    const r = row();
    for (const look of ['normal', 'locked', 'treasure', 'boss'] as DoorLook[]) fig(r, scaled(doorTexture(look).image as HTMLCanvasElement, 3), look);
  }

  if (show('items')) {
    head('Practices: icons at ×2, ×3, ×5 on slate, and ×3 on black and white');
    const r = row();
    for (const d of ITEMS) {
      if (only && d.id !== only) continue;
      const box = document.createElement('div');
      box.className = 'row';
      // the renderer caches its canvases: show copies at the game's integer scales
      for (const k of [2, 3, 5]) box.appendChild(practiceIconAt(d, k));
      fig(r, box, d.id);
      fig(r, practiceIconAt(d, 3), '', 'on-black');
      fig(r, practiceIconAt(d, 3), '', 'on-white');
    }
    // the kitchen's meals (issue #291) beside the potion bottle they used to share
    head('Meals: the kitchen\'s two dishes, icons at ×2, ×3, ×5 on slate, and ×3 on black and white');
    const meals = row();
    for (const potion of ['plain-tonic', 'meal-small', 'meal-hearty'] as const) {
      const d = flaskDef({ potion });
      if (only && d.id !== only && `flask.${potion}` !== only) continue;
      const box = document.createElement('div');
      box.className = 'row';
      for (const k of [2, 3, 5]) box.appendChild(practiceIconAt(d, k));
      fig(meals, box, potion);
      fig(meals, practiceIconAt(d, 3), '', 'on-black');
      fig(meals, practiceIconAt(d, 3), '', 'on-white');
    }
  }

  if (show('parts')) {
    head('Parts (flesh, heart, mind, essence): icons at ×2, ×3, ×5 on slate, and ×3 on black and white');
    const r = row();
    for (const [id, icon] of Object.entries(PART_ICONS)) {
      if (only && id !== only) continue;
      const d = { id, icon };
      const box = document.createElement('div');
      box.className = 'row';
      for (const k of [2, 3, 5]) box.appendChild(practiceIconAt(d, k));
      fig(r, box, id);
      fig(r, practiceIconAt(d, 3), '', 'on-black');
      fig(r, practiceIconAt(d, 3), '', 'on-white');
    }
  }

  const three = (draw: (scene: THREE.Scene) => THREE.Object3D, w: number, h: number, dist: number, target: number, bg: PalToken) => {
    const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
    renderer.setSize(w, h, false);
    renderer.setClearColor(pal(bg));
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(pal('light.core'), pal('rock.f1.outline'), 2.0));
    const sun = new THREE.DirectionalLight(pal('sky.albedo'), 1.0);
    sun.position.set(0.4, 1, 0.3);
    scene.add(sun);
    const obj = draw(scene);
    obj.rotation.y = angle;
    const cam = new THREE.PerspectiveCamera(40, w / h, 0.05, 50);
    cam.position.set(0, target + 0.25, dist);
    cam.lookAt(0, target, 0);
    renderer.render(scene, cam);
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    out.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
    renderer.dispose();
    return out;
  };

  if (show('enemies')) {
    head('Projections on floor 1 (brick) and floor 4 (deepstone) backgrounds');
    const r = row();
    for (const e of ENEMIES) {
      if (only && e.id !== only) continue;
      for (const tier of tiers) for (const ally of sides) for (const bg of ['rock.f1.base', 'mat.deepstone.base'] as PalToken[]) {
        const c = three(scene => {
          const v = buildModel(e, tier, !ally && e.surface === '01L', e.surface === '01L');
          if (ally) paintAllied(v, true);
          scene.add(v.group); return v.group;
        }, 260, 320, 3.6, e.size[1] / 2, bg);
        fig(r, c, `${e.id} · ${tier === 'black' ? '' : `${tier} · `}${ally ? 'ally · ' : ''}${bg}`);
      }
    }
    // the bar over a hostile projection (DECISIONS §14.10): released at 0, fresh at the middle, converted at the top
    head('The bar over a projection: 10 %, 50 % (fresh), 75 %, 95 % of the way from release to conversion');
    const bars = row();
    const def = ENEMIES.find(e => e.id === (only ?? 'doubt')) ?? ENEMIES[0];
    for (const tier of tiers) for (const share of [0.1, 0.5, 0.75, 0.95]) for (const bg of ['rock.f1.base', 'mat.deepstone.base'] as PalToken[]) {
      const c = three(scene => {
        const g = new THREE.Group(), v = buildModel(def, tier), bar = buildBar();
        setBar(bar, share * 2 * 10, 10);
        bar.group.position.y = def.size[1] + BAR_LIFT;
        bar.group.rotation.y = -angle; // the turntable turns the body; the bar faces the camera, as in play
        g.add(v.group, bar.group);
        scene.add(g); return g;
      }, 260, 320, 3.6, def.size[1] / 2 + 0.25, bg);
      fig(bars, c, `${def.id} · ${tier === 'black' ? '' : `${tier} · `}${Math.round(share * 100)} % · ${bg}`);
    }
  }

  if (show('pickups')) {
    head('Pickups: key (an insight), seed (a bomb), heart');
    const r = row();
    for (const k of ['key', 'bomb', 'heart'] as const) {
      const c = three(scene => { const o = pickupMesh(k); scene.add(o); return o; }, 180, 180, 1.4, 0.2, 'rock.f1.base');
      fig(r, c, k);
    }
  }

  if (show('missiles')) {
    head('Paths: base · glow · dark · shadow, with their glyphs');
    const pr = row();
    for (const p of PATHS) {
      const box = document.createElement('div');
      box.className = 'row';
      for (const k of ['base', 'glow', 'dark', 'shadow']) {
        const d = document.createElement('div');
        d.style.width = d.style.height = '28px';
        d.style.background = palCss(`path.${p}.${k}` as PalToken);
        box.appendChild(d);
      }
      const g = document.createElement('span');
      g.textContent = PATH_GLYPH[p];
      g.style.fontSize = '24px';
      g.style.color = palCss(`path.${p}.base` as PalToken);
      box.appendChild(g);
      fig(pr, box, p);
    }

    // a missile is the seed turned to fly tip first: shown flying across the view at `angle`
    const missile = (polarity: Polarity, age: number, z = 0) => (scene: THREE.Scene) => {
      const s: MissileState = { id: 1, x: 0, y: 0.4, z, dx: Math.cos(angle), dy: 0.15, dz: -Math.sin(angle), age, polarity };
      const n = Math.hypot(s.dx, s.dy, s.dz);
      s.dx /= n; s.dy /= n; s.dz /= n;
      new MissileView(scene).update([s]);
      return new THREE.Object3D();
    };
    head('Dr. Launcher missiles: positive (love) and negative (bomb), at launch (0.1 s) and in flight (1 s)');
    const r = row();
    for (const polarity of ['positive', 'negative'] as Polarity[]) for (const age of [0.1, 1]) for (const bg of ['rock.f1.base', 'mat.deepstone.base'] as PalToken[]) {
      fig(r, three(missile(polarity, age), 260, 200, 2.6, 0.4, bg), `${polarity} · ${age} s · ${bg}`);
    }
    head('Missiles at 8 and 20 blocks in floor-1 fog');
    const rf = row();
    for (const polarity of ['positive', 'negative'] as Polarity[]) for (const far of [8, 20]) {
      const c = three(scene => {
        scene.fog = new THREE.Fog(pal('fog.f1'), 6, 34);
        scene.background = new THREE.Color(pal('fog.f1'));
        return missile(polarity, 1, 2.6 - far)(scene);
      }, 160, 120, 2.6, 0.4, 'fog.f1');
      fig(rf, c, `${polarity} · ${far}`);
    }
    head('Trail and love-explosion particle tokens');
    const rt = row();
    const chips = (label: string, tokens: PalToken[]) => {
      const box = document.createElement('div');
      box.className = 'row';
      for (const t of tokens) {
        const d = document.createElement('div');
        d.style.width = d.style.height = '20px';
        d.style.background = palCss(t);
        d.title = t;
        box.appendChild(d);
      }
      fig(rt, box, label);
    };
    chips('trail · positive', MISSILE_TRAIL.positive);
    chips('trail · negative', MISSILE_TRAIL.negative);
    chips('love explosion', LOVE_BLAST);
    head('Miracles practices: icons at ×2, ×3, ×5');
    const ri = row();
    for (const d of ITEMS.filter(i => i.tags?.includes('milagros'))) {
      const box = document.createElement('div');
      box.className = 'row';
      for (const k of [2, 3, 5]) box.appendChild(practiceIconAt(d, k));
      fig(ri, box, d.id);
    }
  }

  if (show('chests')) {
    const kinds: [string, number, boolean][] = [['free', 0, false], ['1 key', 1, false], ['2 keys', 2, false], ['3 keys', 3, false], ['practice, free', 0, true], ['practice, 2 keys', 2, true]];
    const chest = (keys: number, practice: boolean, open: boolean) => {
      const c = buildChest({ keys, practice });
      if (open) {
        c.lid.rotation.x = -1.9;
        c.inner.visible = true;
        if (c.lock) c.lock.visible = false;
      }
      return c.root;
    };
    for (const open of [false, true]) {
      head(`Chests ${open ? 'open' : 'closed'}: what you keep shut, and what was kept`);
      const r = row();
      for (const [label, keys, practice] of kinds) {
        const c = three(scene => {
          const tilt = new THREE.Group(), o = new THREE.Group();
          tilt.rotation.x = 0.45;
          tilt.position.y = 0.2;
          o.add(chest(keys, practice, open));
          tilt.add(o);
          scene.add(tilt);
          return o;
        }, 300, 260, 2.3, 0.45, 'rock.f1.base');
        fig(r, c, label);
      }
    }
    head('Chests at 8 and 20 blocks in floor-1 fog');
    const r = row();
    for (const far of [8, 20]) for (const [label, keys, practice] of kinds) {
      const c = three(scene => {
        scene.fog = new THREE.Fog(pal('fog.f1'), 6, 34);
        scene.background = new THREE.Color(pal('fog.f1'));
        const o = chest(keys, practice, false);
        o.position.set(0, -0.2, 2.1 - far);
        scene.add(o);
        return o;
      }, 120, 120, 2.1, 0.45, 'fog.f1');
      fig(r, c, `${label} · ${far}`);
    }
  }

  if (show('hud')) {
    head('HUD glyphs (×4) and hearts in every quarter state');
    const r = row();
    for (const [k, icon] of Object.entries(HUD_ICONS)) {
      const img = new Image();
      img.src = hudIconUrl(icon);
      img.width = icon.rows[0].length * 4; img.height = icon.rows.length * 4;
      fig(r, img, k);
    }
    const hearts = document.createElement('div');
    hearts.id = 'hearts';
    hearts.style.display = 'flex';
    hearts.style.gap = '4px';
    for (let q = 4; q >= 0; q--) {
      const shown = q === 4 ? 0 : (1 - (1 + 9 * q / 4) / 11) * 100;
      const h = document.createElement('span');
      h.className = 'heart';
      h.style.width = '44px'; h.style.height = '40px';
      if (q > 0) {
        const f = document.createElement('span');
        f.className = 'heart full';
        f.style.width = '44px'; f.style.height = '40px';
        f.style.clipPath = `inset(0 ${shown.toFixed(1)}% 0 0)`;
        h.appendChild(f);
      }
      hearts.appendChild(h);
    }
    fig(r, hearts, 'hearts 4/4 → 0/4');
  }

  const kit: GalleryKit = { root, head, row, fig, scaled, angle, only };
  if (show('touch')) touchGallery(kit);
  for (const [name, draw] of SKY_SECTIONS) if (show(name)) draw(kit);
  if (show('bombs')) bombsGallery(kit);
  if (show('spirit')) spiritGallery(kit);
  if (section === 'book') void bookGallery(kit, params);
}

function filterCss(f: string): string {
  if (f === 'grey') return 'grayscale(1)';
  if (f === 'silhouette') return 'brightness(0)';
  const m = CVD[f];
  if (!m) return '';
  const id = `cvd-${f}`;
  if (!document.getElementById(id)) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.innerHTML = `<filter id="${id}" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="${m[0]} ${m[1]} ${m[2]} 0 0 ${m[3]} ${m[4]} ${m[5]} 0 0 ${m[6]} ${m[7]} ${m[8]} 0 0 0 0 0 1 0"/></filter>`;
    document.body.appendChild(svg);
  }
  return `url(#${id})`;
}
