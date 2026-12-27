const rings = new Map<number, number>();

export const shortcutRings = (id: number) => rings.get(id) ?? 0;
export const tellShortcutRing = (id: number) => { rings.set(id, shortcutRings(id) + 1); };
