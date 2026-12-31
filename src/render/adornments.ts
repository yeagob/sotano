export const TRIM_SIGHTS = [56, 40, 24, 0] as const;
export const HALL_SIGHTS = [26, 18, 10, 0] as const;
export const PROP_SIGHTS = [34, 20, 8, 1] as const;

export interface AdornmentLoad {
  readonly triangles: readonly number[];
  readonly draws: readonly number[];
}

export interface TrimCuts { readonly bare: number; readonly hall: number; readonly full: number; far: number }

export function trimEnd(cuts: TrimCuts, detail: number): number {
  return cuts.far < HALL_SIGHTS[detail]! ? cuts.full : cuts.far < TRIM_SIGHTS[detail]! ? cuts.hall : cuts.bare;
}

export class AdornmentMeter {
  draws = 0;
  triangles = 0;
  private readonly trims = [0, 0, 0, 0];
  private readonly total = [0, 0, 0, 0];

  begin() {
    this.draws = this.triangles = 0;
    this.trims.fill(0);
  }

  trim(cuts: TrimCuts, detail: number) {
    this.triangles += (trimEnd(cuts, detail) - cuts.bare) / 3;
    for (let i = 0; i < 4; i++) this.trims[i]! += (trimEnd(cuts, i) - cuts.bare) / 3;
  }

  prop(triangles: number) {
    this.draws++;
    this.triangles += triangles;
  }

  load(props?: AdornmentLoad): AdornmentLoad {
    for (let i = 0; i < 4; i++) this.total[i] = this.trims[i]! + (props?.triangles[i] ?? 0);
    return { triangles: this.total, draws: props?.draws ?? NONE };
  }
}

const NONE = [0, 0, 0, 0] as const;
export const NO_ADORNMENTS: AdornmentLoad = { triangles: NONE, draws: NONE };
export const adornments = new AdornmentMeter();
