// The new harbour keeps its old seed anchor and lets the player walk dry-footed to every home.
import { AIR, MAT } from '../content/materials';
import type { Structure } from './biomes';
import { RELIEF_LOW, SEA } from './void';
import { DEEP_PORT_DIVE, PORT_DIVE, portApneaCell } from './port-apnea';

const DECK = SEA + 2;
const DOCK = SEA + 1;
const roofs = [MAT.flagstone, MAT.slate, MAT.stone, MAT.wetbrick];
const blankets = [MAT.moss, MAT.dryleaf, MAT.breathleaf, MAT.cavemoss];
const doorGap = 2;
const columns = [-30, -10, 10, 30];
const trades = ['netter', 'boatwright', 'potter', 'gardener'] as const;
const floor = (u: number, w: number) => {
  const col = Math.round((u + 30) / 20);
  if (col < 0 || col >= columns.length) { return false; }
  const a = Math.abs(u - columns[col]), b = Math.abs(w);
  return a <= 6 && b >= 5 && b <= 19 || a <= 1 && b <= 5;
};
function hull(u: number, d: number, w: number) {
  const along = Math.abs(u - 42), across = Math.abs(w - 5);
  if (along > 3 || across > 1 || (along === 3 && across !== 0)) { return -1; }
  if (d === SEA) { return MAT.raftwood; }
  // A short mast and a triangular woven sail distinguish the harbour from the boardwalk at a distance.
  if (d > DOCK && u === 42 && w === 5 && d <= DOCK + 6) { return MAT.log; }
  if (d >= DOCK + 3 && d <= DOCK + 5 && w === 5 && u > 42 && u <= 42 + (6 - (d - DOCK))) { return MAT.dryleaf; }
  if (d !== DOCK) { return -1; }
  return along === 3 || across === 1 ? MAT.log : u === 42 ? MAT.raftwood : AIR;
}
function portCell(u: number, d: number, w: number, ground: number, deep = false): number {
  const apnea = portApneaCell(u,d,w,deep);
  if (apnea >= 0) return apnea;
  const b = Math.abs(w);
  const pier = (u >= -38 && u <= 36 && b <= 2) || floor(u, w);
  const landing = u > 36 && u <= 51 && b <= 1 || u >= 49 && u <= 51 && b <= 6;
  if (pier || landing) {
    const level = landing ? DOCK : DECK;
    if (d === level) { return MAT.crate; }
    if (d < level && d > ground && ((u % 4 === 0 && b === 2) || (Math.abs(u) % 20 === 4 && (b === 6 || b === 18)) || (landing && u % 3 === 0 && b === 1))) { return MAT.log; }
    if (landing && d === DOCK + 1 && u === 50 && b === 6) { return MAT.log; }
  }
  // Mooring steps descend through the last dry block to water level so swimmers can climb back aboard.
  if (u === 51 && b >= 7 && b <= 8 && d === DOCK - (b - 6)) { return MAT.raftwood; }
  const boat = hull(u, d, w);
  if (boat >= 0) { return boat; }
  const col = Math.round((u + 30) / 20);
  if (col < 0 || col > 3 || b < 5 || b > 19) { return -1; }
  const du = u - columns[col], a = Math.abs(du), dw = b - 12, c = Math.abs(dw), y = d - DECK;
  if (a > 5 || c > 6 || y < 1) { return -1; }
  const trade = (col + (w < 0 ? 0 : 1)) % 4;
  // A low, long gable and an overhanging ridge read differently from the stepped mountain stone.
  if (y >= 5) {
    const ridge = 5 + (trade % 2 === 0 ? Math.floor((5 - a) / 2) : Math.floor((6 - c) / 2));
    if (y === ridge) { return roofs[trade]; }
    if (y < ridge && (c === 5 && a <= 4 || a === 4 && c <= 5)) { return MAT.log; }
    // A potter fires bowls, not every house needs a chimney.
    if (trade === 2 && du === 3 && dw === -3 && y <= 8) { return MAT.brick; }
    return -1;
  }
  if (a > 4 || c > 5) { return -1; }
  if (a === 4 || c === 5) {
    if (a === 4 && c === 5) { return MAT.log; }
    if (dw === -5 && a < doorGap && y <= 3) { return AIR; }
    if (y === 2 && (a === 4 && c < 2 || dw === 5 && a < 2)) { return AIR; }
    return y === 4 || (c === 5 && a === 2 && dw < 0) ? MAT.log : trade === 2 ? MAT.palestone : trade === 3 ? MAT.raftwood : MAT.crate;
  }
  // A berth with pale pillow and woven blanket, always on the left. Clear aisle down its middle.
  if (y === 1 && du === -3 && dw >= 1 && dw <= 3) { return dw === 3 ? MAT.palestone : blankets[trade]; }
  // The common exterior chest layer owns the solid block on its reserved floor cell.
  // Distinct work corners: net rack, two-handed joiner's bench, potter's kiln, and nursery boxes.
  if (trade === 0 && du === 3 && dw >= -3 && dw <= -1) { return y === 3 || y <= 2 && dw !== -2 ? MAT.bamboo : AIR; }
  if (trade === 1 && du >= 1 && du <= 3 && dw === -2) { return y === 2 ? MAT.raftwood : y === 1 && du !== 2 ? MAT.log : AIR; }
  if (trade === 2 && du >= 2 && dw >= -3 && dw <= -2 && y <= 2) { return y === 1 || du === 3 ? MAT.brick : AIR; }
  if (trade === 3 && du === 3 && dw >= -3 && dw <= -1) { return y === 1 ? MAT.loam : y === 2 && dw !== -2 ? MAT.youngleaf : AIR; }
  return AIR;
}

/** All positions are whole world cells; d is relative to the surface grass, not absolute world Y.
 *  IDs are stable even if a future version changes the order in which the sampler draws each house. */
export function createPortVillage(vx: number, vz: number, includeStations = false, deep = false) {
  const chests = ([-1, 1] as const).flatMap(side => columns.map((col, i) => ({
    id: 'port:' + (side < 0 ? 'north-' : 'south-') + trades[(i + (side < 0 ? 0 : 1)) % 4], x: vx + col + 2, z: vz + side * 15, d: DECK + 1,
    keys: ([1, 2, 1, 3] as const)[(i + (side < 0 ? 0 : 1)) % 4],
  })));
  const structure: Structure & { expandedPort: true } = {
    expandedPort: true,
    key: 'village', x0: vx - 38, x1: vx + 51, z0: vz - 19, z1: vz + 19, d0: deep ? DEEP_PORT_DIVE.d - 1 : RELIEF_LOW, d1: DECK + 8,
    at: (x, d, z, ground) => portCell(x - vx, d, z - vz, ground, deep),
  };
  const dive = deep ? DEEP_PORT_DIVE : PORT_DIVE;
  const reward = { id: 'port:freediving', x: vx + dive.u, z: vz + dive.w, d: dive.d, item: 'freediving' };
  // Two different north houses: the potter's cookfire and the boatwright's lab are additions behind the main aisles.
  const stations = [
    { id: 'port:kitchen', kind: 'kitchen', x: vx + 8, z: vz - 16, d: DECK + 1 },
    { id: 'port:laboratory', kind: 'laboratory', x: vx - 12, z: vz - 16, d: DECK + 1 },
  ] as const;
  return { structure, chests, reward, entrance: { x: vx, z: vz, d: DECK + 1 }, ...(includeStations ? { stations } : {}) };
}
