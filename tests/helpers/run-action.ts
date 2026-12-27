import { defaultMeta } from '../../src/game/meta';
import { emptyCache } from '../../src/game/polaroid';
import { planImport } from '../../src/save/transfer';

export function runAction(run: unknown): string {
  const meta = { ...defaultMeta(), readOnly: false } as never;
  const plan = planImport({ ok: true, meta: undefined, photos: undefined, run } as never, { meta, photos: emptyCache(), hasRun: false, runUnderWay: false });
  return plan.ok ? plan.run : plan.reason;
}
