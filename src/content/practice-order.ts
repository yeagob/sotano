// Display numbers are independent of loot order and stable across renames.
// Keep existing entries in place. Append each new practice after the last.
export const PRACTICE_ORDER = [
  'acceptance', 'affirmation', 'ahamoment', 'apprenticeship', 'art-of-nourishment', 'arttherapy', 'balasana',
  'bilateral', 'boltfromtheblue', 'bookofsecrets', 'bounceback', 'boxbreathing', 'breakingbread', 'catharsis',
  'chunking', 'constellation', 'controlledburn', 'deepfocus', 'dialectic', 'discharge', 'distillation',
  'double-jump', 'dowsing', 'drlauncher', 'dualprocess', 'exposure', 'eyecontact', 'fartlek',
  'firewalking', 'flow', 'forgiveness', 'freediving', 'furoshiki', 'grace', 'gratitude',
  'grounding', 'guarding-the-centre', 'habitstack', 'harahachibu', 'herbalism', 'instant-camera', 'irimi',
  'journey', 'kairos', 'kaizen', 'kiai', 'kindling', 'kinship', 'kundalini',
  'ledge-grab', 'like-water', 'lionsmane', 'luciddream', 'manthinketh', 'meditations', 'menders-thread',
  'mindfuleating', 'mindset', 'nothingpersonal', 'nourishment', 'occamsrazor', 'omens', 'posttraumatic',
  'prescience', 'pressurevalve', 'prometheus', 'rapport', 'reframing', 'resonance', 'ruleofthree',
  'satori', 'secondbrain', 'self-distancing', 'selfcompassion', 'selfefficacy', 'selfreliance', 'senecaletters',
  'serendipity', 'shield', 'sleephygiene', 'socratic', 'solvecoagula', 'spagyric', 'spiralgrowth',
  'stoic', 'stretch', 'taoteching', 'teaceremony', 'thinkwaitfast', 'thoughtstopping',
  'triangulation', 'triple-jump', 'tummo', 'visualization', 'walk-slow', 'wall-jump', 'wall-slide',
  'waymark',
  'doom-scrolling',
  'keeping-up',
  'consumerism',
  'smoking',
  'drinking',
  'anxious-eating',
  'comparison-burden',
  'toxicity',
  'friendship',
  'teachers',
  'lend-a-hand',
] as const;

const PRACTICE_NUMBERS: ReadonlyMap<string, number> = new Map(PRACTICE_ORDER.map((id, i) => [id, i + 1]));

export const practiceNumber = (id: string): number | undefined => PRACTICE_NUMBERS.get(id);
