// Outdoor daylight only (#677): never a paint/torch/projection palette or a colour source for the Sky finale.
export const OUTER_ATMOSPHERE_PALETTE = {
  'outer.desert.haze': '#C3AD8C', 'outer.desert.zenith': '#5592B2',
  'outer.desert.ground': '#9F8060', 'outer.desert.light': '#FFE5BE', 'outer.desert.sun': '#FFF3D1',
  'outer.ice.haze': '#8998B1', 'outer.ice.zenith': '#18293E', 'outer.ice.ground': '#8393A9',
  'outer.ice.light': '#C5D8F1', 'outer.ice.ribbon': '#8ED6BF', 'outer.ice.rim': '#9CB7ED',
  'outer.mountain.haze': '#B1C0C9', 'outer.mountain.zenith': '#759EBB', 'outer.mountain.ground': '#7D8D9A',
  'outer.mountain.light': '#DEE8EE', 'outer.mountain.sun': '#F5F1DE',
  'outer.mountain.cloud': '#E2E9EC', 'outer.mountain.cloudShade': '#97A6BA',
  'outer.sea.haze': '#BA806E', 'outer.sea.zenith': '#495873', 'outer.sea.ground': '#6E6D82',
  'outer.sea.light': '#EDB18A', 'outer.sea.sun': '#FFD599',
  // Distant landward clues: a direction's original hue, with one white glow mask shared by all.
  'outer.hint.ice': '#C3EBFF', 'outer.hint.mountain': '#FFECB2',
  'outer.hint.desert': '#FFBB70', 'outer.hint.port': '#C6FFEB', 'outer.hint.highlight': '#FFFFFF',
  'outer.void.haze': '#A9C6CA', 'outer.void.smoke': '#F2F1EA',
} as const;
