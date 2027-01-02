import {
  AgeModeId,
  AppLanguage,
  AreaProgress,
  COGNITIVE_AREAS,
  CognitiveAreaId,
  QuestionItem,
  QuestionType,
  ReviewEntry,
  ScenarioCategory,
  TaskType,
} from '../types/knowiq';
import { HINDI_CHARACTER_QUESTIONS } from '../data/hindiCharacters';
import {
  areaLevelFromRating,
  evaluateSafetyNet,
  levelDefaultRating,
  selectBestNextItem,
} from './eloEngine';
import {
  generateArithmeticChallenge,
  generateForArea,
  generateLongTermPairs,
  generateMatrix,
  generateMemoryGrid,
  generateNumberSeries,
  generateRotation,
  generateSymbolSearch,
  generateWorkingMemoryOrder,
} from './generators';
import {
  generateThemed3DPuzzle,
  generateThemedBalanceScale,
  generateThemedGroupSort,
  generateThemedLogicDeduction,
  generateThemedPairs,
  generateThemedPathTrace,
  generateWorldMindOpener,
} from './themePuzzles';
import {
  generateRuleSwitchQuestion,
  generateSentenceBuildQuestion,
  generateStroopSprintQuestion,
} from './mindverseGenerators';
import { getMindverseWorld, MINDVERSE_WORLDS } from './mindverseCatalog';
import { SeededRng } from './seededRng';
import {
  createUnpredictableSeed,
  generateChimpTest,
  generateCubeNet,
  generateDigitSpan,
  generateDominoSequence,
  generateFeatureMatch,
  generateIqPuzzleByKind,
  generateNumberMatrix,
  generatePureIqTwist,
  generateSymbolAlgebra,
} from './iqGenerators';
import {
  ExtraIqKind,
  generateCorsiSpan,
  generateExtraIqPuzzleByKind,
  generateFlankerArrows,
  generateGearTrain,
  generateGoNoGo,
  generatePaperFold,
  generateSpatialAddition,
  generateSwitchCode,
  generateTowerOfLondon,
  generateTrailMaking,
  generateVisualNBack,
  generateWaterLevel,
} from './iqExtraGenerators';

const EXPLORER_PLUS: AgeModeId[] = ['explorer', 'teen', 'adult', 'classic', 'comfort'];
const KIDS_MODES: AgeModeId[] = ['tiny', 'little'];

const RECENT_VARIANTS_KEY = 'knowiq_recent_variants_v1';
let _sessionSeedCounter = 0;

/**
 * Generates a fresh high-entropy integer seed on every task launch so replaying
 * any task always delivers newly randomized puzzles, layouts, and answer positions.
 */
export function createFreshSessionSeed(): number {
  _sessionSeedCounter = (_sessionSeedCounter + 1) % 99991;
  const cryptoMix = createUnpredictableSeed();
  const mixed = (cryptoMix ^ (_sessionSeedCounter * 7919)) >>> 0;
  return (mixed % 980_000_000) + 10_000;
}

function loadRecentVariantSet(): Set<string> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return new Set();
    const raw = window.localStorage.getItem(RECENT_VARIANTS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function recordRecentVariants(newVariants: string[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const prev = Array.from(loadRecentVariantSet());
    const merged = [...prev, ...newVariants].slice(-42);
    window.localStorage.setItem(RECENT_VARIANTS_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors
  }
}

function mcq(
  id: string,
  area: CognitiveAreaId,
  level: number,
  stem: string,
  options: string[],
  correctIndex: number,
  explanationSteps: string[],
  hints: string[],
  scenarioCategory?: ScenarioCategory,
  type: QuestionType = 'MULTIPLE_CHOICE'
): QuestionItem {
  return {
    id,
    area,
    scenarioCategory,
    ageModes: EXPLORER_PLUS,
    difficultyLevel: level,
    itemRating: levelDefaultRating(level),
    language: 'en',
    type,
    stem,
    options,
    correctIndex,
    explanationSteps,
    hints,
    variantGroup: `vg_${id}`,
    choiceReason: 'Creative 5-option challenge',
  };
}

function kidItem(
  id: string,
  area: CognitiveAreaId,
  stem: string,
  options: string[],
  correctIndex: number,
  explanation: string,
  hint1: string
): QuestionItem {
  return {
    id,
    area,
    ageModes: KIDS_MODES,
    difficultyLevel: 1,
    itemRating: 800,
    language: 'en',
    type: 'PICTURE_MATCH',
    stem,
    options,
    correctIndex,
    explanationSteps: [explanation],
    hints: [hint1, 'Take your time and tap the picture that fits!'],
    variantGroup: `vg_${id}`,
    choiceReason: 'Playful 5-choice discovery',
  };
}

// All MCQ items store 5 short options (<=6 words) and stems <=9 words;
// session builders trim to 3 (easy/kids), 4 (normal), or 5 (hard/boss/mystery).
export const WRITTEN_ITEMS: QuestionItem[] = [
  mcq('v_1', 'verbal', 1, "Which word means nearly 'brief'?", ['Short', 'Heavy', 'Loud', 'Bright', 'Slow'], 0,
    ["'Brief' describes something lasting a short amount of time."],
    ["Think of a 'brief' meeting.", 'Is it about size, sound, or duration?'], 'everyday'),
  mcq('v_2', 'verbal', 1, "Which word is the OPPOSITE of 'scarce'?", ['Plentiful', 'Tiny', 'Distant', 'Silent', 'Fragile'], 0,
    ["'Scarce' means rare; 'plentiful' means abundant."],
    ['If water is scarce in a desert, there is very little of it.', "Look for a word meaning 'plenty'."]),
  mcq('v_3', 'verbal', 2, 'How are lantern and compass alike?', ['Both guide you safely', 'Both float on water', 'Both measure wind', 'Both use gears', 'Both cool water'], 0,
    ['A lantern illuminates the path and a compass points true direction.'],
    ['Think about what both help a traveler do at night.', 'Focus on finding the way safely.']),
  mcq('v_4', 'verbal', 2, "Boarding will 'commence' soon. Meaning?", ['Begin', 'Cancel', 'Finish', 'Delay', 'Switch'], 0,
    ["'Commence' means to start or begin."],
    ["Travel announcements use formal verbs for 'start'.", 'Will passengers get on soon, or leave?'], 'travel'),
  mcq('v_5', 'verbal', 3, 'Seed : Forest :: Spark : ?', ['Wildfire', 'Cloud', 'Pebble', 'Shadow', 'Anchor'], 0,
    ['One tiny seed grows into a forest; one spark can ignite a wildfire.'],
    ['Look for a huge outcome started by something small.', 'What grows rapidly from a spark?']),
  mcq('v_6', 'verbal', 3, 'Six letters. Remove one, twelve remain?', ['Dozens', 'Eleven', 'Seconds', 'Castle', 'Planet'], 0,
    ["'Dozens' has 6 letters — remove 's' and you get 'dozen' (12)!"],
    ['Think of another word for the number 12.', 'Try removing the final letter of each choice.'], 'problem_solving'),
  mcq('v_7', 'verbal', 4, 'Keys, space, enter — no locks or rooms?', ['A Keyboard', 'A Piano Bench', 'A Passport', 'A Compass', 'A Suitcase'], 0,
    ['A computer keyboard has physical keys, a Spacebar, and an Enter key!'],
    ['Look at the words: keys, space, and enter.', 'Think about what you type on every day.'], 'problem_solving'),
  mcq('v_8', 'verbal', 4, "Best match for 'Anchor : Ship'?", ['Brake : Bicycle', 'Pillow : Curtain', 'Spoon : Envelope', 'Brush : Ladder', 'Cloud : Mountain'], 0,
    ['An anchor stops a ship from drifting; a brake stops a bicycle in motion.'],
    ['Ask what job an anchor does for a ship.', 'Look for another device that stops movement.']),
  mcq('k_1', 'crystallized', 1, 'Which planet spins on its side?', ['Uranus', 'Mercury', 'Mars', 'Jupiter', 'Venus'], 0,
    ['Uranus has an extreme axial tilt of ~98°, making it appear to roll on its side.'],
    ['It is an ice giant beyond Saturn.', 'Starts with the letter U.'], 'observation'),
  mcq('k_2', 'crystallized', 2, 'Face East. Turn 90° right, then 180°?', ['North', 'South', 'West', 'East', 'Northeast'], 0,
    ['East + 90° right = South; turning 180° around from South faces North!'],
    ['Step 1: East turned 90° right is South.', 'Step 2: Opposite of South is North.'], 'travel'),
  mcq('k_3', 'crystallized', 2, 'Why is two-factor login far stronger?', ['Needs two separate proofs', 'Boosts internet speed', 'Deletes browser cookies', 'Replaces Wi-Fi signals', 'Dims screen brightness'], 0,
    ['Even if someone guesses your password, they still lack your second device factor.'],
    ['Think about needing both a key and a PIN.', 'Two independent locks protect better than one.']),
  mcq('k_4', 'crystallized', 3, 'Why does metal feel colder than wood?', ['Metal pulls heat away faster', 'Metal makes cold air', 'Wood creates warmth', 'Metal absorbs light', 'Wood weighs more'], 0,
    ['Both sit at room temperature, but metal pulls heat out of your skin rapidly.'],
    ['Are both spoons actually at room temperature?', 'Think about heat conduction.']),
  mcq('k_5', 'crystallized', 4, 'What keeps your heart beating automatically?', ['Natural pacemaker cells', 'Manual lung pressure', 'Gravity pulling blood', 'Knee reflex signals', 'Stomach muscle waves'], 0,
    ['The heart’s sinoatrial (SA) node acts as a built-in natural pacemaker.'],
    ['Think of a tiny electrical clock inside the right atrium.', 'It works automatically inside the heart itself.'], 'observation'),
  mcq('l_1', 'logic', 1, 'Which item is the ODD ONE OUT?', ['Bicycle', 'Apple', 'Mango', 'Banana', 'Orange'], 0,
    ['Apple, mango, banana, and orange are fruits; a bicycle is a vehicle.'],
    ['Four items are edible fruits.', 'Which one has wheels?'], undefined, 'ODD_ONE_OUT'),
  mcq('l_2', 'logic', 1, 'Rooster lays egg on peak. Rolls where?', ['Roosters never lay eggs', 'Left side', 'Right side', 'Down the chimney', 'Blows north'], 0,
    ['Only hens lay eggs — roosters never lay eggs!'],
    ['Read the bird name very carefully before doing roof physics!', 'Can a rooster lay an egg?'], 'problem_solving'),
  mcq('l_3', 'logic', 2, 'Kabir > Maya > Riya > Sam. Second shortest?', ['Riya', 'Sam', 'Maya', 'Kabir', 'Cannot tell'], 0,
    ['Order tallest to shortest: Kabir > Maya > Riya > Sam. Second shortest is Riya.'],
    ['Rank all four names from tallest to shortest.', 'Sam is shortest; who stands right above Sam?']),
  mcq('l_4', 'logic', 3, '5 machines, 5 gadgets, 5 min. 100?', ['5 minutes', '100 minutes', '1 minute', '20 minutes', '500 minutes'], 0,
    ['Each machine makes 1 gadget in 5 minutes — working in parallel, 100 machines make 100 gadgets in 5 minutes!'],
    ['How long does ONE machine take to make ONE gadget?', 'All 100 machines run at the exact same time.'], 'problem_solving'),
  mcq('l_5', 'logic', 4, "Wrong labels. Pick apple from 'Mixed'. 'Oranges' holds?", ['Mixed', 'Apples', 'Oranges', 'Empty', 'Pears'], 0,
    ["Since 'Mixed' is wrong and gave an apple, it has only Apples. 'Oranges' cannot have Oranges or Apples, so it is Mixed."],
    ['Remember every single label is wrong.', "If 'Mixed' only has Apples, what remains for 'Oranges'?"], 'problem_solving'),
  mcq('l_6', 'logic', 5, 'If BRAIN = CSBJO, then LOGIC = ?', ['MPHJD', 'KNFHB', 'MPHID', 'NQJKE', 'LPHJD'], 0,
    ['Each letter shifts +1 forward in the alphabet: L→M, O→P, G→H, I→J, C→D.'],
    ['Compare B→C, R→S, A→B.', 'Move every letter in LOGIC one step forward.']),
  // Creativity & Mind-Storming (Level 1 to Level 5)
  mcq('cr_1', 'creativity', 1, 'In heavy rain, no hair got wet. Why?', ['He is bald', 'Ran faster than rain', 'Rain missed him', 'Walked backwards', 'Wore sunglasses'], 0,
    ['If he has zero hair on his head, no hair can get wet!'],
    ['Read "not a single hair" very literally.', 'Think about who has no hair to get wet.'], 'problem_solving'),
  mcq('cr_2', 'creativity', 2, 'Sunny cabin. Best way to signal planes?', ['Flash sunlight with mirror', 'Tap wooden door', 'Bury spoon in sand', 'Hide under table', 'Draw on wall'], 0,
    ['A mirror acts as a heliograph, reflecting concentrated sunlight beams visible for kilometers!'],
    ['Planes high in the sky spot bright flashes of light.', 'Which object redirects sunbeams sharply?'], 'problem_solving'),
  mcq('cr_3', 'creativity', 3, 'Two fathers, two sons catch 3 fish. How?', ['Only 3 people fishing', 'One fish escaped', 'Shared one rod', 'Pelican ate one', 'Counted backwards'], 0,
    ['The middle person is simultaneously a son (to the grandfather) and a father (to his own son)!'],
    ['One person can hold two roles in a family.', 'Count three generations instead of four separate people.'], 'problem_solving'),
  mcq('cr_4', 'creativity', 4, 'Drop raw egg 1m uncracked over concrete?', ['Drop from 2m height', 'Freeze in butter', 'Coat with chalk', 'Wait until midnight', 'Drop sideways slowly'], 0,
    ['Dropping from 2 meters means it travels through the first 1 meter without hitting the concrete yet!'],
    ['Think carefully about when the egg actually touches the floor.', 'Does a 1-meter drop imply landing at 1 meter?'], 'problem_solving'),
  mcq('cr_5', 'creativity', 5, 'Blackout vaccine cooling with zero electricity?', ['Evaporative clay-pot cooling', 'Bright LED spotlights', 'Fans without batteries', 'Black sealed metal', 'Stirring water fast'], 0,
    ['Pot-in-pot evaporative cooling (zeer pot) uses water evaporation and porous clay to drop internal temperature naturally without power!'],
    ['Remember how sweating cools human skin.', 'Evaporation absorbs heat from the inner chamber.'], 'problem_solving'),
  // Family Relations & Kinship Logic (Level 1 to Level 5)
  mcq('fam_1', 'family_relations', 1, "Ravi is Meera's mother's brother. Relation?", ['Maternal Uncle', 'Cousin', 'Grandfather', 'Nephew', 'Brother-in-law'], 0,
    ['Your mother’s brother is your maternal uncle.'],
    ['Draw two levels: Mother’s generation and Meera’s generation.', 'What do we call a mother’s brother?'], 'everyday'),
  mcq('fam_2', 'family_relations', 2, "Grandfather's only daughter's son to Asha?", ['Brother', 'Father', 'Uncle', 'Cousin', 'Nephew'], 0,
    ['Grandfather’s only daughter is Asha’s mother. Her only son is Asha’s brother!'],
    ['Identify who "grandfather’s only daughter" is first.', 'Asha and the boy share the same mother.'], 'everyday'),
  mcq('fam_3', 'family_relations', 3, "Brother's daughter to uncle's wife Priya?", ['Niece', 'Daughter', 'Sister', 'Aunt', 'Granddaughter'], 0,
    ['Rohan is Kavya’s paternal uncle; therefore Rohan’s wife Priya is Kavya’s aunt, and Kavya is Priya’s niece.'],
    ['Trace Arjun → Kavya, then across to Rohan and Priya.', 'Your husband’s brother’s daughter is your...'], 'everyday'),
  mcq('fam_4', 'family_relations', 4, '2 grandparents, 2 parents, 3 grandkids. Minimum people?', ['7 people', '13 people', '10 people', '9 people', '5 people'], 0,
    ['2 grandparents + their son & daughter-in-law + 3 grandchildren = 7 people overlapping roles!'],
    ['Parents are also children of the grandparents!', 'Try fitting grandparents, 2 parents, and 3 kids together.'], 'problem_solving'),
  mcq('fam_5', 'family_relations', 5, "P→Q(sister R)→T. How is P related?", ['Grandfather', 'Uncle', 'Father', 'Brother-in-law', 'Cousin'], 0,
    ['P is R’s father (since Q and R are siblings), and R is T’s parent — so P is T’s grandfather!'],
    ['Map Q and R as children of P first.', 'Next step one generation down from R to T.'], 'everyday'),
  // Social & Emotional Intelligence (Level 1 to Level 5)
  mcq('soc_1', 'social_iq', 1, 'Quiet teammate keeps getting interrupted. Best move?', ['Invite Maya to share', 'Speak much louder', 'Assign Maya typing', 'Silence everyone completely', 'Skip her section'], 0,
    ['Actively creating space for quieter teammates surfaces better ideas and builds psychological safety.'],
    ['Think about how a strong leader helps every voice get heard.', 'Look for empathy combined with practical inclusion.'], 'everyday'),
  mcq('soc_2', 'social_iq', 2, 'Anxious patient holds complex form. Best step?', ['Offer calm step-by-step help', 'Hand a longer rulebook', 'Say fill boxes fast', 'Ignore them silently', 'Send them outside'], 0,
    ['Warm eye contact, calm tone, and clear step-by-step help lower stress immediately.'],
    ['Anxious people process clear, calm steps much better than rush or silence.', 'Which option lowers stress and solves the form problem?'], 'everyday'),
  mcq('soc_3', 'social_iq', 3, 'Two teammates argue sharply. Best mediator move?', ['Find shared goals together', 'Flip a coin', 'Pick your friend', 'Cancel the feature', 'Send harsh message'], 0,
    ['Shifting from personal positions ("my way") to shared goals ("speed & clarity") unlocks win-win solutions.'],
    ['Focus on underlying needs instead of taking sides.', 'Look for a unifying criterion both care about.'], 'planning'),
  mcq('soc_4', 'social_iq', 4, 'Gave wrong directions moments ago. Best move?', ['Catch up and apologize', 'Stay quiet now', 'Walk away faster', 'Blame street signs', 'Wait until tomorrow'], 0,
    ['Fast accountability fixes the mistake before they walk far and builds immediate trust.'],
    ['Ten seconds is plenty of time to fix it!', 'Honesty + swift action saves them time.'], 'travel'),
  mcq('soc_5', 'social_iq', 5, 'Normally careful teammate makes mistakes. Best approach?', ['Check in privately kindly', 'Post mistakes in chat', 'Redo work secretly', 'Report them immediately', 'Joke about errors'], 0,
    ['Sudden drops in precision often signal stress or fatigue; a private, non-judgmental check-in helps both the person and the work.'],
    ['Protect their dignity first with a private conversation.', 'Curiosity beats criticism.'], 'planning'),
  // Extra General Knowledge (School, Hospital, Ocean, Space)
  mcq('k_6', 'crystallized', 1, 'Which organ pumps blood through arteries?', ['The Heart', 'The Stomach', 'The Liver', 'The Kidney', 'The Spleen'], 0,
    ['The muscular heart drives blood through arteries and veins continuously.'],
    ['Feel the rhythmic beat on your chest.', 'Which organ works like a dual pump?'], 'observation'),
  mcq('k_7', 'crystallized', 2, 'Which instrument measures electric current?', ['Ammeter', 'Barometer', 'Hygrometer', 'Anemometer', 'Periscope'], 0,
    ['Current is measured in amperes using an ammeter!'],
    ['Electric current unit = Ampere.', 'Barometer measures air pressure; anemometer measures wind.'], 'observation'),
  mcq('k_8', 'crystallized', 4, 'Why are deep-sea submarine cabins round?', ['Spreads pressure evenly', 'Spins faster underwater', 'Absorbs less moonlight', 'Floats like cork', 'Zooms in naturally'], 0,
    ['Curved spherical geometry has no weak corners, distributing crushing deep-ocean pressure uniformly.'],
    ['Think about why eggshells and arches resist heavy squeezing.', 'Corners concentrate stress; curves spread it.'], 'observation'),
];

export const KIDS_ITEMS: QuestionItem[] = [
  kidItem('kid_v1', 'verbal', 'Tap the happy sun!', ['☀️ Sun', '🌧️ Rain', '🌙 Moon', '❄️ Snow', '💨 Wind'], 0, 'The bright yellow sun shines in the sky!', 'Look for the bright yellow sunshine.'),
  kidItem('kid_f1', 'fluid', 'Pattern: 🍎 🍌 🍎 🍌 🍎 ?', ['🍌', '🍎', '🍇', '🍉', '🍓'], 0, 'Apple, banana, apple, banana — banana comes next!', 'Say apple, banana out loud.'),
  kidItem('kid_wm1', 'working_memory', 'Which came SECOND? 🐶🐱🐰', ['🐱 Cat', '🐶 Dog', '🐰 Bunny', '🦊 Fox', '🐼 Panda'], 0, 'Dog was 1st, Cat was 2nd!', 'Count 1-2 from the left.'),
  kidItem('kid_sp1', 'processing_speed', 'Tap the group with ALL stars!', ['⭐ ⭐ ⭐', '⭐ 🌙 ⭐', '🌙 ☀️ ⭐', '☀️ ⭐ ☁️', '🌙 ⭐ 🌙'], 0, 'Three bright stars together!', 'Check that every picture is a star.'),
  kidItem('kid_vs1', 'visual_spatial', 'Which shape is a round circle?', ['⚪', '⬜', '🔺', '🔶', '⭐'], 0, 'A circle is smooth and round with no corners!', 'Look for a shape like a ball.'),
  kidItem('kid_q1', 'quantitative', 'Which basket has the MOST strawberries?', ['🍓🍓🍓🍓', '🍓🍓', '🍓', '🍓🍓🍓', '🍽️'], 0, '4 strawberries is the most!', 'Count each group slowly.'),
  kidItem('kid_c1', 'crystallized', 'Which animal lives in the ocean?', ['🐳 Whale', '🦁 Lion', '🦜 Parrot', '🐘 Elephant', '🐇 Rabbit'], 0, 'Whales swim happily in the deep sea!', 'Which one loves water?'),
  kidItem('kid_l1', 'logic', 'Odd one out: 🍌🍇🚗🍎', ['🚗 Car', '🍌 Banana', '🍎 Apple', '🍇 Grapes', '🥭 Mango'], 0, 'Bananas, grapes, apples, and mangoes are foods; a car drives on roads!', 'Four are yummy foods.'),
];

export const HINDI_ITEMS: QuestionItem[] = [
  ...HINDI_CHARACTER_QUESTIONS,
  {
    id: 'hi_v1',
    area: 'verbal',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: 2,
    itemRating: 900,
    language: 'hi',
    type: 'MULTIPLE_CHOICE',
    stem: "'परिश्रम' शब्द का सबसे निकट अर्थ कौन-सा है?",
    options: ['मेहनत', 'आराम', 'सपना', 'यात्रा', 'आलस्य'],
    correctIndex: 0,
    explanationSteps: ["'परिश्रम' का अर्थ लगन से की गई मेहनत है।"],
    hints: ['जब कोई विद्यार्थी मन लगाकर पढ़ता है, तो वह क्या करता है?', "यह 'आलस्य' का उल्टा है।"],
    variantGroup: 'vg_hi_v1',
    choiceReason: 'शब्दावली और अर्थ की समझ',
  },
  {
    id: 'hi_l1',
    area: 'logic',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: 2,
    itemRating: 900,
    language: 'hi',
    type: 'ODD_ONE_OUT',
    stem: 'इनमें से अलग शब्द चुनें:',
    options: ['तबला', 'कमल', 'गुलाब', 'चमेली', 'सूरजमुखी'],
    correctIndex: 0,
    explanationSteps: ['कमल, गुलाब, चमेली और सूरजमुखी फूल हैं, जबकि तबला वाद्य यंत्र है।'],
    hints: ['चार विकल्प फूलों के नाम हैं।', 'संगीत से जुड़ा शब्द कौन-सा है?'],
    variantGroup: 'vg_hi_l1',
    choiceReason: 'तर्क और वर्गीकरण अभ्यास',
  },
  {
    id: 'hi_q1',
    area: 'quantitative',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: 2,
    itemRating: 900,
    language: 'hi',
    type: 'MULTIPLE_CHOICE',
    stem: '5 डिब्बे × 6 लड्डू = कितने?',
    options: ['30', '11', '25', '36', '24'],
    correctIndex: 0,
    explanationSteps: ['5 × 6 = 30 लड्डू।'],
    hints: ['6 को 5 बार जोड़ें या गुणा करें।', '6, 12, 18, 24, ...'],
    variantGroup: 'vg_hi_q1',
    choiceReason: 'संख्या और गुणा अभ्यास',
  },
  {
    id: 'hi_c1',
    area: 'crystallized',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: 2,
    itemRating: 900,
    language: 'hi',
    type: 'MULTIPLE_CHOICE',
    stem: 'पौधे दिन में कौन-सी गैस छोड़ते हैं?',
    options: ['ऑक्सीजन', 'नाइट्रोजन', 'मीथेन', 'हीलियम', 'आर्गन'],
    correctIndex: 0,
    explanationSteps: ['पेड़-पौधे सूर्य के प्रकाश में भोजन बनाते समय ऑक्सीजन छोड़ते हैं।'],
    hints: ['साँस लेने के लिए हमें किस गैस की ज़रूरत होती है?', 'हरियाली से हवा ताज़ा क्यों लगती है?'],
    variantGroup: 'vg_hi_c1',
    choiceReason: 'सामान्य विज्ञान ज्ञान',
  },
];

export function shuffleMcqOptions(item: QuestionItem, seed: number): QuestionItem {
  if (item.options.length <= 1 || item.optionVisualCells) return item;
  const rng = new SeededRng(seed);
  const indices = rng.shuffled(item.options.map((_, i) => i));
  return {
    ...item,
    options: indices.map((i) => item.options[i]),
    correctIndex: indices.indexOf(item.correctIndex),
  };
}

/**
 * Research-backed Day 1–25 gentle onboarding shield:
 * - Days 1–7:   Hard cap Level 1 (confidence & ~90–95% early success rate)
 * - Days 8–25:  Hard cap Level 2 (gentle ramp into flow zone)
 * - Day 26+:    Full curve up to Level 5 + adaptive Elo scaling
 * When activeDays is omitted, returns 5 to keep legacy callers unrestricted.
 */
export function resolveActiveDayDifficultyCap(activeDays?: number): 1 | 2 | 5 {
  if (activeDays === undefined || activeDays === null) return 5;
  const safeDays = Math.max(0, Math.floor(activeDays));
  if (safeDays <= 7) return 1;
  if (safeDays <= 25) return 2;
  return 5;
}

/**
 * Culture-fair, language-light non-verbal puzzles inspired by
 * Raven's Progressive Matrices & Cattell CFIT (Series, Odd-One-Out, Analogy,
 * Latin-Square Distribution, Topology, and Progressive Number Rules).
 * Every distractor is engineered (partial-rule, copycat, off-by-one, or mirror).
 */
export function generateCultureFairNonVerbalItem(
  seed: number,
  level: number,
  language: AppLanguage
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, Math.round(level)));
  const id = `cfnv_L${lvl}_${Math.abs(seed)}`;
  const allAges: AgeModeId[] = ['tiny', 'little', 'explorer', 'teen', 'adult', 'classic', 'comfort', 'unknown'];

  type Spec = {
    area: CognitiveAreaId;
    type: QuestionType;
    gameName: string;
    stem: string;
    answer: string;
    distractors: string[];
    explanation: string;
    hint: string;
    reason: string;
  };

  let spec: Spec;
  const variant = rng.nextIntBound(4);

  if (lvl === 1) {
    // LEVEL 1 (Ch 1–2 & Days 1–7): 1 clear rule, 3 options, zero reading barrier
    if (variant === 0) {
      const shapes = [
        ['●', '■', '▲'],
        ['★', '◆', '●'],
        ['■', '●', '◆'],
      ];
      const [main, , odd] = shapes[rng.nextIntBound(shapes.length)];
      const oddPos = rng.nextIntBound(3);
      const row = [main, main, main];
      row[oddPos] = odd;
      spec = {
        area: 'fluid',
        type: 'ODD_ONE_OUT',
        gameName: 'Odd One',
        stem: `${row[0]}  ${row[1]}  ${row[2]}  →  ≠ ?`,
        answer: odd,
        distractors: [main, '○', '□'],
        explanation: `${odd} ≠ ${main}`,
        hint: `Find ≠`,
        reason: 'One shape differs.',
      };
    } else if (variant === 1) {
      const sym = rng.pick(['●', '▲', '■', '★']);
      spec = {
        area: 'fluid',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Next Pattern',
        stem: `${sym}  →  ${sym}${sym}  →  ${sym}${sym}${sym}  →  ?`,
        answer: `${sym}${sym}${sym}${sym}`,
        distractors: [`${sym}${sym}`, `${sym}${sym}${sym}`, `${sym}${sym}${sym}${sym}${sym}`],
        explanation: `+1 ${sym} each step`,
        hint: `+1`,
        reason: 'One more symbol.',
      };
    } else if (variant === 2) {
      const a = 1 + rng.nextIntBound(4);
      const b = 1 + rng.nextIntBound(4);
      const ans = a + b;
      spec = {
        area: 'quantitative',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Quick Sum',
        stem: `${a} + ${b} = ?`,
        answer: String(ans),
        distractors: [String(ans + 1), String(Math.max(1, ans - 1)), String(ans + 2)],
        explanation: `${a} + ${b} = ${ans}`,
        hint: `Count up`,
        reason: 'Simple sum.',
      };
    } else {
      const step = rng.pick([1, 2]);
      const start = 1 + rng.nextIntBound(4);
      const n1 = start;
      const n2 = start + step;
      const n3 = start + step * 2;
      const ans = start + step * 3;
      spec = {
        area: 'quantitative',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Count Next',
        stem: `${n1},  ${n2},  ${n3},  ?`,
        answer: String(ans),
        distractors: [String(ans + 1), String(n3), String(ans + step)],
        explanation: `+${step} each step`,
        hint: `+${step}`,
        reason: 'Steady +step count.',
      };
    }
  } else if (lvl === 2) {
    // LEVEL 2 (Ch 3–6 & Days 8–25): 1–2 gentle rules, simple analogies & skip-counting
    if (variant === 0) {
      const step = rng.pick([2, 3, 5]);
      const start = step * (1 + rng.nextIntBound(2));
      const ans = start + step * 3;
      spec = {
        area: 'quantitative',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Skip Series',
        stem: `${start},  ${start + step},  ${start + step * 2},  ?`,
        answer: String(ans),
        distractors: [String(ans + step), String(ans - 1), String(start + step * 2)],
        explanation: `+${step} → ${ans}`,
        hint: `+${step}`,
        reason: 'Equal jump.',
      };
    } else if (variant === 1) {
      const pairs: [string, string, string, string, string[]][] = [
        ['●', '○', '■', '□', ['●', '△', '■']],
        ['▲', '▼', '▶', '◀', ['▲', '▶', '▼']],
        ['★', '★★', '◆', '◆◆', ['◆', '◆◆◆', '★★']],
        ['↑', '↓', '→', '←', ['↑', '→', '↓']],
      ];
      const [a, b, c, ans, d] = pairs[rng.nextIntBound(pairs.length)];
      spec = {
        area: 'fluid',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Match Pair',
        stem: `${a} : ${b}   |   ${c} : ?`,
        answer: ans,
        distractors: d,
        explanation: `${a}→${b} = ${c}→${ans}`,
        hint: `Same change`,
        reason: 'Mirrored rule.',
      };
    } else if (variant === 2) {
      const s1 = '●';
      const s2 = rng.pick(['▲', '■']);
      spec = {
        area: 'visual_spatial',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Alternate',
        stem: `${s1}  ${s2}  ${s1}  ${s2}  ?`,
        answer: s1,
        distractors: [s2, '◆', `${s2}${s1}`],
        explanation: `${s1} ↔ ${s2}`,
        hint: `AB AB ?`,
        reason: 'Alternating cycle.',
      };
    } else {
      const arrows = ['↑', '→', '↓', '←'];
      const start = rng.nextIntBound(4);
      const ans = arrows[(start + 3) % 4];
      const prev = arrows[(start + 2) % 4];
      const mirror = arrows[(start + 1) % 4];
      spec = {
        area: 'visual_spatial',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Turn 90°',
        stem: `${arrows[start]}  →  ${arrows[(start + 1) % 4]}  →  ${arrows[(start + 2) % 4]}  →  ?`,
        answer: ans,
        distractors: [arrows[start], prev, mirror],
        explanation: `↻ 90° → ${ans}`,
        hint: `↻ Turn right`,
        reason: 'Clockwise 90° step.',
      };
    }
  } else if (lvl === 3) {
    // LEVEL 3 (Ch 7–8): 2 concurrent rules & engineered partial-rule distractors
    if (variant === 0) {
      const base = 2 + rng.nextIntBound(4);
      const a1 = base;
      const a2 = base + 3;
      const a3 = base + 2;
      const a4 = base + 5;
      const a5 = base + 4;
      const ans = base + 7;
      spec = {
        area: 'quantitative',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Dual Jump',
        stem: `${a1},  ${a2},  ${a3},  ${a4},  ${a5},  ?`,
        answer: String(ans),
        distractors: [String(a5 + 1), String(a5 - 1), String(ans + 1), String(a4)],
        explanation: `+3, −1, +3, −1 → ${ans}`,
        hint: `+3 then −1`,
        reason: 'Two-step alternating rule.',
      };
    } else if (variant === 1) {
      // Latin Square 3x3 symbol distribution
      const perms = [
        ['● ■ ▲', '■ ▲ ●', '▲ ● ?'],
        ['▲ ● ■', '● ■ ▲', '■ ▲ ?'],
        ['◆ ○ △', '○ △ ◆', '△ ◆ ?'],
      ];
      const [r1, r2, r3] = perms[rng.nextIntBound(perms.length)];
      const tokens = r1.split(' ');
      const ans = tokens[1];
      const d1 = tokens[0];
      const d2 = tokens[2];
      spec = {
        area: 'logic',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Latin Grid',
        stem: `${r1}\n${r2}\n${r3}`,
        answer: ans,
        distractors: [d1, d2, '★', '□'],
        explanation: `Row needs ${ans}`,
        hint: `1 each/row`,
        reason: 'Latin-square missing symbol.',
      };
    } else if (variant === 2) {
      const a = 1;
      const b = 2;
      const c = 3;
      const d = 4;
      spec = {
        area: 'fluid',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Shape + Count',
        stem: `${a}▲   ${b}●   ${c}▲   ${d}●   ?`,
        answer: '5▲',
        distractors: ['5●', '4▲', '6▲', '6●'],
        explanation: `+1 & ▲↔● → 5▲`,
        hint: `Count + shape`,
        reason: 'Partial-rule traps fail.',
      };
    } else {
      // Cattell Topology / containment analogy
      spec = {
        area: 'visual_spatial',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Inside Rule',
        stem: `●⊂□ : □⊂●   |   ▲⊂○ : ?`,
        answer: '○⊂▲',
        distractors: ['▲⊂○', '▲⊂□', '○⊂□', '●⊂▲'],
        explanation: `Swap inside ↔ outside`,
        hint: `Swap positions`,
        reason: 'Topological inversion.',
      };
    }
  } else if (lvl === 4) {
    // LEVEL 4 (Ch 9–10): 2–3 rules (quadratic deltas, analogy math, dual vector)
    if (variant === 0) {
      const k = rng.nextIntBound(4);
      const s = [k + 1, k + 2, k + 5, k + 10];
      const ans = k + 17;
      spec = {
        area: 'quantitative',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Growing Step',
        stem: `${s[0]},  ${s[1]},  ${s[2]},  ${s[3]},  ?`,
        answer: String(ans),
        distractors: [String(s[3] + 5), String(ans + 2), String(ans - 1), String(s[3] + 10)],
        explanation: `+1, +3, +5, +7 → ${ans}`,
        hint: `Odd jumps`,
        reason: 'Quadratic +1/+3/+5/+7.',
      };
    } else if (variant === 1) {
      const a = 4 + rng.nextIntBound(6);
      const b = a * 2 - 1;
      const c = a + 3;
      const ans = c * 2 - 1;
      spec = {
        area: 'quantitative',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Ratio Rule',
        stem: `${a} : ${b}   |   ${c} : ?`,
        answer: String(ans),
        distractors: [String(c * 2), String(c * 2 + 1), String(ans - 2), String(b + 3)],
        explanation: `×2 − 1 → ${ans}`,
        hint: `×2 then −1`,
        reason: 'Linear transform trap.',
      };
    } else {
      spec = {
        area: 'visual_spatial',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Diagonal Spin',
        stem: `1↗   2↘   3↙   ?`,
        answer: '4↖',
        distractors: ['4↗', '4↙', '3↖', '5↖'],
        explanation: `+1 & ↻ 90° → 4↖`,
        hint: `Count + ↻`,
        reason: 'Diagonal rotation + count.',
      };
    }
  } else {
    // LEVEL 5 (Ch 11–12): 3 concurrent rules & hard engineered distractors
    if (variant === 0) {
      const base = 2 + rng.nextIntBound(3);
      const s1 = base;
      const s2 = s1 * 2 + 1;
      const s3 = s2 * 2 + 1;
      const s4 = s3 * 2 + 1;
      const ans = s4 * 2 + 1;
      spec = {
        area: 'quantitative',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Compound Rule',
        stem: `${s1},  ${s2},  ${s3},  ${s4},  ?`,
        answer: String(ans),
        distractors: [String(s4 * 2), String(ans + 2), String(ans - 2), String(s4 + (s4 - s3))],
        explanation: `×2 + 1 → ${ans}`,
        hint: `Double + 1`,
        reason: 'Compound recursive rule.',
      };
    } else if (variant === 1) {
      // Triple-attribute vector: count (+1), rotation (+90°), fill swap (●↔○)
      spec = {
        area: 'fluid',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Triple Matrix',
        stem: `1●↑   2○→   3●↓   4○←   ?`,
        answer: '5●↑',
        distractors: ['5○↑', '5●→', '4●↑', '6●↑'],
        explanation: `+1 · ●↔○ · ↻ 90°`,
        hint: `3 rules`,
        reason: 'All 3 attributes advance.',
      };
    } else {
      // Interleaved dual series: odds +3, evens ×2
      const a1 = 2;
      const b1 = 3;
      const a2 = 5;
      const b2 = 6;
      const a3 = 8;
      const b3 = 12;
      spec = {
        area: 'logic',
        type: 'MULTIPLE_CHOICE',
        gameName: 'Split Series',
        stem: `${a1}, ${b1}, ${a2}, ${b2}, ${a3}, ${b3}, ?`,
        answer: '11',
        distractors: ['15', '14', '24', '10'],
        explanation: `Odd terms: +3 → 11`,
        hint: `Check 1,3,5`,
        reason: 'Interleaved dual series.',
      };
    }
  }

  const rawOptions = Array.from(new Set([spec.answer, ...spec.distractors])).slice(0, 5);
  const shuffled = shuffleMcqOptions(
    {
      id,
      area: spec.area,
      ageModes: allAges,
      difficultyLevel: lvl,
      itemRating: 780 + lvl * 130,
      language,
      type: spec.type,
      gameName: spec.gameName,
      stem: spec.stem,
      options: rawOptions,
      correctIndex: 0,
      explanationSteps: [spec.explanation],
      hints: [spec.hint],
      generatorName: 'culture_fair_nonverbal',
      generatorSeed: seed,
      variantGroup: `cfnv_${lvl}_${variant}`,
      choiceReason: spec.reason,
      takeaway: spec.explanation,
      secondaryEnglishStem: spec.stem,
    },
    seed + 13
  );
  return shuffled;
}

/**
 * 3 for easy/kids/Days 1–7, 4 for normal (or Days 8–25 cap), 5 for hard/boss/mystery after Day 25.
 */
export function resolveTargetMcqOptionCount(params: {
  difficultyLevel: number;
  ageMode?: AgeModeId;
  taskType?: string;
  activeDays?: number;
}): 3 | 4 | 5 {
  const { difficultyLevel, ageMode, taskType, activeDays } = params;
  if (activeDays !== undefined && activeDays !== null) {
    if (activeDays <= 7) return 3;
    if (activeDays <= 25) {
      return difficultyLevel <= 2 && taskType !== 'BOSS' ? 3 : 4;
    }
  }
  if (
    taskType === 'BOSS' ||
    taskType === 'MYSTERY' ||
    taskType === 'GUARDIAN' ||
    difficultyLevel >= 5
  ) {
    return 5;
  }
  if (ageMode === 'tiny' || ageMode === 'little' || difficultyLevel <= 2) {
    return 3;
  }
  return 4;
}

const CHOICE_TRIM_TYPES = new Set<string>([
  'MULTIPLE_CHOICE',
  'ODD_ONE_OUT',
  'PICTURE_MATCH',
  'NUMBER_SERIES',
  'PATTERN_MATRIX',
  'ROTATION_CHOICE',
  'OBJECT_3D_CHALLENGE',
]);

function buildFifthMcqDistractor(options: string[], seed: number): string | null {
  const existing = new Set(options.map((o) => o.trim().toLowerCase()));

  // Clock times (e.g., "8:45", "9:15")
  const clockMatches = options.map((o) => o.trim().match(/^(\d{1,2}):(\d{2})$/));
  if (clockMatches.every(Boolean)) {
    const mins = clockMatches.map((m) => Number(m![1]) * 60 + Number(m![2]));
    const candidates = [30, -30, 60, -60, 15, -15, 90, -90];
    for (const delta of candidates) {
      const base = mins[Math.abs(seed) % mins.length];
      const total = ((base + delta) % 720 + 720) % 720;
      const h = Math.floor(total / 60) || 12;
      const m = String(total % 60).padStart(2, '0');
      const label = `${h}:${m}`;
      if (!existing.has(label.toLowerCase())) return label;
    }
  }

  // Numeric or "<number> <unit>" (e.g., "17 minutes", "1,500 meters", "20")
  const unitMatches = options.map((o) =>
    o.trim().match(/^(-?[\d,]+(?:\.\d+)?)(\s+[A-Za-z][A-Za-z\s%°]*|%)?$/)
  );
  if (unitMatches.every(Boolean)) {
    const suffixes = new Set(unitMatches.map((m) => (m![2] ?? '').trim()));
    if (suffixes.size === 1) {
      const rawSuffix = unitMatches[0]![2] ?? '';
      const nums = unitMatches
        .map((m) => Number(m![1].replace(/,/g, '')))
        .filter((n) => Number.isFinite(n));
      if (nums.length >= 2) {
        const sorted = [...nums].sort((a, b) => a - b);
        const minGap = sorted.slice(1).reduce((acc, v, i) => Math.min(acc, v - sorted[i]), Infinity);
        const step = Number.isFinite(minGap) && minGap > 0 ? Math.max(1, Math.round(minGap)) : 1;
        const useCommas = options.some((o) => o.includes(','));
        const formatVal = (v: number) =>
          (useCommas ? v.toLocaleString('en-US') : String(v)) + rawSuffix;
        const attempts = [sorted[sorted.length - 1] + step, sorted[0] - step, sorted[sorted.length - 1] + step * 2];
        for (const val of attempts) {
          if (sorted[0] >= 0 && val < 0) continue;
          const label = formatVal(val);
          if (!existing.has(label.toLowerCase())) return label;
        }
      }
    }
  }

  return null;
}

export function fitMcqOptionCount(
  item: QuestionItem,
  targetCount: 3 | 4 | 5,
  seed: number
): QuestionItem {
  if (!CHOICE_TRIM_TYPES.has(item.type)) return item;
  if (item.optionVisualCells || item.visualPayload) return item;
  if (item.options.length === targetCount) return item;

  const rng = new SeededRng(seed);
  if (item.options.length < targetCount) {
    if (targetCount === 5 && item.options.length === 4) {
      const extra = buildFifthMcqDistractor(item.options, seed);
      if (extra) {
        const correctOpt = item.options[item.correctIndex];
        const merged = rng.shuffled([...item.options, extra]);
        return {
          ...item,
          options: merged,
          correctIndex: merged.indexOf(correctOpt),
        };
      }
    }
    return item;
  }

  const correctOpt = item.options[item.correctIndex];
  const distractors = item.options.filter((_, i) => i !== item.correctIndex);
  const kept = rng.shuffled(distractors).slice(0, targetCount - 1);
  const merged = rng.shuffled([correctOpt, ...kept]);
  return {
    ...item,
    options: merged,
    correctIndex: merged.indexOf(correctOpt),
  };
}

export function buildHindiCharacterSessionQuestions(count: number, seed: number): {
  questions: QuestionItem[];
  beatLabels: string[];
} {
  const rng = new SeededRng(seed);
  const pool = rng.shuffled(HINDI_ITEMS);
  const picked = Array.from({ length: count }, (_, idx) =>
    shuffleMcqOptions(pool[idx % pool.length], seed + idx * 41)
  );
  const beatLabels = picked.map((_, i) =>
    i === 0 ? 'स्वर' : i === picked.length - 1 ? 'शिखर' : 'वर्णमाला'
  );
  return { questions: picked, beatLabels };
}

function resolveAdaptiveLevel(
  area: CognitiveAreaId,
  fallbackDifficulty: number,
  areaProgress?: Record<CognitiveAreaId, AreaProgress>
): number {
  const prog = areaProgress?.[area];
  if (!prog || prog.totalAttempts === 0) {
    return Math.max(1, Math.min(5, fallbackDifficulty));
  }
  const eloLvl = areaLevelFromRating(prog.rating);
  const blended = Math.round((eloLvl + fallbackDifficulty) / 2);
  const safety = evaluateSafetyNet(prog.recentResults);
  const offset =
    safety === 'STEP_UP'
      ? 1
      : safety === 'STEP_DOWN_TWO_WRONG' || safety === 'STEP_DOWN_WORKED_EXAMPLE'
        ? -1
        : 0;
  return Math.max(1, Math.min(5, blended + offset));
}

function generateVariantForReviewEntry(
  entry: ReviewEntry,
  seed: number,
  writtenPool: QuestionItem[],
  language: AppLanguage,
  areaProgress?: Record<CognitiveAreaId, AreaProgress>
): QuestionItem | null {
  const prog = areaProgress?.[entry.area];
  const baseLvl = prog ? areaLevelFromRating(prog.rating) : 2;
  // Step down 1 level gently if the user has missed this concept repeatedly
  const targetLvl = Math.max(1, Math.min(5, entry.needsWorkedExample ? baseLvl - 1 : baseLvl));
  const vg = entry.variantGroup;

  if (vg.startsWith('vg_num_series_')) return generateNumberSeries(seed, targetLvl, undefined, language);
  if (vg.startsWith('vg_arith_')) return generateArithmeticChallenge(seed, targetLvl, language);
  if (vg.startsWith('vg_matrix_')) return generateMatrix(seed, targetLvl, language);
  if (vg.startsWith('vg_rotation_')) return generateRotation(seed, targetLvl, language);
  if (vg.startsWith('vg_memory_grid_')) return generateMemoryGrid(seed, targetLvl, language);
  if (vg.startsWith('vg_wm_order_')) return generateWorkingMemoryOrder(seed, targetLvl, language);
  if (vg.startsWith('vg_symbol_search_')) return generateSymbolSearch(seed, targetLvl, language);
  if (vg.startsWith('vg_pairs_')) return generateLongTermPairs(seed, targetLvl, language);
  if (vg.startsWith('vg_domino_')) return generateDominoSequence(seed, targetLvl, language);
  if (vg.startsWith('vg_nummat_')) return generateNumberMatrix(seed, targetLvl, language);
  if (vg.startsWith('vg_symalg_')) return generateSymbolAlgebra(seed, targetLvl, language);
  if (vg.startsWith('vg_chimp_')) return generateChimpTest(seed, targetLvl, language);
  if (vg.startsWith('vg_digitspan_')) return generateDigitSpan(seed, targetLvl, language);
  if (vg.startsWith('vg_fmatch_')) return generateFeatureMatch(seed, targetLvl, language);
  if (vg.startsWith('vg_cubenet_')) return generateCubeNet(seed, targetLvl, language);
  if (vg.startsWith('vg_paperfold_')) return generatePaperFold(seed, targetLvl, language);
  if (vg.startsWith('vg_gears_')) return generateGearTrain(seed, targetLvl, language);
  if (vg.startsWith('vg_switch_')) return generateSwitchCode(seed, targetLvl, language);
  if (vg.startsWith('vg_corsi_')) return generateCorsiSpan(seed, targetLvl, language);
  if (vg.startsWith('vg_spadd_')) return generateSpatialAddition(seed, targetLvl, language);
  if (vg.startsWith('vg_flanker_')) return generateFlankerArrows(seed, targetLvl, language);
  if (vg.startsWith('vg_gonogo_')) return generateGoNoGo(seed, targetLvl, language);
  if (vg.startsWith('vg_tol_')) return generateTowerOfLondon(seed, targetLvl, language);
  if (vg.startsWith('vg_trail_')) return generateTrailMaking(seed, targetLvl, language);
  if (vg.startsWith('vg_nback_')) return generateVisualNBack(seed, targetLvl, language);
  if (vg.startsWith('vg_water_')) return generateWaterLevel(seed, targetLvl, language);

  const exactWritten = writtenPool.find((w) => w.variantGroup === vg);
  if (exactWritten) return shuffleMcqOptions(exactWritten, seed);

  const gen = generateForArea(entry.area, seed, targetLvl, language);
  if (gen) return gen;

  const sameAreaWritten = writtenPool.filter((w) => w.area === entry.area);
  if (sameAreaWritten.length > 0) {
    const rng = new SeededRng(seed);
    return shuffleMcqOptions(rng.pick(sameAreaWritten), seed);
  }
  return null;
}

export function buildMistakeReviewQuestions(params: {
  count: number;
  seed: number;
  ageMode: AgeModeId;
  language: AppLanguage;
  reviewEntries: Record<string, ReviewEntry>;
  areaProgress?: Record<CognitiveAreaId, AreaProgress>;
  todayEpochDay: number;
}): { questions: QuestionItem[]; beatLabels: string[] } {
  const { count, seed, ageMode, language, reviewEntries, areaProgress, todayEpochDay } = params;
  const isKids = ageMode === 'tiny' || ageMode === 'little';
  if (isKids) {
    return buildSessionQuestions({ count, seed, ageMode, language, difficulty: 1, areaProgress });
  }

  const writtenPool = language === 'hi' ? [...HINDI_ITEMS, ...WRITTEN_ITEMS] : WRITTEN_ITEMS;
  const dueEntries = Object.values(reviewEntries)
    .filter((r) => r.missesLast14Days > 0 || r.nextReviewEpochDay <= todayEpochDay)
    .sort((a, b) => {
      if (b.missesLast14Days !== a.missesLast14Days) return b.missesLast14Days - a.missesLast14Days;
      return a.nextReviewEpochDay - b.nextReviewEpochDay;
    });

  const results: QuestionItem[] = [];
  const beatLabels: string[] = [];
  const usedIds = new Set<string>();

  for (let i = 0; i < dueEntries.length && results.length < count; i++) {
    const entry = dueEntries[i];
    const itemSeed = seed + i * 389 + 17;
    const item = generateVariantForReviewEntry(entry, itemSeed, writtenPool, language, areaProgress);
    if (item && !usedIds.has(item.id)) {
      usedIds.add(item.id);
      results.push({ ...item, id: `rev_${item.id}_${seed}_${results.length}` });
      beatLabels.push(entry.missesLast14Days >= 2 ? 'Focus Retry' : 'Smart Review');
    }
  }

  // Top up any remaining slots from the user's lowest-rated areas
  if (results.length < count) {
    const weakestAreas = [...COGNITIVE_AREAS]
      .sort(
        (a, b) =>
          (areaProgress?.[a.id]?.rating ?? 840) - (areaProgress?.[b.id]?.rating ?? 840)
      )
      .map((a) => a.id);

    let areaCursor = 0;
    while (results.length < count && areaCursor < weakestAreas.length * 2) {
      const area = weakestAreas[areaCursor % weakestAreas.length];
      const itemSeed = seed + (results.length + 1) * 521;
      const lvl = resolveAdaptiveLevel(area, 2, areaProgress);
      let candidate = generateForArea(area, itemSeed, lvl, language);
      if (!candidate) {
        const pool = writtenPool.filter(
          (w) => w.area === area && !results.some((r) => r.variantGroup === w.variantGroup)
        );
        if (pool.length > 0) {
          const prog = areaProgress?.[area];
          const chosen = prog
            ? selectBestNextItem(pool, prog.rating, evaluateSafetyNet(prog.recentResults))
            : pool[0];
          if (chosen) candidate = shuffleMcqOptions(chosen, itemSeed);
        }
      }
      if (candidate) {
        results.push({ ...candidate, id: `rev_fill_${candidate.id}_${seed}_${results.length}` });
        beatLabels.push('Skill Tune-Up');
      }
      areaCursor += 1;
    }
  }

  return { questions: results, beatLabels };
}

export function buildSessionQuestions(params: {
  count: number;
  seed: number;
  ageMode: AgeModeId;
  language: AppLanguage;
  focusArea?: CognitiveAreaId;
  difficulty?: number;
  areaProgress?: Record<CognitiveAreaId, AreaProgress>;
  worldId?: string;
  worldTitle?: string;
  unitTitle?: string;
  taskType?: TaskType;
  deterministic?: boolean;
  activeDays?: number;
}): { questions: QuestionItem[]; beatLabels: string[] } {
  const {
    count,
    seed,
    ageMode,
    language,
    focusArea,
    difficulty = 2,
    areaProgress,
    worldId,
    unitTitle,
    taskType,
    deterministic = false,
    activeDays,
  } = params;
  const dayCap = resolveActiveDayDifficultyCap(activeDays);
  const rng = new SeededRng(seed);
  const isKids = ageMode === 'tiny' || ageMode === 'little';

  if (isKids) {
    const basePool = rng.shuffled(
      focusArea
        ? [...KIDS_ITEMS.filter((i) => i.area === focusArea), ...KIDS_ITEMS]
        : KIDS_ITEMS
    );
    const picked: QuestionItem[] = [];
    const kidsBeatLabels: string[] = [];
    for (let i = 0; i < count; i++) {
      const itemSeed = seed + i * 197 + rng.nextIntBound(997);
      if (i === 2 || (count >= 8 && i === Math.floor(count * 0.65))) {
        const p3d = generateThemed3DPuzzle(itemSeed, 1, language, worldId, unitTitle);
        picked.push({ ...p3d, gameName: p3d.gameName ?? 'Cube Builder', id: `${p3d.id}_${seed}_${i}` });
        kidsBeatLabels.push('Cube Builder');
      } else if (i % 3 === 1) {
        const pInteractive =
          rng.nextIntBound(2) === 0
            ? generateThemedPairs(itemSeed, 1, language, worldId, unitTitle)
            : generateMemoryGrid(itemSeed, 1, language);
        picked.push({
          ...pInteractive,
          gameName: pInteractive.type === 'MEMORY_GRID' ? 'Memory Cards' : 'Match Quest',
          id: `${pInteractive.id}_${seed}_${i}`,
        });
        kidsBeatLabels.push('Interactive Play');
      } else {
        const raw = basePool[i % basePool.length];
        const trimmedKid = fitMcqOptionCount(raw, 3, itemSeed);
        picked.push({
          ...trimmedKid,
          gameName: 'Discovery Play',
          id: `${raw.id}_${seed}_${i}`,
        });
        kidsBeatLabels.push(i === 0 ? 'Warm-Up' : i === count - 1 ? 'Finale' : 'Play');
      }
    }
    return { questions: picked, beatLabels: kidsBeatLabels };
  }

  const mindWorld = worldId ? getMindverseWorld(worldId) : null;
  const results: QuestionItem[] = [];
  const beatLabels: string[] = [];
  const usedVariants = new Set<string>();
  const recentHistory = deterministic ? new Set<string>() : loadRecentVariantSet();
  const avoidVariants = new Set<string>([...recentHistory]);
  const genAreas: CognitiveAreaId[] = [
    'fluid',
    'quantitative',
    'visual_spatial',
    'short_term',
    'working_memory',
    'processing_speed',
    'long_term',
  ];

  // Randomize spatial studio & Mind-Opener slot indices per run so pacing feels alive & unpredictable
  const spatialStudioSlots = new Set<number>();
  if (count >= 3) {
    const earlyChoices = count <= 4 ? [1] : [1, 2];
    spatialStudioSlots.add(rng.pick(earlyChoices));
    if (count >= 7) {
      const midSlot = Math.min(count - 2, Math.max(3, Math.floor(count * 0.5) + rng.nextIntBound(2)));
      spatialStudioSlots.add(midSlot);
    }
    if (count >= 12) {
      spatialStudioSlots.add(Math.min(count - 1, Math.floor(count * 0.78) + rng.nextIntBound(2)));
    }
    if (count >= 16) {
      spatialStudioSlots.add(count - 2);
    }
  }

  const mindOpenerSlots = new Set<number>();
  if (count >= 4) {
    const moCandidates = [2, 3, 4].filter((idx) => idx < count && !spatialStudioSlots.has(idx));
    if (moCandidates.length > 0) mindOpenerSlots.add(rng.pick(moCandidates));
    if (count >= 10) {
      const mo2 = Math.floor(count * 0.66) + rng.nextIntBound(2);
      if (mo2 < count && !spatialStudioSlots.has(mo2)) mindOpenerSlots.add(mo2);
    }
    if (count >= 15 && !spatialStudioSlots.has(count - 1)) {
      mindOpenerSlots.add(count - 1);
    }
  }

  const studioModes: ('block_count' | 'top_view' | 'memory_shelf')[] = rng.shuffled([
    'block_count',
    'top_view',
    'memory_shelf',
  ]);
  let studioCursor = 0;

  type InteractiveKind =
    | 'balance'
    | 'path'
    | 'logic_grid'
    | 'group_sort'
    | 'pairs'
    | 'matrix'
    | 'rotation'
    | 'memory_grid'
    | 'sequence'
    | 'symbol_search'
    | 'rule_switch'
    | 'stroop_sprint'
    | 'domino'
    | 'number_matrix'
    | 'symbol_algebra'
    | 'chimp'
    | 'digit_span'
    | 'feature_match'
    | 'cube_net'
    | ExtraIqKind;

  // World-tailored pure visual/math/memory IQ signature decks (zero wordy trivia!)
  const worldSignatureKinds: InteractiveKind[] = (() => {
    switch (worldId) {
      case 'C01':
        return ['domino', 'gear_train', 'paper_fold', 'cube_net'];
      case 'C02':
        return ['feature_match', 'switch_code', 'spatial_addition', 'matrix'];
      case 'C03':
        return ['domino', 'symbol_algebra', 'tower_of_london', 'number_matrix'];
      case 'C04':
        return ['symbol_algebra', 'gear_train', 'water_level', 'balance'];
      case 'C05':
        return ['matrix', 'paper_fold', 'switch_code', 'domino'];
      case 'C06':
        return ['cube_net', 'paper_fold', 'water_level', 'rotation'];
      case 'C07':
        return ['corsi_span', 'chimp', 'digit_span', 'visual_nback'];
      case 'C08':
        return ['flanker_arrows', 'go_nogo', 'feature_match', 'stroop_sprint'];
      case 'C09':
        return ['spatial_addition', 'corsi_span', 'memory_grid', 'visual_nback'];
      case 'C10':
        return ['tower_of_london', 'trail_making', 'gear_train', 'path'];
      case 'C11':
        return ['corsi_span', 'digit_span', 'chimp', 'memory_grid'];
      case 'C12':
        return ['trail_making', 'switch_code', 'tower_of_london', 'rule_switch'];
      default:
        return [];
    }
  })();

  // Emphasize pure Mensa/WAIS/Creyos-style visual, math, spatial & memory puzzles
  const allKinds: InteractiveKind[] = [
    'paper_fold',
    'gear_train',
    'switch_code',
    'corsi_span',
    'spatial_addition',
    'flanker_arrows',
    'go_nogo',
    'tower_of_london',
    'trail_making',
    'visual_nback',
    'water_level',
    'domino',
    'number_matrix',
    'symbol_algebra',
    'chimp',
    'digit_span',
    'feature_match',
    'cube_net',
    'matrix',
    'rotation',
    'memory_grid',
    'balance',
    'path',
    'sequence',
    'symbol_search',
    'rule_switch',
    'stroop_sprint',
    'logic_grid',
  ];

  const interactiveDeck: InteractiveKind[] = [
    ...rng.shuffled(worldSignatureKinds),
    ...rng.shuffled(allKinds),
  ];
  let deckCursor = 0;

  const gameNameForKind = (kind: InteractiveKind, activeArea: CognitiveAreaId): string => {
    if (mindWorld) {
      const engineMap: Record<InteractiveKind, string[]> = {
        balance: ['balance_scale'],
        path: ['path_trace'],
        logic_grid: ['logic_deduction'],
        group_sort: ['group_sort'],
        pairs: ['pairs_match'],
        matrix: ['pattern_matrix'],
        rotation: ['rotation_choice'],
        memory_grid: ['memory_grid'],
        sequence: ['order_sequence'],
        symbol_search: ['symbol_search'],
        rule_switch: ['rule_switch'],
        stroop_sprint: ['stroop_sprint'],
        domino: ['domino_sequence'],
        number_matrix: ['number_matrix'],
        symbol_algebra: ['symbol_algebra'],
        chimp: ['chimp_test'],
        digit_span: ['digit_span'],
        feature_match: ['feature_match'],
        cube_net: ['cube_net'],
        paper_fold: ['paper_fold'],
        gear_train: ['gear_train'],
        switch_code: ['switch_code'],
        corsi_span: ['corsi_span'],
        spatial_addition: ['spatial_addition'],
        flanker_arrows: ['flanker_arrows'],
        go_nogo: ['go_nogo'],
        tower_of_london: ['tower_of_london'],
        trail_making: ['trail_making'],
        visual_nback: ['visual_nback'],
        water_level: ['water_level'],
      };
      const match = mindWorld.games.find((g) => engineMap[kind].includes(g.engine));
      if (match) return match.name;
    }
    switch (kind) {
      case 'paper_fold':
        return 'Paper Fold';
      case 'gear_train':
        return 'Gear Train';
      case 'switch_code':
        return 'Switch Code';
      case 'corsi_span':
        return 'Light Pad Span';
      case 'spatial_addition':
        return 'Overlap Merge';
      case 'flanker_arrows':
        return 'Flanker Focus';
      case 'go_nogo':
        return 'Go / No-Go';
      case 'tower_of_london':
        return 'Stack Planner';
      case 'trail_making':
        return 'Trail Switch';
      case 'visual_nback':
        return 'N-Back Pulse';
      case 'water_level':
        return 'Water Level';
      case 'domino':
        return 'Domino Pattern';
      case 'number_matrix':
        return 'Number Matrix';
      case 'symbol_algebra':
        return 'Symbol Algebra';
      case 'chimp':
        return 'Chimp Recall';
      case 'digit_span':
        return 'Digit Span';
      case 'feature_match':
        return 'Feature Match';
      case 'cube_net':
        return 'Cube Fold';
      case 'balance':
        return 'Equation Balance';
      case 'path':
        return 'Path Trace';
      case 'logic_grid':
        return 'Logic Grid';
      case 'group_sort':
        return 'Visual Sort';
      case 'pairs':
        return 'Pair Recall';
      case 'matrix':
        return 'Visual Matrix';
      case 'rotation':
        return 'Shape Rotation';
      case 'memory_grid':
        return 'Memory Grid';
      case 'sequence':
        return 'Order Recall';
      case 'symbol_search':
        return 'Symbol Search';
      case 'rule_switch':
        return 'Rule Switch';
      case 'stroop_sprint':
        return activeArea === 'quantitative' ? 'Number Duel' : 'Color Sprint';
    }
  };

  const makeInteractiveBoard = (
    kind: InteractiveKind,
    itemSeed: number,
    lvl: number,
    activeArea: CognitiveAreaId
  ): QuestionItem => {
    const gName = gameNameForKind(kind, activeArea);
    const targetOpts = resolveTargetMcqOptionCount({ difficultyLevel: lvl, ageMode, taskType, activeDays });
    switch (kind) {
      case 'paper_fold':
      case 'gear_train':
      case 'switch_code':
      case 'corsi_span':
      case 'spatial_addition':
      case 'flanker_arrows':
      case 'go_nogo':
      case 'tower_of_london':
      case 'trail_making':
      case 'visual_nback':
      case 'water_level':
        return { ...generateExtraIqPuzzleByKind(kind, itemSeed, lvl, language, targetOpts), gameName: gName };
      case 'domino':
      case 'number_matrix':
      case 'symbol_algebra':
      case 'chimp':
      case 'digit_span':
      case 'feature_match':
      case 'cube_net':
        return { ...generateIqPuzzleByKind(kind, itemSeed, lvl, language, targetOpts), gameName: gName };
      case 'balance':
        return { ...generateThemedBalanceScale(itemSeed, lvl, language, worldId, unitTitle), gameName: gName };
      case 'path':
        return { ...generateThemedPathTrace(itemSeed, lvl, language, worldId, unitTitle), gameName: gName };
      case 'logic_grid':
        return { ...generateThemedLogicDeduction(itemSeed, lvl, language, worldId, unitTitle), gameName: gName };
      case 'group_sort':
        return { ...generateThemedGroupSort(itemSeed, lvl, language, worldId, unitTitle, avoidVariants), gameName: gName };
      case 'pairs':
        return { ...generateThemedPairs(itemSeed, lvl, language, worldId, unitTitle), gameName: gName };
      case 'matrix':
        return { ...generateMatrix(itemSeed, lvl, language), gameName: gName };
      case 'rotation':
        return { ...generateRotation(itemSeed, lvl, language), gameName: gName };
      case 'memory_grid':
        return { ...generateMemoryGrid(itemSeed, lvl, language), gameName: gName };
      case 'sequence':
        return { ...generateWorkingMemoryOrder(itemSeed, lvl, language), gameName: gName };
      case 'rule_switch':
        return generateRuleSwitchQuestion(lvl, itemSeed, activeArea, gName);
      case 'stroop_sprint':
        return generateStroopSprintQuestion(lvl, itemSeed, activeArea, gName);
      case 'symbol_search':
      default:
        return { ...generateSymbolSearch(itemSeed, lvl, language), gameName: gName };
    }
  };

  const isStarterVisualSession =
    (worldId !== undefined && /^W[1-3]$/.test(worldId)) ||
    difficulty <= 2 ||
    (activeDays !== undefined && activeDays <= 14) ||
    ageMode === 'explorer';

  // Map focusArea to its signature pure IQ puzzle — starter sessions use the 6 calm visual core mechanics
  const focusPreferredKind = (area?: CognitiveAreaId): InteractiveKind | null => {
    if (isStarterVisualSession) {
      switch (area) {
        case 'quantitative':
          return rng.nextIntBound(2) === 0 ? 'balance' : 'domino';
        case 'visual_spatial':
          return rng.nextIntBound(2) === 0 ? 'rotation' : 'path';
        case 'logic':
          return rng.nextIntBound(2) === 0 ? 'matrix' : 'balance';
        case 'creativity':
          return rng.nextIntBound(2) === 0 ? 'path' : 'rotation';
        case 'verbal':
        case 'crystallized':
        case 'long_term':
          return 'pairs';
        case 'fluid':
          return 'matrix';
        case 'short_term':
        case 'working_memory':
          return rng.nextIntBound(2) === 0 ? 'memory_grid' : 'chimp';
        case 'processing_speed':
          return 'symbol_search';
        default:
          return null;
      }
    }
    switch (area) {
      case 'quantitative': {
        const pick = rng.nextIntBound(3);
        return pick === 0 ? 'symbol_algebra' : pick === 1 ? 'number_matrix' : 'gear_train';
      }
      case 'visual_spatial': {
        const pick = rng.nextIntBound(4);
        return pick === 0 ? 'paper_fold' : pick === 1 ? 'cube_net' : pick === 2 ? 'water_level' : 'rotation';
      }
      case 'logic': {
        const pick = rng.nextIntBound(3);
        return pick === 0 ? 'switch_code' : pick === 1 ? 'tower_of_london' : 'domino';
      }
      case 'creativity': {
        const pick = rng.nextIntBound(3);
        return pick === 0 ? 'trail_making' : pick === 1 ? 'cube_net' : 'rule_switch';
      }
      case 'verbal':
        return rng.nextIntBound(2) === 0 ? 'feature_match' : 'switch_code';
      case 'crystallized':
        return rng.nextIntBound(2) === 0 ? 'water_level' : 'number_matrix';
      case 'long_term':
        return rng.nextIntBound(2) === 0 ? 'corsi_span' : 'digit_span';
      case 'fluid': {
        const pick = rng.nextIntBound(3);
        return pick === 0 ? 'matrix' : pick === 1 ? 'paper_fold' : 'gear_train';
      }
      case 'short_term': {
        const pick = rng.nextIntBound(3);
        return pick === 0 ? 'corsi_span' : pick === 1 ? 'chimp' : 'memory_grid';
      }
      case 'working_memory': {
        const pick = rng.nextIntBound(3);
        return pick === 0 ? 'spatial_addition' : pick === 1 ? 'visual_nback' : 'digit_span';
      }
      case 'processing_speed': {
        const pick = rng.nextIntBound(3);
        return pick === 0 ? 'flanker_arrows' : pick === 1 ? 'go_nogo' : 'feature_match';
      }
      default:
        return null;
    }
  };

  // Include at least 1 tactile Memory slot in ~82% of tasks (calm visual kinds early on)
  const shouldInjectMemorySlot = count >= 4 && rng.nextIntBound(100) < 82;
  const memoryBonusSlot = shouldInjectMemorySlot
    ? rng.pick(
        Array.from({ length: count }, (_, idx) => idx).filter(
          (idx) => !spatialStudioSlots.has(idx) && !mindOpenerSlots.has(idx)
        )
      )
    : -1;
  const memoryKindChoices: InteractiveKind[] = isStarterVisualSession
    ? ['memory_grid', 'chimp']
    : [
        'memory_grid',
        'chimp',
        'digit_span',
        'corsi_span',
        'spatial_addition',
      ];

  let prevType: QuestionType | null = null;

  for (let i = 0; i < count; i++) {
    const itemSeed = seed + i * 313 + rng.nextIntBound(4093) + (worldId ? worldId.charCodeAt(1) * 17 : 0);
    const activeArea =
      focusArea ??
      genAreas[(Math.floor(i / 2) + rng.nextIntBound(genAreas.length)) % genAreas.length];
    const baseAdaptive = Math.min(dayCap, resolveAdaptiveLevel(activeArea, difficulty, areaProgress));

    let waveDelta = 0;
    if (i <= 1) waveDelta = -1;
    else if (i >= count - 2 && count >= 6 && dayCap >= 3) waveDelta = 1;
    const lvl = Math.max(1, Math.min(dayCap, Math.min(5, baseAdaptive + waveDelta)));

    let candidate: QuestionItem | null = null;
    let beatLabel = 'Build';

    // 0. Guaranteed Culture-Fair Non-Verbal / A1 symbol slot for early days & low-language ease
    const isBeginnerSlot =
      (activeDays !== undefined && activeDays <= 25 && (i === 0 || (i === 2 && count >= 5) || (i === 4 && count >= 7))) ||
      (lvl === 1 && i === 1 && count >= 4);
    if (isBeginnerSlot && !spatialStudioSlots.has(i)) {
      candidate = generateCultureFairNonVerbalItem(itemSeed, lvl, language);
      beatLabel = candidate.gameName ?? 'Pattern';
    }
    // 1. Guaranteed Spatial Studio Object Slot (named cleanly with zero "3D" label)
    else if (spatialStudioSlots.has(i)) {
      const mode = studioModes[studioCursor % studioModes.length];
      studioCursor += 1;
      const studioGameName =
        mode === 'block_count'
          ? 'Cube Builder'
          : mode === 'top_view'
            ? 'Shadow Detective'
            : 'Remember the Objects';
      candidate = {
        ...generateThemed3DPuzzle(itemSeed, lvl, language, worldId, unitTitle, mode),
        gameName: studioGameName,
      };
      beatLabel = studioGameName;
    }
    // 2. Pure Visual/Math IQ Twist Slot (replaces old wordy trivia mind-openers)
    else if (mindOpenerSlots.has(i)) {
      const targetOpts = resolveTargetMcqOptionCount({ difficultyLevel: lvl, ageMode, taskType, activeDays });
      const twistItem = generatePureIqTwist(itemSeed, lvl, language, targetOpts);
      candidate = twistItem;
      beatLabel = i === count - 1 ? 'IQ Finale' : twistItem.gameName ?? 'IQ Twist';
    }
    // 2b. Unpredictable Memory Slot (Chimp / Memory Grid / Digit Span in ~82% of tasks)
    else if (i === memoryBonusSlot) {
      const memKind = rng.pick(memoryKindChoices);
      candidate = makeInteractiveBoard(memKind, itemSeed, lvl, activeArea);
      beatLabel = candidate.gameName ?? 'Memory Boost';
    }
    // 3. Opening Warm-Up (Q0): Randomized between unit's signature pure IQ board and deck
    else if (i === 0) {
      const preferred = focusPreferredKind(focusArea);
      if (preferred && rng.nextIntBound(2) === 0) {
        candidate = makeInteractiveBoard(preferred, itemSeed, lvl, activeArea);
      } else {
        candidate = makeInteractiveBoard(
          interactiveDeck[deckCursor % interactiveDeck.length],
          itemSeed,
          lvl,
          activeArea
        );
        deckCursor += 1;
      }
      beatLabel = 'Warm-Up';
    }
    // 4. Pure Visual / Math / Spatial / Memory IQ Deck (zero old riddles or word trivia!)
    else {
      let pickedKind = interactiveDeck[deckCursor % interactiveDeck.length];
      deckCursor += 1;
      let trial = makeInteractiveBoard(pickedKind, itemSeed, lvl, activeArea);
      if (trial.type === prevType) {
        pickedKind = interactiveDeck[deckCursor % interactiveDeck.length];
        deckCursor += 1;
        trial = makeInteractiveBoard(pickedKind, itemSeed + 19, lvl, activeArea);
      }
      candidate = trial;
      beatLabel =
        i === count - 1
          ? taskType === 'BOSS' || taskType === 'GUARDIAN'
            ? 'Boss Finale'
            : 'Finale'
          : trial.gameName ?? 'IQ Challenge';
    }

    const finalItem = candidate ?? {
      ...generateForArea('quantitative', itemSeed, lvl, language)!,
      gameName: 'Number Sequence Quest',
    };
    const sizedItem = fitMcqOptionCount(
      finalItem,
      resolveTargetMcqOptionCount({ difficultyLevel: lvl, ageMode, taskType, activeDays }),
      itemSeed + 97
    );
    usedVariants.add(sizedItem.variantGroup);
    avoidVariants.add(sizedItem.variantGroup);
    prevType = sizedItem.type;
    results.push({ ...sizedItem, id: `${sizedItem.id}_${seed}_${i}` });
    beatLabels.push(beatLabel);
  }

  // Enforce >=70% arithmetic / mystery / 2D pattern / 3D spatial puzzle floor
  const minPuzzleCount = Math.ceil(results.length * 0.7);
  const floorLvl = Math.max(1, Math.min(dayCap, Math.min(5, difficulty)));
  const floorArea: CognitiveAreaId = focusArea ?? 'logic';
  const isCorePuzzle = (q: QuestionItem) =>
    q.type !== 'MULTIPLE_CHOICE' && q.type !== 'ODD_ONE_OUT' && q.type !== 'SENTENCE_BUILD'
      ? true
      : q.area === 'quantitative' || q.area === 'visual_spatial' || q.area === 'fluid';
  let currentPuzzleCount = results.filter(isCorePuzzle).length;
  let keptMindOpener = false;
  for (let i = 0; i < results.length && currentPuzzleCount < minPuzzleCount; i++) {
    if (isCorePuzzle(results[i])) continue;
    if (
      (results[i].generatorName === 'world_mind_opener' ||
        results[i].generatorName === 'symbol_algebra' ||
        results[i].generatorName === 'domino_sequence' ||
        results[i].generatorName?.startsWith('number_matrix') ||
        results[i].generatorName === 'cube_net') &&
      !keptMindOpener
    ) {
      keptMindOpener = true;
      continue;
    }
    const replacement = makeInteractiveBoard(
      interactiveDeck[(deckCursor + i) % interactiveDeck.length],
      seed + 911 + i * 37,
      floorLvl,
      floorArea
    );
    results[i] = {
      ...fitMcqOptionCount(
        replacement,
        resolveTargetMcqOptionCount({ difficultyLevel: floorLvl, ageMode, taskType, activeDays }),
        seed + 977 + i
      ),
      id: `${replacement.id}_${seed}_pf_${i}`,
    };
    currentPuzzleCount += 1;
  }

  if (!deterministic) {
    recordRecentVariants(Array.from(usedVariants));
  }

  return { questions: results, beatLabels };
}

/**
 * Standardized 12-Parameter Cognitive Assessment Builder.
 * Produces exactly 12 calibrated evaluation tasks (one per Mindverse cognitive parameter),
 * free from playful hints or XP multipliers, for clean cross-domain measurement.
 */
export function buildAssessmentQuestions(params: {
  seed: number;
  language: AppLanguage;
  difficulty?: number;
}): { questions: QuestionItem[]; beatLabels: string[] } {
  const { seed, language, difficulty = 2 } = params;
  const lvl = Math.max(1, Math.min(5, difficulty));
  const questions: QuestionItem[] = [];
  const beatLabels: string[] = [];

  MINDVERSE_WORLDS.forEach((world, idx) => {
    const itemSeed = seed + (idx + 1) * 733;
    let item: QuestionItem;
    switch (world.worldId) {
      case 'C01':
        item = generateDominoSequence(itemSeed, lvl, language);
        break;
      case 'C02':
        item = generateFeatureMatch(itemSeed, lvl, language);
        break;
      case 'C03':
        item = generateNumberMatrix(itemSeed, lvl, language);
        break;
      case 'C04':
        item = generateSymbolAlgebra(itemSeed, lvl, language);
        break;
      case 'C05':
        item = generateMatrix(itemSeed, lvl, language);
        break;
      case 'C06':
        item = generateCubeNet(itemSeed, lvl, language);
        break;
      case 'C07':
        item = generateDigitSpan(itemSeed, lvl, language);
        break;
      case 'C08':
        item = generateStroopSprintQuestion(lvl, itemSeed, 'processing_speed', 'Processing Speed', 'color_conflict');
        break;
      case 'C09':
        item = generateChimpTest(itemSeed, lvl, language);
        break;
      case 'C10':
        item = generateThemedPathTrace(itemSeed, lvl, language, 'C10', 'Route Planning');
        break;
      case 'C11':
        item = generateMemoryGrid(itemSeed, lvl, language);
        break;
      case 'C12':
      default:
        item = generateRuleSwitchQuestion(lvl, itemSeed, 'creativity', 'Cognitive Flexibility');
        break;
    }
    questions.push({
      ...item,
      id: `assess_${world.worldId}_${seed}_${idx}`,
      gameName: world.parameterName,
    });
    beatLabels.push(world.parameterName);
  });

  return { questions, beatLabels };
}

/**
 * Personalized 3-Minute Daily Workout Builder (6 curated interactive games):
 * 1) Gentle Warm-Up, 2-3) Learner's Weakest Skill Boosters,
 * 4) Processing Speed Sprint, 5) Spatial Challenge, 6) Cognitive Flexibility Finale.
 */
export function buildDailyWorkoutQuestions(params: {
  seed: number;
  ageMode: AgeModeId;
  language: AppLanguage;
  areaProgress: Record<CognitiveAreaId, AreaProgress>;
  weakestArea: CognitiveAreaId;
  worldId?: string;
  activeDays?: number;
}): { questions: QuestionItem[]; beatLabels: string[] } {
  const { seed, ageMode, language, areaProgress, weakestArea, worldId = 'C01', activeDays } = params;
  const rng = new SeededRng(seed);
  const dayCap = resolveActiveDayDifficultyCap(activeDays);

  const weakestRating = areaProgress[weakestArea]?.rating ?? 840;
  const rawBaseLvl = weakestRating >= 1120 ? 3 : weakestRating >= 940 ? 2 : 1;
  const baseLvl = Math.min(dayCap, rawBaseLvl);
  const finaleLvl = Math.min(dayCap, Math.min(5, baseLvl + (dayCap >= 3 ? 1 : 0)));

  // 1) Warm-Up + 2-3) Weakest Skill Boosters via adaptive session generator
  const core = buildSessionQuestions({
    count: 3,
    seed: seed + 17,
    ageMode,
    language,
    focusArea: weakestArea,
    difficulty: baseLvl,
    worldId,
    areaProgress,
    activeDays,
  });

  // 4) Speed Sprint
  const speedItem =
    rng.nextIntBound(2) === 0
      ? generateFlankerArrows(seed + 311 + rng.nextIntBound(500), baseLvl, language)
      : generateStroopSprintQuestion(
          baseLvl,
          seed + 311 + rng.nextIntBound(500),
          'processing_speed',
          'Focus Sprint',
          rng.nextIntBound(2) === 0 ? 'color_conflict' : 'number_duel'
        );

  // 5) Spatial Challenge
  const spatialPick = rng.nextIntBound(4);
  const spatialItem =
    spatialPick === 0
      ? generatePaperFold(seed + 521, baseLvl, language)
      : spatialPick === 1
        ? generateWaterLevel(seed + 521, baseLvl, language)
        : spatialPick === 2
          ? generateGearTrain(seed + 521, baseLvl, language)
          : generateRotation(seed + 521, baseLvl, language);

  // 6) Planning / Flexibility Finale (capped safely by dayCap during Days 1–25)
  const finalePick = rng.nextIntBound(3);
  const finaleItem =
    finalePick === 0
      ? generateTowerOfLondon(seed + 809 + rng.nextIntBound(500), finaleLvl, language)
      : finalePick === 1
        ? generateTrailMaking(seed + 809 + rng.nextIntBound(500), finaleLvl, language)
        : generateRuleSwitchQuestion(
            finaleLvl,
            seed + 809 + rng.nextIntBound(500),
            'creativity',
            'Rule Shift Finale'
          );

  const rawQuestions: QuestionItem[] = [
    ...core.questions,
    speedItem,
    { ...spatialItem, gameName: spatialItem.gameName ?? 'Spatial Rotation' },
    finaleItem,
  ];

  const questions = rawQuestions.map((q, idx) => ({
    ...q,
    id: `workout_${seed}_${idx}`,
  }));

  const beatLabels = [
    'Warm-Up',
    'Skill Focus 1',
    'Skill Focus 2',
    'Speed Sprint',
    'Spatial Spark',
    'Flex Finale',
  ];

  return { questions, beatLabels };
}

