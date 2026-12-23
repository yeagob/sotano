import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { CompanionFlight } from '../src/game/companion-flight';
import { FriendshipFrame } from '../src/game/friendship-frame';
const clear = () => false, dt = 1 / 60;
function rig(aspect: number, fov = 75) {
  const f = new CompanionFlight(), frame = new FriendshipFrame(), c = new PerspectiveCamera(fov, aspect, .05, 200);
  const pos = new Vector3();
  function tick(yaw = 0, pitch = 0, solid = clear as (x: number, y: number, z: number) => boolean, x = 0) {
    c.position.set(x, 1.6, 0); c.rotation.set(pitch, yaw, 0, 'YXZ'); c.updateMatrixWorld();
    f.update(dt, x, 1.6, 0, -Math.sin(yaw), -Math.cos(yaw), solid, frame.update(pitch, fov, aspect));
    return pos.set(f.x, f.y, f.z).project(c);
  }
  return { f, tick };
}
describe('Friendship in the player camera', () => {
  for (const aspect of [4/3, 16/9, 21/9, .65]) it('keeps sprite inside upper left at aspect ' + aspect, () => {
    const { f, tick } = rig(aspect, 80);
    expect(tick(.6, .35).x).toBeLessThan(-1);
    expect(f.opacity).toBe(0);
    for (let i=0;i<240;i++) tick(.6, .35);
    const p = tick(.6, .35);
    expect(p.x).toBeGreaterThan(-.88); expect(p.x).toBeLessThan(-.4);
    expect(p.y).toBeGreaterThan(.38); expect(p.y).toBeLessThan(.82);
    expect(f.opacity).toBe(1);
  });

  it('does not draw across the crosshair when turning and returns after a warp', () => {
    const { f, tick } = rig(16/9);
    for (let i=0;i<300;i++) {
      const p = tick(i < 100 ? 0 : (i - 100) * .035, .18 * Math.sin(i / 35));
      if (p.z > -1 && p.z < 1 && Math.abs(p.x)<.22 && Math.abs(p.y)<.22) expect(f.opacity).toBe(0);
    }
    let recovered = false;
    for(let i=0;i<160;i++) {
      const p = tick(0,0,clear,90);
      if (i<30 && f.opacity === 0 && (p.x < -1 || p.y > 1) && Math.abs(f.x - 90) < 10) recovered=true;
    }
    expect(recovered).toBe(true); expect(f.opacity).toBe(1);
  });

  it('enters from above when the left entrance is blocked and waits hidden when both are blocked', () => {
    const { f, tick } = rig(16/9);
    const boxed = (x: number, y: number) => x <= -3 || y >= 3;
    for (let i=0; i<70; i++) {
      tick(0,0,boxed,.5);
      expect(f.opacity).toBe(0);
    }
    let fromTop = false;
    for (let i=0;i<180;i++) {
      const p = tick(0,0,(x:number)=>x<=-3,.5);
      if (p.y>1 && f.opacity===0 && p.z<1 && p.z>-1) fromTop=true;
    }
    expect(fromTop).toBe(true); expect(f.opacity).toBe(1);
  });

  it('does not appear inside walls while following a single-file corridor', () => {
    const { f, tick } = rig(16/9);
    const corridor = (x:number,y:number) => x !== 0 || y<0 || y>=2;
    for (let i=0;i<180;i++) {
      tick(0,0,corridor,.5);
      expect(CompanionFlight.boxClear(f.x,f.y,f.z,corridor)).toBe(true);
      expect(f.opacity).toBe(0);
    }
  });
});
