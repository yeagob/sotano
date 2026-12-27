// Sky hits that have no effect still give a puff. Teach negative polarity once, not on blocked positive hits.
import type { PuffApi, SkyHost, Vec3 } from '../types';

export class Puff implements PuffApi {
  private seen = false;

  constructor(private host: SkyHost) {}

  get shown(): boolean { return this.seen; }

  teach() {
    if (this.seen) return;
    this.seen = true;
    this.host.toast('toast.skyPuff');
  }

  at(p: Vec3, explain = true) {
    this.host.fx('puff', p.x, p.y, p.z, 6);
    this.host.cue('core.puff', p.x, p.y, p.z);
    if (explain) this.teach();
  }
}
