import { mkdirSync, writeFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { FLOOR_DESIGNS } from '../src/content/floors';
import { AIR, MAT } from '../src/content/materials';
import { ROOM_TEMPLATES } from '../src/content/rooms';
import { checkRoom, type RoomReport } from './helpers/rooms/check';
import { Likeness } from './helpers/rooms/likeness';
import { sampleRooms, versionsOn, type RoomSample } from './helpers/rooms/sample';

const listed = (name: string) => (process.env[name] ?? '').split(',').filter(Boolean);
const only = new Set(listed('ROOMS')), wanted = listed('ROOM_FLOORS').map(Number);
const floors = (wanted.length ? wanted : FLOOR_DESIGNS.map(d => d.floor)).filter(k => versionsOn(k, only).length);
const out = process.env.ROOM_REPORT;
const reports: RoomReport[] = [];

it('gives every room its own id', () => {
  const ids = ROOM_TEMPLATES.map(t => t.id);
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
});

describe('every room played by an automatic player', () => {
  const likeness = new Likeness(ROOM_TEMPLATES);
  for (const k of floors) it(`floor ${k}`, { timeout: 600000 }, () => {
    const { samples, missing } = sampleRooms([k], only);
    const found = samples.map(s => checkRoom(s, likeness));
    reports.push(...found);
    expect(missing, 'rooms that never came out').toEqual([]);
    expect(found.filter(r => r.fails.length).map(r => `${r.id}: ${r.fails.join(' | ')}`)).toEqual([]);
  });
});

afterAll(() => {
  if (!out) return;
  mkdirSync(out, { recursive: true });
  for (const k of new Set(reports.map(r => r.floor))) writeFileSync(`${out}/floor-${k}.json`, JSON.stringify(reports.filter(r => r.floor === k), null, 1));
});

describe('the automatic player finds what is wrong', () => {
  const room = (floor: number, id: string) => sampleRooms([floor], new Set([id])).samples.find(s => s.template.id === id)!;
  const fails = (s: RoomSample) => checkRoom(s, new Likeness([])).fails.join(' | ');

  it('a nook sealed in obsidian', () => {
    const s = room(5, 'three-pots'), [c, r, h] = s.template.nooks![0];
    const x = s.room.flipX ? s.room.w - 1 - c : c, z = s.room.flipZ ? s.room.d - 1 - r : r;
    expect(fails(s)).toBe('');
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) for (let y = -1; y < s.room.height; y++) if (dx || dz || y >= h + 2) s.settled.put(x + dx, y, z + dz, MAT.obsidian);
    expect(fails(s)).toMatch(/nook .*no way even building/);
  });

  it('a door walled off, and a door nobody can stand at', () => {
    const s = room(5, 'three-pots');
    for (let z = 0; z < s.room.d; z++) for (let y = 0; y < s.room.height; y++) s.settled.put(2, y, z, MAT.obsidian);
    expect(fails(s)).toMatch(/E to W: no way even building/);
    for (let y = 0; y < 3; y++) s.settled.put(0, y, 3, MAT.obsidian);
    expect(fails(s)).toMatch(/door W: nobody can stand/);
  });

  it('a pit with nothing to climb out with', () => {
    const s = room(5, 'three-pots');
    for (let z = 2; z <= 4; z++) for (let x = 5; x <= 8; x++) for (let y = -4; y < 0; y++) s.settled.put(x, y, z, x > 5 && x < 8 && z === 3 && y > -4 ? AIR : MAT.obsidian);
    for (let z = 0; z < s.room.d; z++) for (let x = 0; x < s.room.w; x++) if (z !== 3 || x < 6 || x > 7) s.settled.put(x, -1, z, MAT.obsidian);
    for (let z = 0; z < s.room.d; z++) for (let x = 0; x < s.room.w; x++) for (let y = 0; y < s.room.height; y++) if (s.settled.solid(x, y, z)) s.settled.put(x, y, z, AIR);
    expect(fails(s)).toMatch(/no way out of/);
  });

  it('water that spilled and a room drawn twice', () => {
    const s = room(3, 'washhouse');
for (let z = 0; z < s.room.d; z++) for (let x = 0; x < s.room.w; x++) if (s.settled.water(x, -1, z)) s.settled.put(x, -1, z, AIR);
    expect(fails(s)).toMatch(/left alone/);
    expect(new Likeness([{ ...s.template, id: 'twin' }]).closest(s.template)).toEqual({ id: 'twin', share: 1 });
  });
});
