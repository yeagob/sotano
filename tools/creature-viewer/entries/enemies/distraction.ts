import type { buildModel } from '../../../../src/entities/enemies';
import { before } from '../../before';

// Inspection loop only. Gameplay owns the variable distance, timing and hit window.
function pose(view: ReturnType<typeof buildModel>, t: number, action: boolean) {
  const s = t % 3, rest = .4 + .3 * Math.sin(t * 9);
  const pulse = !action || s < 1 ? rest : s < 1.5 ? (s - 1) * 2 : s < 2.2 ? 1 : 0;
  view.group.scale.set(1 + .35 * pulse, 1 + .2 * pulse, 1 + .35 * pulse);
  view.group.position.y = .025 * Math.sin(4.3 * t);
  return !action || s < 1 ? 'move' : s < 1.5 ? 'windup' : s < 2.2 ? 'dart' : 'recover';
}

export default { id: 'distraction', status: 'qa', before, span: 1.29, center: .185, pose };
