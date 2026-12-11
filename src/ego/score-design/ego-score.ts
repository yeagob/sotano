// The 69 Hz thread is the Shadow's existing sonic fingerprint. The cave folds its fifth downward; the way to the Sun opens the same interval upward.
// The composer supplies individual one-shots. The game owns unlock, mixer, timing, cancellations, pause, and scene transitions.
import type { Gesture } from './instrument';
export const egoScore = {
 // II. Breath, metal quills and granite. Broad, rare signals get bass; warning attacks own the centre.
 presence:{notes:[[0,1.73,69,68,.069,.29,'triangle'],[.06,1.58,143,138,.030,.41,'sine',.12],[.11,1.24,290,188,.090,.26,'air',-.16,2.8]]},
 sweep:{notes:[[0,.44,390,160,.049,.11,'triangle',-.20,1,.20],[.015,.49,1800,450,.21,.11,'air',-.34,1.05,.34],[.10,.33,835,390,.018,.07,'sine',.07]]},
 taunt:{notes:[[0,.66,103.5,96,.045,.045,'triangle'],[.1,.78,696,411,.13,.17,'air',.15,3.8]]},
 // These *augment* the existing wordless pressure / wind-up / charge / contact, not substitutes for the tells.
 windup:{notes:[[.065,.51,450,854,.089,.34,'air',-.23,2.7,.04]]},
 voice:{notes:[[.013,.29,1020,385,.20,.034,'air',0,1.4],[.16,.60,345,207,.045,.09,'triangle',.22],[.25,.62,276,172.5,.034,.09,'sine',-.25]]},
 charge:{notes:[[0,.31,1560,225,.23,.041,'air',-.23,.9,.19]]},
 impact:{notes:[[0,.30,420,104,.071,.007,'triangle'],[.002,.38,1450,152,.27,.005,'air',0,.82],[.14,.49,690,235,.10,.045,'air',.34,1.1]]},
 brake:{notes:[[0,.22,615,255,.11,.015,'air',-.15,1.5],[.15,.84,138,138,.064,.13],[.19,.79,207,207,.031,.17,'sine',.23]]},
 // III. Only after answer ten. Shards fly outwards instead of falling; the interval opens on the face; the
 // light is not a win. The landing cue is deliberately hollow, with no cadence on the tonic and no celestial bells.
 unbind:{notes:[[0,.49,621,828,.045,.014,'triangle',-.47,1,-.77],[.06,.54,414,552,.056,.021,'sine',.31,1,.75],[.09,.74,320,2200,.15,.22,'air',-.20,.82,.53],[0,.91,69,92,.066,.13]]},
 lift:{notes:[[0,1.26,103.5,138,.105,.23,'triangle'],[.075,1.26,207,276,.066,.26,'sine',-.31],[.17,1.08,276,345,.043,.31,'sine',.26],[.12,1.17,580,1720,.16,.48,'air',-.51,1.5,.38]]},
 bloom:{notes:[[0,.80,276,276,.080,.17],[.053,.79,414,414,.044,.21,'sine',-.31],[.098,.74,690,690,.030,.26,'sine',.36],[.01,.60,980,2400,.14,.25,'air',-.59,1.0,.62]]},
 threshold:{notes:[[0,1.37,207,207,.054,.16,'sine',-.15],[.08,1.22,310.5,310.5,.037,.27,'sine',.20],[.23,.71,1440,1010,.070,.26,'air',.45,1.2,-.11]]},
} as const satisfies Record<string,Gesture>;
export type EgoSound = keyof typeof egoScore;
