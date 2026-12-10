import { describe, expect, it } from 'vitest';
import { InventoryPanels } from '../src/game/inventory-panels';

describe('inventory panel defaults and chakra reveal', () => {
  it('starts with stats expanded and chakras collapsed', () => {
    const panels = new InventoryPanels();
    expect(panels.stats).toBe(true);
    expect(panels.chakras).toBe(false);
    panels.observeChakras(false);
    expect(panels.chakras).toBe(false);
  });

  it('reveals the first open chakra once, then respects manual choices', () => {
    const panels = new InventoryPanels();
    panels.chakras = true;
    panels.chakras = false;
    panels.observeChakras(false);
    panels.observeChakras(true);
    expect(panels.chakras).toBe(true);
    panels.chakras = false;
    panels.observeChakras(true);
    panels.observeChakras(false);
    panels.observeChakras(true);
    expect(panels.chakras).toBe(false);
    panels.stats = false;
    panels.observeChakras(true);
    expect(panels.stats).toBe(false);
  });

  it('reveals a chakra already unlocked in a continued run', () => {
    const panels = new InventoryPanels();
    panels.observeChakras(true);
    expect(panels.chakras).toBe(true);
  });

  it('starts each new game with independent defaults', () => {
    const first = new InventoryPanels();
    first.observeChakras(true);
    first.stats = false;
    const second = new InventoryPanels();
    expect(second.stats).toBe(true);
    expect(second.chakras).toBe(false);
    second.observeChakras(true);
    expect(second.chakras).toBe(true);
  });
});
