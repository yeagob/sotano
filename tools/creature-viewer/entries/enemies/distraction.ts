import type { buildModel } from '../../../../src/entities/enemies';
import { before } from '../../before';

// Inspection loop only. Gameplay owns the variable distance, timing and hit window.
function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const s = t % 2.8, rest = .4 + .3 * Math.sin(t * 9);
  const pulse = !action || s < 0.15 || s >= 2.05 ? rest : s < 0.65 ? (s - 0.15) * 2 : s < 1.35 ? 1 : 0;
  view.group.scale.set(1 + .35 * pulse, 1 + .2 * pulse, 1 + .35 * pulse);
  view.group.position.y = .025 * Math.sin(4.3 * t);
  return { state: !action || s < 0.15 || s >= 2.05 ? 'move' : s < 0.65 ? 'windup' : s < 1.35 ? 'dart' : 'recover', pulse };
}

export default { id: 'distraction', before, span: 1.29, center: .185, pose };
