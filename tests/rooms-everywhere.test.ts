import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { FLOOR_DESIGNS } from '../src/content/floors';
import { AIR, MAT } from '../src/content/materials';
import { ROOM_TEMPLATES, WANDERER_TEMPLATE } from '../src/content/rooms';
import { RoomBox } from './helpers/rooms/box';
import { areaAsDrawn, describeArea, failsRule, outOfReach } from './helpers/rooms/everywhere';
import { floorsOf } from './helpers/rooms/route';
import { sampleRooms } from './helpers/rooms/sample';

const wanted = (process.env.ROOM_FLOORS ?? '').split(',').filter(Boolean).map(Number), out = process.env.ROOM_REPORT;
const floors = wanted.length ? wanted : FLOOR_DESIGNS.map(d => d.floor);
const runs = Number(process.env.EVERYWHERE_RUNS) || 2, from = Number(process.env.EVERYWHERE_FROM) || 1;
const ORNATE = new Set(['central-temple']);
const templates = new Map([...ROOM_TEMPLATES, WANDERER_TEMPLATE].map(t => [t.id, t]));

it('reaches every place of every room as it comes out in a run', { timeout: 600000 }, () => {
  const found: { id: string; floor: number; type: string; seed: number; areas: ReturnType<typeof areaAsDrawn>[]; fails: string[] }[] = [];
  for (let n = from; n < from + runs; n++) for (const { floor, world, result } of floorsOf(n * 7717, floors)) for (const room of result.rooms) {
    if (room.presence || ORNATE.has(room.template)) continue;
    const areas = outOfReach(RoomBox.copy(world, room), templates.get(room.template)!, room).filter(failsRule);
    found.push({ id: room.template, floor, type: room.type, seed: n * 7717, areas: areas.map(a => areaAsDrawn(a, room)), fails: areas.map(a => describeArea(a, room)) });
  }
  if (out) {
    mkdirSync(out, { recursive: true });
    writeFileSync(`${out}/runs-${from}.json`, JSON.stringify(found, null, 1));
  }
  expect([...new Map(found.filter(r => r.fails.length).map(r => [r.id, `floor ${r.floor} ${r.id}, run ${r.seed}: ${r.fails.join(' | ')}`])).values()]).toEqual([]);
});

it('finds a ledge without steps, a hole without a way back and an open room without fault', () => {
  const { room, settled, template } = sampleRooms([5], new Set(['three-pots'])).samples[0], clean = () => {
    const box = settled.clone();
    for (let z = 0; z < room.d; z++) for (let x = 0; x < room.w; x++) for (let y = -4; y < room.height; y++) box.put(x, y, z, y < 0 ? MAT.stone : AIR);
    return box;
  };
  const said = (box: RoomBox) => outOfReach(box, template, room).map(a => describeArea(a, room).replace(/\d+,\d+ /, ''));
  expect(said(clean())).toEqual([]);
  const ledge = clean();
  for (let y = 0; y < 2; y++) ledge.put(3, y, 1, MAT.stone);
  expect(said(ledge)).toEqual(['out of reach on foot from E, N, S, W: top h2 (1 places)']);
  ledge.put(4, 0, 1, MAT.stone);
  expect(said(ledge)).toEqual([]);
  const hole = clean();
  for (let y = -3; y < 0; y++) hole.put(3, y, 1, AIR);
  expect(said(hole)).toEqual(['no way back on foot from the ground h-3 (1 places)']);
  const cell = clean();
  for (let z = 0; z < room.d; z++) for (let y = 0; y < room.height; y++) cell.put(3, y, z, MAT.stone);
  expect(said(cell).some(s => s.includes('projections rise in'))).toBe(true);
});
