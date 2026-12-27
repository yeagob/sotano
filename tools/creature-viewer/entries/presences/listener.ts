import { figureBefore } from '../../presence-before';
import v1 from '../../presence-v1/listener-light';

export default { id: 'listener', before: figureBefore, v1, action: false } as const;
