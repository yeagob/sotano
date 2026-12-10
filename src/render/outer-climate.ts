// The surface's air describes where you are travelling, never what generation or simulation did.
// The semantic biome weights (including the neutral Void) are supplied by the run's geography.
import { BIOME, type BiomeKind } from '../world/biomes';

export const OUTDOOR_ATMOSPHERE_FROM = 53;
export const CLIMATES = [BIOME.desert, BIOME.ice, BIOME.mountains, BIOME.sea] as const;
export type ClimateWeights = Readonly<Record<BiomeKind, number>>;
export interface Bearing { x: number; z: number }
export interface ClimateDirections { desert: Bearing | undefined; ice: Bearing | undefined; mountains: Bearing | undefined; sea: Bearing | undefined }

export interface ClimateFrame {
  /** Visual contributions after the outdoor gate. They add to `share`; no discontinuous dominant-biome shortcut. */
  share: number;
  desert: number; ice: number; mountains: number; coast: number;
  sunX: number; sunY: number; sunZ: number;
  sunVisibility: number; sunRadius: number;
  aurora: number; wind: number;
  approachSun: number;
  mountainCloud: number;
}

export const calmClimate = (): ClimateFrame => ({
  share: 0, desert: 0, ice: 0, mountains: 0, coast: 0, sunX: 0, sunY: 1, sunZ: 0,
  sunVisibility: 0, sunRadius: 0, aurora: 0, wind: 0, mountainCloud: 0, approachSun: 0,
});

export const clamp01 = (v: number) => Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
export function smoothBand(a: number, b: number, v: number): number {
  const x = clamp01((v - a) / (b - a));
  return x * x * (3 - 2 * x);
}

// Begin on the open westbound plain, well beyond the tree and well before the biome belt.
export const WEST_SUN_FIRST_LIGHT = 360;
const WEST_SUN_ZENITH = 430;
const PORT_LANDING_LEAD = 76;
export const coastSunCorridor = (along: number, across: number): number =>
  smoothBand(0.65, 0.94, along / Math.max(1, Math.hypot(along, across)));

export function holdCoastalSun(frame: ClimateFrame, coast: Bearing, along: number, across: number, portDistance: number, outside: number): void {
  const alpha = clamp01(outside) * coastSunCorridor(along, across) * smoothBand(WEST_SUN_FIRST_LIGHT, WEST_SUN_ZENITH, along);
  if (!(alpha > 0)) return;
  const t = smoothBand(WEST_SUN_ZENITH, portDistance - PORT_LANDING_LEAD, along);
  const a = Math.PI / 2 + (Math.atan2(0.002, 0.996) - Math.PI / 2) * t;
  const x = frame.sunX * (1 - alpha) + Math.cos(a) * coast.x * alpha;
  const y = frame.sunY * (1 - alpha) + Math.sin(a) * alpha;
  const z = frame.sunZ * (1 - alpha) + Math.cos(a) * coast.z * alpha;
  const len = Math.hypot(x, y, z);
  frame.sunX = x / len; frame.sunY = y / len; frame.sunZ = z / len;
  frame.approachSun = alpha;
  frame.sunVisibility = Math.max(frame.sunVisibility, alpha);
  frame.sunRadius = frame.sunRadius * (1 - alpha) + (0.024 + 0.050 * t) * alpha;
}

export interface ExteriorContext {
  generation: number;
  /** False in the actual Sky realm, sandbox, Sanctuary and any other non-world render. */
  surfaceWorld: boolean;
  cavern: boolean;
  submerged: boolean;
  /** Eye above local terrain (sea surface when over water), not above the Tree's grass plane. */
  elevation: number;
}

/** Never spill over the old worlds, under water or into a cavern when its near fog should win. */
export function exteriorWeight(c: ExteriorContext): number {
  return c.generation >= OUTDOOR_ATMOSPHERE_FROM && c.surfaceWorld && !c.cavern && !c.submerged
    ? smoothBand(-0.4, 1.15, c.elevation) : 0;
}

/**
 * The one dome sun moves from a logical zenith to the brighter local sky, without cross-fading multiple disks.
 * All directions have a positive Y, so even an equal east/west blend cannot hit a zero vector or flip 180º.
 */
export function sampleClimate(w: ClimateWeights, bearings: ClimateDirections, exterior: number, height: number, out = calmClimate(), harbourSunset = false): ClimateFrame {
  const a = clamp01(w[BIOME.desert]), i = clamp01(w[BIOME.ice]), m = clamp01(w[BIOME.mountains]), c = clamp01(w[BIOME.sea]);
  const den = Math.max(1, a + i + m + c), gate = clamp01(exterior) / den;
  const desert = a * gate, ice = i * gate, mountains = m * gate, coast = c * gate;
  const share = desert + ice + mountains + coast;
  const dx = (bearings.desert?.x ?? 0) * desert * 0.20 + (bearings.mountains?.x ?? 0) * mountains * 0.89
    + (bearings.sea?.x ?? 0) * coast * 0.996;
  const dz = (bearings.desert?.z ?? 0) * desert * 0.20 + (bearings.mountains?.z ?? 0) * mountains * 0.89
    + (bearings.sea?.z ?? 0) * coast * 0.996;
  const dy = 1 - share + ice + desert * 0.98 + mountains * 0.455 + coast * (harbourSunset ? 0.002 : 0.09);
  const len = Math.hypot(dx, dy, dz);
  const shore = smoothBand(0.06, 0.95, coast), dune = smoothBand(0.055, 0.93, desert), ridge = smoothBand(0.11, 0.91, mountains);
  out.share = share; out.desert = desert; out.ice = ice; out.mountains = mountains; out.coast = coast;
  out.sunX = dx / len; out.sunY = dy / len; out.sunZ = dz / len;
  out.sunVisibility = clamp01(dune * 0.96 + ridge * 0.68 + shore);
  out.sunRadius = 0.011 + 0.043 * dune + 0.029 * ridge + 0.063 * shore;
  out.approachSun = 0;
  out.aurora = smoothBand(0.10, 0.92, ice);
  out.wind = ridge * smoothBand(42, 84, height);
  out.mountainCloud = mountains * smoothBand(21, 64, height);
  return out;
}
