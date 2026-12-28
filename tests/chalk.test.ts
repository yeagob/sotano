import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { ENEMY_BUDGET } from '../src/content/enemies';
import { AIR, MAT } from '../src/content/materials';
import { ROOM_TEMPLATES } from '../src/content/rooms';
import { RunRandom } from '../src/core/rng';
import type { RoomKey } from '../src/content/book';
import { rootsLayout } from '../src/game/roots-book';
import { roomKeyOf } from '../src/game/roots-keeper';
import { locale, locales, setLocale } from '../src/i18n';
import { ChalkTutorial, chalkFrame } from '../src/render/chalk';
import { chalkLesson, spareBlocks, type ChalkState } from '../src/render/chalk-lessons';
import { drawable, Sketch } from '../src/render/chalk-sketch';
import { carveFloor, createDungeonWorld, planDungeon } from '../src/world/floor';

const START: ChalkState = { polarity: 'positive', carrying: false };

const RING = rootsLayout().ring;

function roots(seed: number, rootsHome = true) {
  const rr = new RunRandom(seed), dungeon = planDungeon(rr), w = createDungeonWorld(rr, dungeon);
  const f = carveFloor(w, rr, 0, dungeon.plans[0]!, { templates: ROOM_TEMPLATES, pedestalItem: () => null, enemies: ENEMY_BUDGET, easyRoots: false, clearRootsDressing: true, rootsExitAltarBehind: true, rootsHome });
  return { w, f };
}

function lessons(seed = 12345) {
  const { w, f } = roots(seed), scene = new THREE.Scene(), chalk = new ChalkTutorial(scene, w);
  for (const r of f.rooms) chalk.addRoom(roomKeyOf(r), r, START);
  const room = (key: string) => f.rooms.find(r => roomKeyOf(r) === key)!;
  const hidden = (key: string) => chalk.stats.find(s => s.room === room(key).id)!.hidden;
  const set = (key: string, x: number, y: number, z: number, m: number) => { const r = room(key); w.writeBlock(w.idx(r.x0 + x, r.y0 + y, r.z0 + z), m); };
  return { w, f, scene, chalk, room, hidden, set };
}

describe('the chalk lessons of floor 0', () => {
  const spoken = locale();
  afterEach(() => setLocale(spoken));

  it('draws only marks that rest on blocks and changes none of them', () => {
    for (const seed of [1, 7, 42, 12345]) {
      const { w, f } = lessons(seed);
      expect(Buffer.compare(Buffer.from(w.data.buffer), Buffer.from(roots(seed).w.data.buffer))).toBe(0);
      for (const r of f.rooms) for (const [i, m] of chalkLesson(roomKeyOf(r)).entries()) {
        const { need, clear } = chalkFrame(m, r);
        expect(need.every(c => w.solid(c.x, c.y, c.z)) && clear.every(c => !w.solid(c.x, c.y, c.z)), `${seed} ${roomKeyOf(r)} ${i} ${JSON.stringify(need.filter(c => !w.solid(c.x, c.y, c.z)).concat(clear.filter(c => w.solid(c.x, c.y, c.z))).map(c => [c.x - r.x0, c.y - r.y0, c.z - r.z0]))}`).toBe(true);
      }
    }
  });

  it('wipes a room and draws it again', () => {
    const { chalk } = lessons(), shown = () => chalk.stats.find(s => s.key === 'roots-bridge')!.shown, before = shown();
    chalk.setRoom('roots-bridge', false, START);
    chalk.update(1, START);
    expect(shown()).toBe(0);
    expect(chalk.openSquares('roots-bridge')).toBe(0);
    chalk.setRoom('roots-bridge', true, START);
    expect(shown()).toBe(before);
  });

  it('keeps only the arrows to the first meditation once the lesson is over', () => {
    const { f, chalk } = lessons();
    for (const r of f.rooms) chalk.setRoom(roomKeyOf(r), false, START);
    for (const s of chalk.stats) {
      const left = chalkLesson(s.key).filter((_, i) => !s.hidden.includes(i));
      expect(left, s.key).toHaveLength(s.key === 'roots-hall' ? 3 : 0);
      for (const m of left) expect(m).toMatchObject({ tone: 'light.gold', lasting: true });
    }
  });

  it('has a lesson for each basic action, whichever way the player walks', () => {
    const { chalk, room, hidden } = lessons();
    expect(room('roots-hall')).toBeDefined();
    for (const key of ['roots-step', 'roots-dig', 'roots-mend', 'roots-pit', 'roots-bridge', 'roots-seal'] as const) {
      const other = RING[(RING.indexOf(key) + 1) % RING.length]!, before = RING[RING.indexOf(key) - 1]!;
      chalk.enter(other as RoomKey, RING);
      chalk.update(1, START);
      expect(chalk.wayOf(key)).toBe('back');
      const back = hidden(key);
      expect(chalkLesson(key).length - back.length, key).toBeGreaterThan(1);
      chalk.enter(before as RoomKey, RING);
      chalk.update(1, START);
      expect(chalk.wayOf(key)).toBe('on');
      expect(chalkLesson(key).length - hidden(key).length, key).toBeGreaterThan(1);
      expect(hidden(key)).not.toEqual(back);
    }
  });

  it('points to the first meditation in gold', () => {
    expect(chalkLesson('roots-hall').filter(m => m.tone === 'light.gold' && m.on === 'wall').length).toBeGreaterThan(1);
    expect(chalkLesson('roots-gift').some(m => m.tone === 'light.gold')).toBe(true);
    for (const key of RING.slice(2)) expect(chalkLesson(key as RoomKey).some(m => m.tone), key).toBe(false);
  });

  it('follows the intention and the hand', () => {
    const { chalk, hidden } = lessons();
    const before = hidden('roots-dig');
    chalk.update(1, { polarity: 'negative', carrying: true });
    const after = hidden('roots-dig');
    expect(after).toHaveLength(before.length);
    expect(after).not.toEqual(before);
  });

  it('wipes the wall mark with its block and the square once it is filled', () => {
    const { chalk, hidden, set } = lessons();
    const before = hidden('roots-dig').length;
    set('roots-dig', 6, 2, 1, AIR);
    chalk.update(1, START);
    expect(hidden('roots-dig')).toHaveLength(before + 1);
    const squares = chalk.openSquares('roots-bridge');
    set('roots-bridge', 1, -1, 3, MAT.dirt!);
    chalk.update(1, START);
    expect(chalk.openSquares('roots-bridge')).toBe(squares - 1);
  });

  it('has a block waiting for every square, on free floor', () => {
    const { w, chalk, room } = lessons();
    for (const key of ['roots-pit', 'roots-bridge'] as const) for (const way of ['on', 'back'] as const) {
      const r = room(key), spares = spareBlocks(key, way);
      expect(spares).toHaveLength(chalk.openSquares(key));
      for (const s of spares) {
        const x = Math.floor(r.x0 + s.x), z = Math.floor(r.z0 + s.z);
        expect(w.solid(x, r.y0 - 1, z) && !w.solid(x, r.y0, z), `${key} ${way} ${s.x}`).toBe(true);
      }
    }
  });

  it('shuts the bedroom with a door that takes a key or a bomb, only in runs that carry the home', () => {
    const { w, f, room } = lessons(), r = room('roots-seal'), door = f.doors.at(-1)!;
    expect(door).toMatchObject({ rooms: [r.id, r.id], locked: true, x0: r.x0 + 9, x1: r.x0 + 9 });
    for (let y = door.y0; y <= door.y1; y++) for (let z = door.z0; z <= door.z1; z++) expect(w.solid(door.x0, y, z)).toBe(false);
    expect(roots(12345, false).f.doors).toHaveLength(f.doors.length - 1);
  });

  it('writes every language and device with letters it can draw, inside the mark', () => {
    for (const { code } of locales()) {
      setLocale(code);
      for (const r of lessons().f.rooms) for (const [i, m] of chalkLesson(roomKeyOf(r)).entries()) for (const device of ['keyboard', 'gamepad', 'touch'] as const) {
        const s = new Sketch(m.w, m.h), text = s.text.bind(s);
        s.text = (value, ...rest) => { expect(drawable(value), value).toBe(true); return text(value, ...rest); };
        m.draw(s, device);
        expect(s.smallest, `${code} ${roomKeyOf(r)} ${i} ${device}`).toBeGreaterThan(0.1);
        for (const d of s.strokes.flatMap(x => x.dots)) {
          expect(d[0] >= 0 && d[0] <= m.w && d[1] >= 0 && d[1] <= m.h, `${code} ${roomKeyOf(r)} ${i} ${device} ${d}`).toBe(true);
        }
      }
    }
  });

  it('leaves nothing behind', () => {
    const { chalk, scene } = lessons();
    chalk.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
