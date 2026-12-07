import { expect, it } from 'vitest';
import { TorchMotion } from '../src/render/torch-motion';

it('a fast nearby body bends the flame in its travel direction, dips its light and recovers', () => {
  const dt = 1 / 60;
  const torch = new TorchMotion(0, 2.9, 0, 0);
  const still = new TorchMotion(0, 2.9, 0, 0);
  const runner = { x: -1.5, y: 0, z: 0.5, vx: 7, vz: 0 };
  for (let i = 0; i < 20; i++) {
    runner.x += runner.vx * dt;
    torch.step(i * dt, dt, runner);
    still.step(i * dt, dt);
  }
  expect(torch.windX).toBeGreaterThan(0.4);
  expect(torch.windZ).toBe(0);
  expect(torch.energy).toBeLessThan(still.energy);
  expect(torch.height).toBeLessThan(still.height);
  expect(torch.heat).toBeLessThan(still.heat);
  for (let i = 20; i < 80; i++) {
    torch.step(i * dt, dt);
    still.step(i * dt, dt);
  }
  expect(torch.windX).toBeLessThan(0.015);
  expect(torch.energy).toBeCloseTo(still.energy, 2);
});

it('only a nearby fast pass creates a wake, and idle flames still breathe', () => {
  const torch = new TorchMotion(0, 2.8, 0, 0);
  const slow = { x: 0.5, y: 0, z: 0.5, vx: 0, vz: 4.6 };
  torch.step(0, 1/60, slow);
  const oldHeat = torch.heat, oldEnergy = torch.energy;
  expect(torch.windZ).toBe(0);
  torch.step(0.4, 1/60, { ...slow, x: 4, vz: 8 });
  expect(torch.windZ).toBe(0);
  expect(torch.heat).not.toBe(oldHeat);
  expect(torch.energy).not.toBe(oldEnergy);
  torch.step(1, 1/60, { ...slow, y: 8, vz: 8 });
  expect(torch.windZ).toBe(0);
  torch.step(1.1, 1/60, { ...slow, vz: -8 });
  expect(torch.windZ).toBeLessThan(0);
});
