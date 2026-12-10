import {describe,it,expect} from 'vitest';
import {planSeparationSpeech,separationMouthAt,REST_MOUTH} from '../src/ego/separation-speech';
describe('silent Ego articulation',()=>{
 it('changes by vowel with visible labial closures, punctuation pause and a settle',()=>{
  const cues=planSeparationSpeech('Mira, boca; paz.');
  expect(cues[0].shape.close).toBe(1);
  expect(cues.some(c=>c.shape.round===1)).toBe(true);
  expect(cues.some(c=>c.shape.stretch===1)).toBe(true);
  expect(cues.some(c=>c.shape.jaw===1)).toBe(true);
  expect(cues.filter(c=>c.shape===REST_MOUTH).length).toBeGreaterThan(2);
  expect(separationMouthAt(cues,5.26)).toBe(REST_MOUTH);
 });
 it('respects ES accents, ignores no-text strokes and bounds unusually long cues',()=>{
  const cues=planSeparationSpeech('¿Así? Sí.');
  expect(cues.length).toBeGreaterThan(3);
  expect(separationMouthAt([],0)).toEqual(REST_MOUTH);
  expect(planSeparationSpeech('hola, '.repeat(400)).at(-1)?.until).toBeLessThanOrEqual(5.250001);
  expect(planSeparationSpeech('Truly, you moved.')).not.toEqual(planSeparationSpeech('Linger, and wait.'));
 });
});
