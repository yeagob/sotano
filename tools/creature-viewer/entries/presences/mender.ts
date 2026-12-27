import { figureBefore } from '../../presence-before';
import v1 from '../../presence-v1/mender-light';

export default { id: 'mender', before: figureBefore, v1, action: false } as const;
