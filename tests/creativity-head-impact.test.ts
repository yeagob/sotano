import { describe, expect, it } from 'vitest';
import { mat, MAT } from '../src/content/materials';
import { blockDamage } from '../src/core/damage';
import { headImpactMining } from '../src/game/head-impact-mining';
import water, { LIKE_WATER_SECONDS } from '../src/content/items/like-water';
import head from '../src/content/items/lionsmane';

describe('Channel Creativity and Use Your Head', () => {
  it('keeps the existing water duration, branches and non-stackable tier-four miracle', () => {
    expect(LIKE_WATER_SECONDS).toBe(3);
    expect(water.tags).toEqual(expect.arrayContaining(['crown','emotion','miracle']));
    expect([water.quality, water.stackable]).toEqual([4,false]);
  });
  it('keeps double jump height but no legacy tier-based headbutt', () => {
    expect(head.stats).toEqual([{stat:'jump',layer:'mul',value:2}]);
    expect([head.quality, head.stackable]).toEqual([3,false]);
  });
  it('breaks dirt and crates once, but preserves armor and cumulative wear on hard blocks', () => {
    for(const id of [MAT.dirt,MAT.crate,MAT.stone,MAT.deepstone,MAT.obsidian]){
      const m=mat(id), amount=blockDamage(headImpactMining(true,m),m);
      expect(amount).toBeGreaterThan(0);
      if(m.tier===0) expect(amount).toBeGreaterThanOrEqual(m.hp);
      else {
        expect(amount).toBeLessThan(m.hp);
        expect(m.hp-amount*Math.ceil(m.hp/amount)).toBeLessThanOrEqual(0);
      }
    }
  });
  it('does not damage protected blocks or add mining if unequipped', () => {
    for(const id of [MAT.frame,MAT.goldframe,MAT.bossframe,MAT.bedrock,MAT.chest]){
      expect(headImpactMining(true,mat(id))).toBe(0);
    }
    expect(headImpactMining(false,mat(MAT.dirt))).toBe(0);
  });
});
