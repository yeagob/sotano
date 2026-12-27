import { boundaryBefore } from '../../presence-before';
import v1 from '../../presence-v1/boundary-light';

export default { id: 'boundary', before: boundaryBefore, v1, action: false } as const;
