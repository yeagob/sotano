import { describe, expect, it } from 'vitest';
import { clampMapSize, clampMapZoom, defaultMapSize, floorMapPickups, loadMapSize, saveMapSize, type MapPickup } from '../src/game/map-controls';
import type { MetaStore } from '../src/game/meta';
import { mapInspection, starMapHtml, type FloorStarMap } from '../src/game/star-map';
function memory(): MetaStore & { value: string | null } { return { value: null, read() { return this.value; }, write(s) { this.value = s; } }; }
const practice: MapPickup = {x: 2, y: 1, z: 0, type: 'item', taken: false, item: {id:'practice'}, carried: null};
describe('map sizing and zoom', () => {
  it('starts twice as large on desktop without changing phone default', () => {
    expect(defaultMapSize('keyboard')).toBe(200); expect(defaultMapSize('gamepad')).toBe(200); expect(defaultMapSize('touch')).toBe(100);
  });
  it('clamps, snaps and persists independent desktop and phone choices', () => {
    const store = memory(); expect(loadMapSize('keyboard', store)).toBe(200); expect(loadMapSize('touch', store)).toBe(100);
    saveMapSize('keyboard', 170, store); saveMapSize('touch', 80, store);
    expect(loadMapSize('gamepad', store)).toBe(170); expect(loadMapSize('touch', store)).toBe(80);
    expect(clampMapSize(999)).toBe(250); expect(clampMapSize(3)).toBe(50); expect(clampMapSize(NaN)).toBe(200); expect(clampMapSize(110, 'touch')).toBe(100);
    expect(clampMapZoom(99)).toBe(3); expect(clampMapZoom(-10)).toBe(1); expect(clampMapZoom(1.7)).toBe(1.5);
  });
});
const map: FloorStarMap = {kind: 'floor', depth: 1, w: 17, h: 1, stars: [
  {id: 20, gx: 0, gz: 0, type: 'normal', state: 'here', cartographer: false},
  {id: 21, gx: 4, gz: 0, type: 'normal', state: 'known', cartographer: false},
  {id: -1, gx: 7, gz: 0, type: 'normal', state: 'told', cartographer: true},
  {id: 29, gx: 16, gz: 0, type: 'normal', state: 'visited', cartographer: false},
], lines: [], markers: [{room:20,type:'item',count:1},{room:29,type:'key',count:2}]};
describe('left-behind room loot and navigation', () => {
  it('reads authored floor location and discovered rooms only, not current distance, room, line of sight or meshes', () => {
    const key = {...practice, type:'key' as const, item:null};
    const picks = [practice, {...key,x:300}, {...key,x:301}, {...key,x:200}, {...key,x:300,y:-20}, {...key,taken:true}, {...practice,item:null}, {...practice,type:'part' as const}];
    expect(floorMapPickups(picks, new Set([20,29]), q => q.y < 0 ? -1 : q.x >= 300 ? 29 : q.x >= 200 ? 21 : 20)).toEqual(map.markers);
  });
  it('starts with the whole surveyed floor; zoom lets you select distant rooms without revealing unvisited ones', () => {
    const initial = starMapHtml(map,'keyboard');
    expect(initial).toContain('viewBox="0 0 204 36"');
    expect(initial).not.toContain('Items left in this room:');
    expect(initial).not.toContain('map-room-next');
    expect(mapInspection(map, 21).centre?.id).toBe(20);
    expect(mapInspection(map, 29).order.map(s=>s.id)).toEqual([20,29]);
    const current=starMapHtml(map,'keyboard',2,20), distant=starMapHtml(map,'keyboard',2,29);
    expect(current).toContain('viewBox="0 0 102 18"'); expect(current).toContain('Practice ×1');
    expect(distant).toContain('viewBox="102 0 102 18"'); expect(distant).toContain('Key ×2');
    expect(distant).not.toContain('Practice ×1'); expect(distant).toContain('Room 2 of 2');
  });
});
