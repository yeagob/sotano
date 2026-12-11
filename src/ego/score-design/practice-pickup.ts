// Design data only. Replaces the practice pickup, never the achievement or the secondary stat/synergy cues.
// Retain C and the pickup's rising fifth: a warm pluck opens into a silkier, higher shimmer and gets out of the way.
import type { Gesture } from './instrument';
export const practicePickup:Gesture={notes:[
 [0,.38,523.25,523.25,.192,.016,'sine',-.08,1,.02],
 [.008,.32,261.63,261.63,.123,.029,'triangle',.04],
 [.025,.19,1044,1046.5,.100,.018,'sine',.10,1,.18],
 [.102,.39,778,783.99,.145,.024,'sine',.13,1,-.05],
 [.135,.26,2350,2349.3,.072,.045,'sine',-.12,1,.13],
 [.038,.225,1460,4040,.132,.044,'air',-.16,1.35,.20],
]};
