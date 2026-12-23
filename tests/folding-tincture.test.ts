import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/content/items';
import { MAT } from '../src/content/materials';
import { PARTS, type PartKind } from '../src/content/parts';
import { flaskSeconds, POTIONS } from '../src/content/potions';
import { RECIPES, brewOf } from '../src/content/recipes';
import { BASE_STATS, StatSheet, type Stats } from '../src/core/stats';
import { Player } from '../src/entities/player';
import { CROUCH_H, CROUCH_SPEED, STAND_H } from '../src/entities/stance';
import { PotionEffects } from '../src/game/potion-effects';
import { BINDING, PAD } from '../src/input/bindings';
import type { Input } from '../src/input/input';
import { EN } from '../src/i18n/locales/en';
import { LOCALES } from '../src/i18n/locales';

type Solid = (x: number, y: number, z: number) => boolean;
type Move = { x: number; y: number };

const part = (source: string, kind: PartKind) => PARTS.find(p => p.source === source && p.kind === kind)!;
const floor: Solid = (_x, y) => y < 0;
const hooks = { jump: (v: number) => v, land: () => {}, bump: (s: number) => s };

function fakeInput(held: string[], move: Move): Input {
  return {
    lookDX: 0, lookDY: 0, sensitivity: 0.0022, dashDir: null,
    hit: () => false,
    held: (a: string) => held.includes(a),
    move,
  } as unknown as Input;
}

function frames(p: Player, s: Stats, input: Input, seconds: number) {
  for (let i = 0; i < Math.round(seconds * 60); i++) p.update(1 / 60, input, s, floor, hooks);
}

function walked(s: Stats, held: string[]) {
  const p = new Player();
  p.spawnAt(0.5, 0, 0.5);
  frames(p, s, fakeInput(held, { x: 0, y: 0 }), 0.5);
  frames(p, s, fakeInput(held, { x: 1, y: 0 }), 0.5);
  const x0 = p.body.x;
  frames(p, s, fakeInput(held, { x: 1, y: 0 }), 0.5);
  return { distance: p.body.x - x0, height: p.body.h };
}

function drunk(potion: 'folding-tincture') {
  const sheet = new StatSheet();
  const fx = new PotionEffects(sheet);
  fx.drink({ potion });
  return { sheet, fx };
}

describe('run and crouch: the practices and Folding Tincture', () => {
  it('the practices Fartlek and Child\'s Pose are in the item list with their stats', () => {
    const fartlek = ITEMS.find(i => i.id === 'fartlek');
    const balasana = ITEMS.find(i => i.id === 'balasana');
    expect(fartlek?.copyStats).toEqual([1.4, 1.6, 1.8, 2].map(value => [{ stat: 'run', layer: 'final', value }]));
    expect(balasana?.stats).toEqual([{ stat: 'crouch', layer: 'add', value: 1 }]);
  });

  it('a single body mind follows its family route; with dirt, it brews a Folding Tincture', () => {
    expect(brewOf([part('impulse', 'mind')])).toBe('nimble-tincture');
    expect(brewOf([part('craving', 'mind')])).toBe('nimble-tincture');
    expect(brewOf([part('impulse', 'mind'), MAT.dirt])).toBe('folding-tincture');
    expect(brewOf([MAT.dirt, part('craving', 'mind')])).toBe('folding-tincture');
    expect(brewOf([MAT.dirt])).toBe('plain-tonic');
    expect(brewOf([MAT.dirt, MAT.stone])).toBe('plain-tonic');
  });

  it('the recipe has two inputs and only one kind of part, a mind', () => {
    const r = RECIPES.find(x => x.potion === 'folding-tincture')!;
    expect(r.slots).toEqual([{ part: 'mind', path: 'body' }, { materials: [MAT.dirt] }]);
    expect(flaskSeconds({ potion: 'folding-tincture' })).toBe(180);
  });

  it('the run and crouch controls are bound on keyboard, gamepad and touch in play', () => {
    expect(BINDING.run.keyboard.keys).toEqual(['ShiftLeft', 'ShiftRight']);
    expect(BINDING.run.gamepad.buttons).toEqual([PAD.LS]);
    expect(BINDING.run.touch.control).toBe('stickEdge');
    expect(BINDING.crouch.keyboard.keys).toBeUndefined();
    expect(BINDING.crouch.keyboard.toggle).toEqual(['KeyC']);
    expect(BINDING.crouch.gamepad.buttons).toEqual([PAD.RS]);
    expect(BINDING.crouch.touch.control).toBe('button');
    expect(BINDING.crouch.touch.shared).toBe('body');
    expect(BINDING.run.when).toContain('play');
    expect(BINDING.crouch.when).toContain('play');
  });

  it('the Folding Tincture crouches only while the crouch control is held: a block shorter at 45% speed', () => {
    const { sheet, fx } = drunk('folding-tincture');
    expect(sheet.get('crouch')).toBe(1);
    const stand = walked(sheet.all, []);
    const crouch = walked(sheet.all, ['crouch']);
    expect(stand.height).toBe(STAND_H);
    expect(crouch.height).toBeCloseTo(CROUCH_H);
    expect(crouch.distance / stand.distance).toBeCloseTo(CROUCH_SPEED, 1);
    expect(walked({ ...BASE_STATS }, ['crouch']).height).toBe(STAND_H);
    for (let i = 0; i < 3; i++) fx.roomCleared();
    fx.tick(179);
    expect(sheet.get('crouch')).toBe(1);
    fx.tick(1);
    expect(sheet.get('crouch')).toBe(BASE_STATS.crouch);
  });

  it('the tincture has its name and effect in every language, with the same numbers', () => {
    const id = 'folding-tincture';
    for (const l of LOCALES) {
      expect(l.messages[POTIONS[id].name], l.code).toBeTruthy();
      expect(l.messages[POTIONS[id].effect], l.code).toContain('45%');
    }
    expect(EN.messages['potion.folding-tincture.effect']).toContain('1 block shorter');
  });
});
