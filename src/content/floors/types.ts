import type { PalToken } from '../palette';
import type { RoomTemplate } from '../rooms';

export type PropKind = 'icicle' | 'stalactite' | 'root' | 'chain' | 'crystal' | 'fern' | 'grass' | 'mushroom' | 'vine' | 'rubble';

export interface AmbienceProp {
  readonly kind: PropKind;
  readonly share: number;
  readonly tones?: readonly [PalToken, PalToken, PalToken];
}

export interface Ambience {
  readonly key: string;
  readonly wall: string;
  readonly floor: string;
  readonly trim: string;
  readonly base?: string;
  readonly ceiling?: string;
  readonly pillar?: string;
  readonly post?: { readonly material: string; readonly every: number };
  readonly patch?: { readonly material: string; readonly share: number };
  readonly props?: readonly AmbienceProp[];
}

export interface FloorDesign {
  readonly floor: number;
  readonly ambiences: readonly Ambience[];
  readonly rooms: readonly RoomTemplate[];
  readonly keeps?: readonly string[];
  readonly carved?: readonly string[];
}
