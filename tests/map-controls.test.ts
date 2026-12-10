import { describe, expect, it } from 'vitest';
import { clampMapSize, clampMapZoom, defaultMapSize, loadMapSize, saveMapSize, visibleMapPickups } from '../src/game/map-controls';
import type { MetaStore } from '../src/game/meta';
function memory(): MetaStore & { value: string | null } { return { value: null, read() { return this.value; }, write(s) { this.value = s; } }; }
const here = {x: 0, y: 1, z: 0};
const pickup = {x: 2, y: 1, z: 0, type: 'item' as const, room: 20, taken: false, visible: true};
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
  it('shows only spawned, visible, close, unobstructed pickups in the current room', () => {
    const candidates = [pickup, {...pickup,taken:true}, {...pickup,visible:false}, {...pickup,empty:true}, {...pickup,room:21}, {...pickup,x:50}];
    expect(visibleMapPickups(candidates,here,20,()=>true)).toEqual([pickup]);
    expect(visibleMapPickups([pickup],here,20,()=>false)).toEqual([]);
  });
});

describe('map rendering', () => {
  it('only emits the item legend when zoomed and visible markers exist', async () => {
    const { starMapHtml } = await import('../src/game/star-map');
    const map = {kind: 'floor' as const, depth: 1, w: 1, h: 1, stars: [{id: 20, gx: 0, gz: 0, type:'normal' as const, state:'here' as const, cartographer:false}], lines: [] as [number,number][], markers: [{x:2,z:0,room:20,u:0,v:0,type:'item' as const}]};
    const initial = starMapHtml({...map, markers:[]}, 'keyboard', 1);
    expect(initial).toContain('data-act="map-zoom-in"'); expect(initial).not.toContain('Nearby visible pickups:');
    const close = starMapHtml(map,'keyboard',2);
    expect(close).toContain('200%'); expect(close).toContain('Nearby visible pickups:'); expect(close).toContain('viewBox="0 0 18 18"');
    expect(starMapHtml(map,'keyboard',1)).toContain('viewBox="0 0 36 36"');
  });
});
