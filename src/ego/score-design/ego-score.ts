// The 69 Hz thread is the Shadow's existing sonic fingerprint. The cave folds its fifth downward; the way to the Sun opens the same interval upward.
// The composer supplies individual one-shots. The game owns unlock, mixer, timing, cancellations, pause, and scene transitions.
import type { Gesture } from './instrument';
export const egoScore = {
 // I. The floor opens underfoot, the moving fracture circles the listener; the roof falls last.
 thread:{notes:[[0,.90,414,345,.034,.016,'triangle',-.12],[.08,.87,276,207,.055,.12],[.02,.16,2200,800,.07,.009,'air',.35,2.4]]},
 stone:{notes:[[0,.84,123,45,.16,.012,'triangle'],[.018,.82,236,99,.054,.044],[.09,.28,1250,280,.21,.012,'air',-.32,.9,.20],[.29,.29,2300,760,.09,.009,'air',.45,1.3,-.12]]},
 far:{notes:[[0,.58,123,65,.054,.024,'triangle',-.53],[.09,.48,1190,260,.13,.06,'air',-.70,.82,.43],[.38,.33,493,263,.04,.011,'triangle',.62]]},
 wall:{notes:[[0,1.43,150,55,.136,.065,'triangle',-.16],[.09,1.14,102,39,.080,.13,'sine',.22],[.025,.56,690,201,.24,.046,'air',-.76,.9,.68],[.54,.56,1800,390,.15,.033,'air',.66,1.3,-.58]]},
 ice:{notes:[[0,.86,1372,1104,.048,.009,'sine',-.48],[.11,1.18,835,620,.049,.008,'sine',.51],[.22,.91,1940,1220,.020,.013,'triangle',-.14],[.04,.23,3060,1200,.082,.009,'air',.23,1.8]]},
 roof:{notes:[[0,1.5,120,36,.15,.025,'triangle'],[.08,1.20,157,83,.059,.055],[.015,.85,1170,126,.25,.19,'air',.53,.85,-.37],[.36,.63,740,143,.17,.058,'air',-.55,.74,.21]]},
 last:{notes:[[0,1.05,69,69,.056,.09],[.04,.91,207,138,.036,.16],[.39,.54,414,413,.013,.21,'sine',.35]]},
 // No drone in the void: current blooms once, then leaves space for the reverse construction.
 current:{notes:[[0,1.43,138,147,.056,.35,'sine',-.42],[.18,1.27,207,220,.034,.42,'sine',.46],[.32,.82,790,1140,.072,.32,'air',-.58,1.8,.46]]},
 join:{notes:[[0,1.69,103.5,138,.074,.29],[.19,1.66,207,276,.050,.34,'triangle',-.25],[.38,1.35,276,345,.035,.28,'sine',.41],[.18,.74,380,1550,.19,.44,'air',-.58,1.18,.40],[.83,.24,1470,710,.066,.01,'air',.26,1.5]]},
 // layer above native sfx.land(2.2); do not replace its material footfall.
 ground:{notes:[[0,.29,117,69,.067,.006,'triangle'],[.04,.37,510,205,.089,.02,'air',-.22,1],[.14,.42,207,207,.027,.014,'sine',.31]]},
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
