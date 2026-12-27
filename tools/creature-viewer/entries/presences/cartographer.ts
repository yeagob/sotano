import { figureBefore } from '../../presence-before';
import v1 from '../../presence-v1/cartographer-light';

export default { id: 'cartographer', before: figureBefore, v1, action: false } as const;
