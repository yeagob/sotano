import type { BodyInput } from '../input/input';
import type { DashDir } from '../input/gestures';
import type { Act } from './brain';

type Action = Parameters<BodyInput['held']>[0];

const DIRS: readonly DashDir[] = ['forward', 'back', 'left', 'right'];

export class CloneInput implements BodyInput {
  lookDX = 0;
  lookDY = 0;
  sensitivity = 0;
  touchDashHeld = null;
  dashDir: DashDir | null = null;
  move = { x: 0, y: 0 };
  private down = new Set<Action>();
  private pressed = new Set<Action>();

  held(a: Action) { return this.down.has(a); }
  hit(a: Action) { return this.pressed.has(a); }

  read(act: Act, yaw: number) {
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const local = (x: number, z: number) => ({ x: cos * x - sin * z, y: -(sin * x + cos * z) });
    this.move = local(act.x, act.z);
    this.pressed.clear();
    this.down.clear();
    if (act.jump) this.pressed.add('jump');
    if (act.jump || act.rise) this.down.add('jump');
    if (act.run) this.down.add('run');
    if (act.crouch) this.down.add('crouch');
    this.dashDir = null;
    if (!act.dash) return;
    const d = local(act.dash.x, act.dash.z);
    const along: Record<DashDir, number> = { forward: d.y, back: -d.y, left: -d.x, right: d.x };
    this.dashDir = DIRS.reduce((a, b) => (along[b] > along[a] ? b : a));
    this.pressed.add('dash');
  }
}
