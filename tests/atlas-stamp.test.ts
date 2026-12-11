import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { atlasInputsDigest, atlasStamp } from '../scripts/atlas-inputs';

test('the baked atlas was generated against the current art sources', () => {
  expect(readFileSync(atlasStamp, 'utf8').trim(), 'Regenerate with npm run atlas:bake, then run npm run atlas:check').toBe(atlasInputsDigest());
});
