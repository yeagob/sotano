// The active carried item in the game's own methods (issue #144): every use (place, throw, drink,
// the alembic and the kitchen) targets the chosen item, not the top, and takes only that one.
// Game's methods run on a stand-in object (Object.create(Game.prototype)) that holds only what they
// read; the player is a real Player, so its selection is the one the game uses.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Player, type Carried } from '../src/entities/player';
import { AIR, MAT } from '../src/content/materials';
import { PARTS } from '../src/content/parts';
import { afterSip, POTION_IDS, POTIONS, sipHeal, type PotionId } from '../src/content/potions';
import { flaskEffect, flaskName } from '../src/content/potion-text';
import { createBus } from '../src/game/events';
import { newAlembic } from '../src/game/alembic';
import { newKitchen } from '../src/game/kitchen';
import { Input } from '../src/input/input';

vi.mock('../src/audio/sfx', () => {
  const silent = new Proxy({}, { get: () => () => {} });
  return { sfx: silent, sfx2: silent, sfx3: silent, easeMaster: () => {}, setMasterTarget: () => {}, spatial: () => {}, unlockAudio: () => {} };
});

type Rig = Record<string, any>;

let Game: typeof import('../src/game/game').Game;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  try {
    ({ Game } = await import('../src/game/game'));
  } finally {
    vi.unstubAllGlobals();
  }
}, 240000);

const part = PARTS[0];
const flask = { potion: Object.keys(POTIONS)[0] as PotionId };

/** A game stand-in with a real player holding `hand`, the choice on `active`, and stubs for the rest. */
function rig(hand: Carried[], active: number | null = null, extra: Rig = {}): Rig {
  const player = new Player();
  player.hand = [...hand];
  if (active !== null) player.select(active);
  player.yaw = Math.PI; // forward is +z
  player.body = { x: 20, y: 20, z: 20, vx: 0, vy: 0, vz: 0, hw: 0.3, h: 1.8, onGround: false };
  const world: Rig = {
    get: () => AIR, set: vi.fn(), inside: () => true, idx: () => 7,
  };
  const hud = { toast: vi.fn(), toastDrinkHint: vi.fn(), toastWithNotices: vi.fn(), toastPotionDrink: vi.fn(), carriedChanged: vi.fn() };
  return Object.assign(Object.create(Game.prototype), {
    player, hud, world,
    realm: 'dungeon', room: 0,
    bus: createBus(),
    stats: { get: (k: string) => (k === 'reach' ? 10 : k === 'maxHearts' ? 4 : 1), all: {} },
    hands: { placed: vi.fn(), holdUp: vi.fn(), update: vi.fn() },
    particles: { burst: vi.fn() },
    pickups: { add: vi.fn(() => ({})), launch: vi.fn(), planClear: () => [], applyClear: vi.fn() },
    debris: { clearCell: vi.fn(), spawn: vi.fn(() => 0), launch() {}, tags: [], cooldown: [] },
    potions: { drink: vi.fn() },
    heal: vi.fn(),
    doors: { inDoorway: () => false },
    actors: { all: () => [] },
    labs: new Map(),
    kitchens: new Map(),
    nudge: vi.fn(),
    solid: () => false,
    input: { hit: () => true, hitBy: () => 'mouse', touchTap: null },
    camera: { position: new THREE.Vector3(5.5, 0.5, 0.5) },
    ...extra,
  });
}

describe('the game chooses and uses the active carried item', () => {
  it('chooseCarried makes a slot active, announces it once, and ignores slots out of the hand', () => {
    const g = rig([1, 2, 3]);
    (g as Rig).chooseCarried(0);
    expect(g.player.top).toBe(1);
    expect(g.hud.toast).toHaveBeenCalledWith('hand.active', expect.anything());
    expect(g.hud.carriedChanged).toHaveBeenCalledTimes(1);
    g.hud.toast.mockClear();
    g.chooseCarried(2);
    expect(g.hud.toast).not.toHaveBeenCalled();
    g.chooseCarried(5);
    g.chooseCarried(-1);
    expect(g.player.hand).toEqual([2, 3, 1]);
  });

  it('re-announces an explicitly reselected occupied slot without changing inventory', () => {
    const g = rig([flask]);
    g.chooseCarried(0, true);
    g.chooseCarried(0, true);
    expect(g.hud.toast).toHaveBeenCalledTimes(2);
    expect(g.hud.toast).toHaveBeenLastCalledWith('hand.active', { item: flaskName(flask) });
    expect(g.hud.carriedChanged).not.toHaveBeenCalled();
    expect(g.player.hand).toEqual([flask]);
    g.chooseCarried(1, true);
    g.chooseCarried(-1, true);
    expect(g.hud.toast).toHaveBeenCalledTimes(2);
  });

  it('a meal or a potion made active shows the brief popup with its name only (issue #550)', () => {
    const hearty = { potion: 'meal-hearty' as PotionId };
    const g = rig([1, hearty, flask]);
    g.chooseCarried(1);
    expect(g.hud.toast).toHaveBeenLastCalledWith('hand.active', { item: flaskName(hearty) });
    expect(g.hud.toast.mock.calls.at(-1)?.[1].item).not.toContain(flaskEffect(hearty));
    g.chooseCarried(1);
    expect(g.hud.toast).toHaveBeenLastCalledWith('hand.active', { item: flaskName(flask) });
    expect(g.hud.toastDrinkHint).not.toHaveBeenCalled();
  });

  it('stepCarried steps the choice and wraps round, and does nothing with one carried item', () => {
    const g = rig([1, 2, 3]);
    g.stepCarried(1);
    expect(g.player.hand).toEqual([2, 3, 1]);
    g.stepCarried(-1);
    expect(g.player.hand).toEqual([1, 2, 3]);
    const one = rig([4]);
    one.stepCarried(1);
    expect(one.player.activeIndex).toBe(0);
    expect(one.hud.toast).not.toHaveBeenCalled();
  });

  it('place puts the active block into the world and keeps the rest of the hand', () => {
    const g = rig([MAT.stone, MAT.dirt], 0, {
      solid: (x: number, y: number, z: number) => x === 5 && y === 0 && z === 5,
      nudge: vi.fn(),
    });
    g.tryPlace();
    expect(g.world.set).toHaveBeenCalledWith(5, 0, 4, MAT.stone);
    expect(g.player.hand).toEqual([MAT.dirt]);
  });

  it('place refuses a cell a projection stands in and keeps the block in hand (issue #301)', () => {
    const projection = { kind: 'projection', alive: true, body: { x: 5.5, y: 0, z: 4.5, hw: 0.3, h: 0.9 } };
    const g = rig([MAT.stone, MAT.dirt], 0, {
      solid: (x: number, y: number, z: number) => x === 5 && y === 0 && z === 5,
      actors: { all: () => [projection] },
    });
    g.tryPlace();
    expect(g.world.set).not.toHaveBeenCalled();
    expect(g.player.hand).toEqual([MAT.dirt, MAT.stone]);
  });

  it('throw sends the active part out and keeps the top block in hand', () => {
    const g = rig([part, MAT.stone], 0);
    g.throwTop();
    expect(g.pickups.add).toHaveBeenCalledWith('part', expect.any(Number), expect.any(Number), expect.any(Number), 0, null, expect.any(Number), part);
    expect(g.player.hand).toEqual([MAT.stone]);
  });

  it('drink drinks the active flask, and refuses when the active item is a block even with a flask on top', () => {
    const drinking = rig([flask, MAT.stone], 0);
    drinking.drink();
    expect(drinking.potions.drink).toHaveBeenCalledWith(flask);
    expect(drinking.player.hand).toEqual([MAT.stone]);

    const refusing = rig([MAT.stone, flask], 0);
    refusing.drink();
    expect(refusing.potions.drink).not.toHaveBeenCalled();
    expect(refusing.player.hand).toEqual([flask, MAT.stone]);
  });

  it('the alembic takes the active item, not the top', () => {
    const lab = newAlembic();
    const g = rig([part, MAT.stone], 0, { labs: new Map([[7, lab]]) });
    g.feedLab(1, 1, 1);
    expect(lab.bulb).toEqual([part]);
    expect(g.player.hand).toEqual([MAT.stone]);
  });

  it('the kitchen cooks the active part, and the meal goes on top', () => {
    const kitchen = newKitchen();
    const g = rig([part, MAT.stone], 0, { kitchens: new Map([[7, kitchen]]) });
    g.cookAt(1, 1, 1);
    expect(kitchen.cooks).toBeLessThan(newKitchen().cooks);
    expect(g.player.hand[0]).toBe(MAT.stone);
    expect(g.player.hand).toHaveLength(2);
    expect(typeof g.player.hand[1]).toBe('object');
    expect((g.player.hand[1] as { potion: PotionId }).potion).toBeTruthy();
  });

  it('a cooked meal is held up in both hands, and the toast names it (issue #290)', () => {
    const kitchen = newKitchen();
    const g = rig([part, MAT.stone], 0, { kitchens: new Map([[7, kitchen]]) });
    g.cookAt(1, 1, 1);
    expect(g.hands.holdUp).toHaveBeenCalledTimes(1);
    const shown = g.hands.holdUp.mock.calls[0][0];
    expect(shown.id).toMatch(/^flask\.meal-/);
    expect(g.hud.toastDrinkHint).toHaveBeenCalledWith('kitchen.cooked', expect.objectContaining({ name: expect.stringMatching(/\S/), left: 1, total: 3 }));
  });

  it('a brewed flask is not held up when the alembic brews it; it is held up only when taken out (issue #290)', () => {
    const lab = newAlembic();
    lab.bulb = [part];
    const g = rig([MAT.stone], null, { labs: new Map([[7, lab]]), solid:(_x:number,y:number)=>y===0, elementAt:()=>null });
    g.hitLab(1, 1, 1, 'negative');
    expect(lab.bulb).toEqual([]);
    expect(g.hands.holdUp).not.toHaveBeenCalled();
  });
});

describe('drinking a healing potion or meal at full health', () => {
  const healing = POTION_IDS.filter(id => POTIONS[id].heal);

  it.each(healing)('%s is drunk at full health too: its effects still apply, so items that gain from drinking work (#309)', (id) => {
    const g = rig([{ potion: id }], 0);
    g.player.hp = g.maxHp;
    g.drink();
    expect(g.potions.drink).toHaveBeenCalled();
    const rest = afterSip({ potion: id });
    expect(g.player.hand).toEqual(rest ? [rest] : []);
    expect(g.hud.toastPotionDrink).toHaveBeenCalledWith({potion: id}, [], ...(rest ? [rest] : []));
  });

  it.each(healing)('%s is drunk below full health and heals', (id) => {
    const g = rig([{ potion: id }], 0);
    g.player.hp = g.maxHp - 1;
    g.drink();
    expect(g.heal).toHaveBeenCalledWith(sipHeal({ potion: id }), `potion.${id}`);
    expect(g.potions.drink).toHaveBeenCalledWith({ potion: id });
    const rest = afterSip({ potion: id });
    expect(g.player.hand).toEqual(rest ? [rest] : []);
    expect(g.hud.toastPotionDrink).toHaveBeenCalledWith({potion: id}, [], ...(rest ? [rest] : []));
  });

  it('a potion without a heal is still drunk at full health', () => {
    const g = rig([{ potion: 'spring-tonic' }], 0);
    g.player.hp = g.maxHp;
    g.drink();
    expect(g.potions.drink).toHaveBeenCalledWith({ potion: 'spring-tonic' });
    expect(g.player.hand).toEqual([{ potion: 'spring-tonic', sips: 2 }]);
  });
});

describe('a bottle with several sips', () => {
  const press = (g: Rig, times: number) => { for (let i = 0; i < times; i++) g.drink(); };

  it('shares its heal between the sips and leaves the hand with the last one', () => {
    const g = rig([{ potion: 'mending-tonic' }], 0);
    g.player.hp = 1;
    press(g, 3);
    expect(g.heal.mock.calls.map((c: unknown[]) => c[0])).toEqual([2, 2, 2]);
    expect(g.player.hand).toEqual([]);
  });

  it('counts as one drink, whatever its sips', () => {
    const g = rig([{ potion: 'spring-tonic' }], 0);
    const drunk = vi.fn();
    g.bus.on('drink', { fn: drunk, priority: 100, source: 'test' });
    press(g, 3);
    expect(drunk).toHaveBeenCalledTimes(1);
    expect(g.player.hand).toEqual([]);
  });

  it('asks for the toxic cost once', () => {
    const g = rig([{ potion: 'spring-tonic' }], 0, { inventory: { has: (id: string) => id === 'toxicity' }, damageActor: vi.fn() });
    press(g, 3);
    expect(g.damageActor).toHaveBeenCalledTimes(1);
  });
});

describe('the input reads the carried-item controls', () => {
  type Listener = (e: Record<string, unknown>) => void;

  /** A keyboard, wheel and touch input whose global listeners the test can fire. */
  function input() {
    const listeners = new Map<string, Listener[]>();
    vi.stubGlobal('addEventListener', (type: string, fn: Listener) => { listeners.set(type, [...(listeners.get(type) ?? []), fn]); });
    vi.stubGlobal('document', { addEventListener() {}, pointerLockElement: null });
    vi.stubGlobal('matchMedia', undefined);
    const inp = new Input({} as HTMLElement);
    vi.unstubAllGlobals();
    const fire = (type: string, e: Record<string, unknown>) => listeners.get(type)?.forEach(fn => fn(e));
    return { inp, fire };
  }

  it('a number key reads its slot, and Enter reads none', () => {
    const { inp, fire } = input();
    fire('keydown', { code: 'Digit3', repeat: false, preventDefault() {} });
    expect(inp.hit('pick')).toBe(true);
    expect(inp.digit()).toBe(2);
    inp.endFrame();
    fire('keydown', { code: 'Enter', repeat: false, preventDefault() {} });
    expect(inp.hit('pick')).toBe(true);
    expect(inp.digit()).toBe(-1);
  });

  it('one wheel step per throttle window, so a free-spinning wheel does not skip slots', () => {
    const { inp, fire } = input();
    const now = vi.spyOn(performance, 'now');
    now.mockReturnValue(1000);
    fire('wheel', { deltaY: 120 });
    fire('wheel', { deltaY: 120 });
    fire('wheel', { deltaY: 120 });
    expect(inp.hit('next')).toBe(true);
    inp.endFrame();
    now.mockReturnValue(1050);
    fire('wheel', { deltaY: 120 });
    expect(inp.hit('next')).toBe(false);
    now.mockReturnValue(1200);
    fire('wheel', { deltaY: -120 });
    expect(inp.hit('previous')).toBe(true);
    now.mockRestore();
  });

  it('a tap on a hand slot is a touch pick of that slot', () => {
    const { inp } = input();
    inp.touchSlot = 2;
    inp.touchPressed.add('pick');
    expect(inp.hit('pick')).toBe(true);
    expect(inp.hitBy('pick')).toBe('touch');
  });
});

describe('Toxicity (#805)', () => {
  const toxic = { has: (id: string) => id === 'toxicity' };
  it.each([['meal-small', 4], ['meal-hearty', 8]] as const)('%s hurts instead of healing', (potion, amount) => {
    const g = rig([{ potion }], 0, { inventory: toxic, damageActor: vi.fn() });
    g.drink();
    expect(g.heal).not.toHaveBeenCalled();
    expect(g.damageActor).toHaveBeenCalledWith(g.player, amount, 'item', 'toxicity', g.player.id);
    expect(g.hud.toastPotionDrink).not.toHaveBeenCalled();
  });
  it('applies a potion before the lethal cost; an immune player keeps its effect', () => {
    for (const immune of [false, true]) {
      const g = rig([{ potion: 'spring-tonic' }], 0, {
        inventory: toxic, blasts: {}, hurtFeedback: vi.fn(), finishDeath: vi.fn(),
      });
      g.player.hp = 4;
      g.player.invulnT = immune ? 1 : 0;
      g.drink();
      expect(g.potions.drink).toHaveBeenCalledTimes(1);
      expect(g.player.hp).toBe(immune ? 4 : 0);
      if (immune) expect(g.finishDeath).not.toHaveBeenCalled();
      else {
        expect(g.finishDeath).toHaveBeenCalledWith('toxicity', g.player.id);
        expect(g.potions.drink.mock.invocationCallOrder[0]).toBeLessThan(g.finishDeath.mock.invocationCallOrder[0]);
      }
    }
  });
});
