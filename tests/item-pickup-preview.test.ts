import { ITEM_BY_ID } from '../src/content/items';
import { expect, it, vi } from 'vitest';
vi.hoisted(() => { vi.stubGlobal('matchMedia', () => ({ matches: false })); });
import { Game } from '../src/game/game';

it.each([true, false])('practice pickup keeps inventory and gain events with preview %s', (pickupPreview) => {
  const instance = { def: { id: 'preview-test', color: 0xbeefed }, uid: 'preview-test-1' };
  const gain = { instance, changes: [], newSynergies: [] };
  const game = Object.assign(Object.create(Game.prototype), {
    runItemById: new Map(ITEM_BY_ID),
    pickupPreview,
    inventory: { items: [], gain: vi.fn() },
    pools: { gained: vi.fn() },
    reofferRoots: vi.fn(),
    bus: { emit: vi.fn() },
    clampHealth: vi.fn(),
    hud: { setItems: vi.fn(), itemBanner: vi.fn(), flash: vi.fn() },
    hands: { holdUp: vi.fn() },
    player: { body: { x: 0, y: 0, z: 0 } },
    particles: { burst: vi.fn() },
  });
  game.inventory.gain.mockImplementation(() => {
    game.inventory.items.push(instance);
    return gain;
  });
  game.give(instance.def.id);
  expect(game.inventory.items).toEqual([instance]);
  expect(game.hud.setItems).toHaveBeenCalledWith([instance.def]);
  expect(game.bus.emit).toHaveBeenCalledWith('itemGained', { id: instance.def.id, uid: instance.uid });
  expect(game.hud.flash).toHaveBeenCalledTimes(1);
  expect(game.hud.itemBanner).toHaveBeenCalledTimes(pickupPreview ? 1 : 0);
  expect(game.hands.holdUp).toHaveBeenCalledTimes(pickupPreview ? 1 : 0);
});
