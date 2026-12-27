import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { ENEMY_BUDGET } from '../src/content/enemies';
import { AIR, MAT } from '../src/content/materials';
import { ROOM_TEMPLATES } from '../src/content/rooms';
import { RunRandom } from '../src/core/rng';
import { roomKeyOf } from '../src/game/roots-keeper';
import { locale, locales, setLocale } from '../src/i18n';
import { ChalkTutorial, chalkFrame } from '../src/render/chalk';
import { chalkLesson, type ChalkState } from '../src/render/chalk-lessons';
import { drawable, Sketch } from '../src/render/chalk-sketch';
import { carveFloor, createDungeonWorld, planDungeon } from '../src/world/floor';

const START: ChalkState = { polarity: 'positive', carrying: false };

function roots(seed: number) {
  const rr = new RunRandom(seed), dungeon = planDungeon(rr), w = createDungeonWorld(rr, dungeon);
  const f = carveFloor(w, rr, 0, dungeon.plans[0]!, { templates: ROOM_TEMPLATES, pedestalItem: () => null, enemies: ENEMY_BUDGET, easyRoots: false, clearRootsDressing: true, rootsExitAltarBehind: true });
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
        expect(need.every(c => w.solid(c.x, c.y, c.z)) && clear.every(c => !w.solid(c.x, c.y, c.z)), `${seed} ${roomKeyOf(r)} ${i}`).toBe(true);
      }
    }
  });

  it('has a lesson for each basic action', () => {
    const { hidden } = lessons();
    for (const key of ['roots-hall', 'roots-step', 'roots-dig', 'roots-mend', 'roots-pit', 'roots-bridge', 'roots-seal'] as const) expect(chalkLesson(key).length - hidden(key).length, key).toBeGreaterThan(1);
  });

  it('follows the intention and the hand', () => {
    const { chalk, hidden } = lessons();
    const before = hidden('roots-step');
    chalk.update(1, { polarity: 'negative', carrying: true });
    const after = hidden('roots-step');
    expect(after).toHaveLength(before.length);
    expect(after).not.toEqual(before);
  });

  it('wipes the wall mark with its block and the square once it is filled', () => {
    const { chalk, hidden, set } = lessons();
    const before = hidden('roots-dig').length;
    set('roots-dig', 6, 2, 1, AIR);
    chalk.update(1, START);
    expect(hidden('roots-dig')).toHaveLength(before + 1);
    const squares = hidden('roots-bridge').length;
    set('roots-bridge', 11, -1, 3, MAT.dirt!);
    chalk.update(1, START);
    expect(hidden('roots-bridge')).toHaveLength(squares + 1);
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
