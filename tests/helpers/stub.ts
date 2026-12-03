// A universal stand-in for the render, audio and input layers of a headless Game (tests/save-game-roundtrip.test.ts):
// any property is another stub, a call returns undefined, `new` returns a stub, and it reads as 0 in arithmetic.
// `fixed` pins properties a caller reads as values (a window's "open" flag must read false, not a truthy stub).

export function stub(fixed: Record<PropertyKey, unknown> = {}): any {
  const target = function () { /* stub */ };
  return new Proxy(target, {
    get(_t, key) {
      if (key in fixed) return fixed[key as string];
      if (key === 'then') return undefined;
      if (key === Symbol.toPrimitive) return () => 0;
      if (key === Symbol.iterator) return function* () { /* empty */ };
      if (typeof key === 'string' && /(Open|open|busy|loading|active|visible|shown)$/.test(key)) return false;
      return stub();
    },
    set() { return true; },
    apply() { return undefined; },
    construct() { return stub(); },
    has() { return true; },
  });
}

/** A module whose every export is a stub (or the given ones). */
export function stubModule(exports: Record<string, unknown> = {}): any {
  return new Proxy(exports, {
    get(t, key) {
      if (key in t) return t[key as string];
      if (key === 'then' || key === '__esModule') return undefined;
      return stub();
    },
    has() { return true; },
  });
}
