import { PRESENCES, type RoomPresence } from '../content/presences';
import type { ElderPlace } from '../content/presences/elder-story';
import { HOME_CALM_REACH, HOME_CALM_SECONDS, HOME_CALM_SPEED } from '../content/presences/homes';
import { OUTER_LANDMARK_KEYS, type OuterLandmarkKey } from '../world/outer-landmark';
import { CHILD_BUILD_BLOCKS } from './build-count';

export const HOME_IDS: readonly RoomPresence[] = [...PRESENCES.map(p => p.id as RoomPresence), 'boundary'];

export type PlaceId = OuterLandmarkKey | RoomPresence;

export interface HomeRecord {
  met: RoomPresence[];
  done: RoomPresence[];
  garden?: number[];
  blocks?: number;
  page?: ElderPlace;
  entered?: OuterLandmarkKey[];
  ways?: PlaceId[];
}

export type CalmState = 'waiting' | 'broken' | 'open';

export class HomeMeetings {
  readonly met = new Set<RoomPresence>();
  readonly done = new Set<RoomPresence>();
  readonly entered = new Set<OuterLandmarkKey>();
  ways: PlaceId[] = [];
  garden: number[] = [];
  blocks: number | null = null;
  page: ElderPlace | null = null;
  private calm = 0;
  private disturbed = false;

  finish(id: RoomPresence): boolean {
    if (this.done.has(id)) return false;
    this.met.add(id);
    this.done.add(id);
    if (id === 'child') this.blocks = null;
    if (id === 'elder') this.page = null;
    if (id === 'gardener') this.garden = [];
    return true;
  }

  build() {
    if (this.blocks !== null) this.blocks = Math.min(CHILD_BUILD_BLOCKS, this.blocks + 1);
  }

  get blocksLeft(): number { return CHILD_BUILD_BLOCKS - (this.blocks ?? 0); }

  disturb() { this.disturbed = true; }

  settle(away: number, speed: number, dt: number): CalmState {
    const broken = this.disturbed;
    this.disturbed = false;
    if (away > HOME_CALM_REACH || broken) {
      this.calm = 0;
      return broken && away <= HOME_CALM_REACH ? 'broken' : 'waiting';
    }
    if (speed <= HOME_CALM_SPEED) this.calm += dt;
    return this.calm >= HOME_CALM_SECONDS ? 'open' : 'waiting';
  }

  snapshot(): HomeRecord | null {
    if (!this.met.size && !this.entered.size && !this.ways.length) return null;
    return {
      met: HOME_IDS.filter(id => this.met.has(id)),
      done: HOME_IDS.filter(id => this.done.has(id)),
      ...(this.garden.length ? { garden: [...this.garden] } : {}),
      ...(this.blocks === null ? {} : { blocks: this.blocks }),
      ...(this.page ? { page: { ...this.page } } : {}),
      ...(this.entered.size ? { entered: OUTER_LANDMARK_KEYS.filter(k => this.entered.has(k)) } : {}),
      ...(this.ways.length ? { ways: [...this.ways] } : {}),
    };
  }

  restore(record: HomeRecord | undefined) {
    this.met.clear();
    this.done.clear();
    this.entered.clear();
    for (const k of record?.entered ?? []) this.entered.add(k);
    this.ways = [...record?.ways ?? []];
    for (const id of record?.met ?? []) this.met.add(id);
    for (const id of record?.done ?? []) this.done.add(id);
    this.garden = [...record?.garden ?? []];
    this.blocks = record?.blocks ?? null;
    this.page = record?.page ? { ...record.page } : null;
    this.calm = 0;
    this.disturbed = false;
  }
}
