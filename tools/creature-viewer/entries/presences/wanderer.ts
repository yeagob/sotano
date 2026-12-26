import { figureBefore } from '../../presence-before';

const pose = (_view: unknown, _t: number, action: boolean) => action ? 'walk' : '';

export default { id: 'wanderer', before: figureBefore, pose } as const;
