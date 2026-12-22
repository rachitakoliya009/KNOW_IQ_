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
  let randBits = Math.floor(Math.random() * 0x7fffffff);
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      randBits = buf[0] & 0x7fffffff;
    }
  } catch {
    // Fallback to Math.random bits
  }
  const timeBits = Date.now() & 0xfffff;
  const mixed = (randBits ^ (timeBits * 2654435761) ^ (_sessionSeedCounter * 7919)) >>> 0;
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

// All MCQ items use 5 creative options (A-E)
export const WRITTEN_ITEMS: QuestionItem[] = [
  mcq('v_1', 'verbal', 1, "Which word means almost the SAME as 'brief'?", ['Short', 'Heavy', 'Loud', 'Bright', 'Slow'], 0,
    ["'Brief' describes something lasting a short amount of time."],
    ["Think of a 'brief' meeting.", 'Is it about size, sound, or duration?'], 'everyday'),
  mcq('v_2', 'verbal', 1, "Which word is the OPPOSITE of 'scarce'?", ['Plentiful', 'Tiny', 'Distant', 'Silent', 'Fragile'], 0,
    ["'Scarce' means rare; 'plentiful' means abundant."],
    ['If water is scarce in a desert, there is very little of it.', "Look for a word meaning 'plenty'."]),
  mcq('v_3', 'verbal', 2, "Creative link: How are a 'lantern' and a 'compass' allies on a dark hike?", ['Both help you navigate safely', 'Both float on oceans', 'Both measure wind speed', 'Both run on gears', 'Both cool your water'], 0,
    ['A lantern illuminates the path and a compass points true direction.'],
    ['Think about what both help a traveler do at night.', 'Focus on finding the way safely.']),
  mcq('v_4', 'verbal', 2, "Train announcement: 'Boarding will commence shortly.' What does 'commence' mean?", ['Begin', 'Cancel', 'Finish', 'Delay', 'Switch'], 0,
    ["'Commence' means to start or begin."],
    ["Travel announcements use formal verbs for 'start'.", 'Will passengers get on soon, or leave?'], 'travel'),
  mcq('v_5', 'verbal', 3, "Creative analogy: 'Seed' is to 'Forest' as 'Spark' is to ___.", ['Wildfire', 'Cloud', 'Pebble', 'Shadow', 'Anchor'], 0,
    ['One tiny seed grows into a forest; one spark can ignite a wildfire.'],
    ['Look for a huge outcome started by something small.', 'What grows rapidly from a spark?']),
  mcq('v_6', 'verbal', 3, "Lateral puzzle: A word has 6 letters; take away 1 letter and 12 remain. Which word?", ['Dozens', 'Eleven', 'Seconds', 'Castle', 'Planet'], 0,
    ["'Dozens' has 6 letters — remove 's' and you get 'dozen' (12)!"],
    ['Think of another word for the number 12.', 'Try removing the final letter of each choice.'], 'problem_solving'),
  mcq('v_7', 'verbal', 4, "Creative riddle: What has keys that open no locks, space without rooms, and lets you enter without walking in?", ['A Keyboard', 'A Piano Bench', 'A Passport', 'A Compass', 'A Suitcase'], 0,
    ['A computer keyboard has physical keys, a Spacebar, and an Enter key!'],
    ['Look at the words: keys, space, and enter.', 'Think about what you type on every day.'], 'problem_solving'),
  mcq('v_8', 'verbal', 4, "Which pair shares the closest creative relationship to 'Anchor : Ship'?", ['Brake : Bicycle', 'Pillow : Curtain', 'Spoon : Envelope', 'Brush : Ladder', 'Cloud : Mountain'], 0,
    ['An anchor stops a ship from drifting; a brake stops a bicycle in motion.'],
    ['Ask what job an anchor does for a ship.', 'Look for another device that stops movement.']),
  mcq('k_1', 'crystallized', 1, 'Which planet in our Solar System spins on its side like a rolling barrel?', ['Uranus', 'Mercury', 'Mars', 'Jupiter', 'Venus'], 0,
    ['Uranus has an extreme axial tilt of ~98°, making it appear to roll on its side.'],
    ['It is an ice giant beyond Saturn.', 'Starts with the letter U.'], 'observation'),
  mcq('k_2', 'crystallized', 2, 'Facing East on a compass, you turn 90° right, then 180° around. Which direction now?', ['North', 'South', 'West', 'East', 'Northeast'], 0,
    ['East + 90° right = South; turning 180° around from South faces North!'],
    ['Step 1: East turned 90° right is South.', 'Step 2: Opposite of South is North.'], 'travel'),
  mcq('k_3', 'crystallized', 2, 'In cybersecurity, why is two-factor login (password + phone code) far stronger?', ['An attacker needs two independent proofs', 'It compresses the internet speed', 'It deletes browser cookies', 'It replaces Wi-Fi signals', 'It locks screen brightness'], 0,
    ['Even if someone guesses your password, they still lack your second device factor.'],
    ['Think about needing both a key and a PIN.', 'Two independent locks protect better than one.']),
  mcq('k_4', 'crystallized', 3, 'Why does a metal spoon feel colder than a wooden spoon in the exact same kitchen?', ['Metal conducts heat away from your hand faster', 'Metal creates cold air inside', 'Wood generates warmth', 'Metal absorbs light rays', 'Wood is heavier per inch'], 0,
    ['Both sit at room temperature, but metal pulls heat out of your skin rapidly.'],
    ['Are both spoons actually at room temperature?', 'Think about heat conduction.']),
  mcq('k_5', 'crystallized', 4, 'How does your heart beat ~100,000 times a day without you thinking about it?', ['Natural electrical pacemaker cells', 'Manual lung pressure', 'Gravity pulling blood down', 'Knee reflex signals', 'Stomach muscle waves'], 0,
    ['The heart’s sinoatrial (SA) node acts as a built-in natural pacemaker.'],
    ['Think of a tiny electrical clock inside the right atrium.', 'It works automatically inside the heart itself.'], 'observation'),
  mcq('l_1', 'logic', 1, 'Which item is the ODD ONE OUT?', ['Bicycle', 'Apple', 'Mango', 'Banana', 'Orange'], 0,
    ['Apple, mango, banana, and orange are fruits; a bicycle is a vehicle.'],
    ['Four items are edible fruits.', 'Which one has wheels?'], undefined, 'ODD_ONE_OUT'),
  mcq('l_2', 'logic', 1, 'Creative deduction: A rooster lays an egg on the peak of a pointed barn roof. Which side does it roll?', ['Roosters do not lay eggs', 'Left side', 'Right side', 'Straight down the chimney', 'Wind blows it north'], 0,
    ['Only hens lay eggs — roosters never lay eggs!'],
    ['Read the bird name very carefully before doing roof physics!', 'Can a rooster lay an egg?'], 'problem_solving'),
  mcq('l_3', 'logic', 2, 'Maya is taller than Riya. Riya is taller than Sam. Kabir is taller than Maya. Who is SECOND shortest?', ['Riya', 'Sam', 'Maya', 'Kabir', 'Cannot tell'], 0,
    ['Order tallest to shortest: Kabir > Maya > Riya > Sam. Second shortest is Riya.'],
    ['Rank all four names from tallest to shortest.', 'Sam is shortest; who stands right above Sam?']),
  mcq('l_4', 'logic', 3, 'Creative logic: If 5 machines take 5 minutes to make 5 gadgets, how long do 100 machines take for 100 gadgets?', ['5 minutes', '100 minutes', '1 minute', '20 minutes', '500 minutes'], 0,
    ['Each machine makes 1 gadget in 5 minutes — working in parallel, 100 machines make 100 gadgets in 5 minutes!'],
    ['How long does ONE machine take to make ONE gadget?', 'All 100 machines run at the exact same time.'], 'problem_solving'),
  mcq('l_5', 'logic', 4, "Three boxes are wrongly labelled 'Apples', 'Oranges', and 'Mixed'. You pick an apple from 'Mixed'. What is inside 'Oranges'?", ['Mixed', 'Apples', 'Oranges', 'Empty', 'Pears'], 0,
    ["Since 'Mixed' is wrong and gave an apple, it has only Apples. 'Oranges' cannot have Oranges or Apples, so it is Mixed."],
    ['Remember every single label is wrong.', "If 'Mixed' only has Apples, what remains for 'Oranges'?"], 'problem_solving'),
  mcq('l_6', 'logic', 5, 'Creative cipher: If BRAIN is coded as CSBJO, how is LOGIC written?', ['MPHJD', 'KNFHB', 'MPHID', 'NQJKE', 'LPHJD'], 0,
    ['Each letter shifts +1 forward in the alphabet: L→M, O→P, G→H, I→J, C→D.'],
    ['Compare B→C, R→S, A→B.', 'Move every letter in LOGIC one step forward.']),
  // Creativity & Mind-Storming (Level 1 to Level 5)
  mcq('cr_1', 'creativity', 1, 'Mind-Storming: A man walks out in heavy rain without an umbrella or hat, yet not a single hair on his head gets wet. Why?', ['He is completely bald', 'He ran faster than rain', 'Raindrops missed him', 'He walked backwards', 'He wore sunglasses'], 0,
    ['If he has zero hair on his head, no hair can get wet!'],
    ['Read "not a single hair" very literally.', 'Think about who has no hair to get wet.'], 'problem_solving'),
  mcq('cr_2', 'creativity', 2, 'Alternative Uses: You are locked in a sunny cabin with only a shiny metal spoon and a mirror. Which clever combination helps signal a rescue plane?', ['Bounce sunlight off the mirror', 'Tap the wooden door softly', 'Bury the spoon in sand', 'Hide under the table', 'Draw on the wall'], 0,
    ['A mirror acts as a heliograph, reflecting concentrated sunlight beams visible for kilometers!'],
    ['Planes high in the sky spot bright flashes of light.', 'Which object redirects sunbeams sharply?'], 'problem_solving'),
  mcq('cr_3', 'creativity', 3, 'Lateral Riddle: Two fathers and two sons go fishing. Each catches one fish, yet the total is only 3 fish. How is that possible?', ['There are only 3 people: grandfather, father, son', 'One fish jumped back in', 'They shared one fishing rod', 'A pelican ate the fourth fish', 'They counted backwards'], 0,
    ['The middle person is simultaneously a son (to the grandfather) and a father (to his own son)!'],
    ['One person can hold two roles in a family.', 'Count three generations instead of four separate people.'], 'problem_solving'),
  mcq('cr_4', 'creativity', 4, 'Lateral Thinking: How can you drop a raw egg 1 meter onto a hard concrete floor without cracking its shell?', ['Drop it from 2 meters — the first 1 meter falls cleanly in mid-air', 'Freeze it inside solid butter', 'Coat it with chalk dust', 'Wait until midnight', 'Drop it sideways slowly'], 0,
    ['Dropping from 2 meters means it travels through the first 1 meter without hitting the concrete yet!'],
    ['Think carefully about when the egg actually touches the floor.', 'Does a 1-meter drop imply landing at 1 meter?'], 'problem_solving'),
  mcq('cr_5', 'creativity', 5, 'Divergent Synthesis: A hospital pharmacy needs zero electricity during a blackout to keep vaccines cool. Which design principle works best?', ['Evaporative clay-pot cooling + insulated shade', 'Shining bright LED spotlights', 'Running fans without batteries', 'Sealing pots inside black metal', 'Stirring water rapidly'], 0,
    ['Pot-in-pot evaporative cooling (zeer pot) uses water evaporation and porous clay to drop internal temperature naturally without power!'],
    ['Remember how sweating cools human skin.', 'Evaporation absorbs heat from the inner chamber.'], 'problem_solving'),
  // Family Relations & Kinship Logic (Level 1 to Level 5)
  mcq('fam_1', 'family_relations', 1, 'Meera says, "Ravi is the brother of my mother." How is Ravi related to Meera?', ['Maternal Uncle', 'Cousin', 'Grandfather', 'Nephew', 'Brother-in-law'], 0,
    ['Your mother’s brother is your maternal uncle.'],
    ['Draw two levels: Mother’s generation and Meera’s generation.', 'What do we call a mother’s brother?'], 'everyday'),
  mcq('fam_2', 'family_relations', 2, 'Pointing to a boy, Asha says, "He is the only son of my grandfather’s only daughter." If Asha is female, how is she related to the boy?', ['Sister', 'Mother', 'Aunt', 'Cousin', 'Niece'], 0,
    ['Grandfather’s only daughter is Asha’s mother. Her only son is Asha’s brother — making Asha his sister!'],
    ['Identify who "grandfather’s only daughter" is first.', 'Asha and the boy share the same mother.'], 'everyday'),
  mcq('fam_3', 'family_relations', 3, 'Arjun and Rohan are brothers. Kavya is Arjun’s daughter. Priya is Rohan’s wife. How is Kavya related to Priya?', ['Niece', 'Daughter', 'Sister', 'Aunt', 'Granddaughter'], 0,
    ['Rohan is Kavya’s paternal uncle; therefore Rohan’s wife Priya is Kavya’s aunt, and Kavya is Priya’s niece.'],
    ['Trace Arjun → Kavya, then across to Rohan and Priya.', 'Your husband’s brother’s daughter is your...'], 'everyday'),
  mcq('fam_4', 'family_relations', 4, 'A family photo shows 1 grandmother, 1 grandfather, 2 mothers, 2 fathers, 4 children, and 3 grandchildren. What is the MINIMUM number of people in the photo?', ['7 people', '13 people', '10 people', '9 people', '5 people'], 0,
    ['2 grandparents + their son & daughter-in-law (or 2 parents) + 3 grandchildren = 7 people overlapping roles!'],
    ['Parents are also children of the grandparents!', 'Try fitting grandparents, 2 parents, and 3 kids together.'], 'problem_solving'),
  mcq('fam_5', 'family_relations', 5, 'In a family tree: P is the father of Q, Q is the sister of R, R is married to S, and T is S’s daughter. How is P related to T?', ['Maternal/Paternal Grandfather', 'Uncle', 'Father', 'Brother-in-law', 'Cousin'], 0,
    ['P is R’s father (since Q and R are siblings), and R is T’s parent — so P is T’s grandfather!'],
    ['Map Q and R as children of P first.', 'Next step one generation down from R to T.'], 'everyday'),
  // Social & Emotional Intelligence (Level 1 to Level 5)
  mcq('soc_1', 'social_iq', 1, 'During a group school project, Maya speaks quietly and keeps getting interrupted. What shows the highest social intelligence?', ['Pause the group and ask Maya to share her full idea', 'Speak louder so the meeting finishes fast', 'Ignore it and assign Maya typing only', 'Tell everyone to stop talking completely', 'Skip Maya’s section to save time'], 0,
    ['Actively creating space for quieter teammates surfaces better ideas and builds psychological safety.'],
    ['Think about how a strong leader helps every voice get heard.', 'Look for empathy combined with practical inclusion.'], 'everyday'),
  mcq('soc_2', 'social_iq', 2, 'A patient in a hospital clinic looks anxious while holding a complex form. What is the best first response?', ['Smile warmly, greet them by name, and offer to walk through it step-by-step', 'Hand them a longer rulebook to read', 'Say "Just fill every box quickly"', 'Look down at your clipboard without speaking', 'Tell them to ask someone outside'], 0,
    ['Warm eye contact, calm tone, and clear step-by-step help lower stress immediately.'],
    ['Anxious people process clear, calm steps much better than rush or silence.', 'Which option lowers stress and solves the form problem?'], 'everyday'),
  mcq('soc_3', 'social_iq', 3, 'Two teammates disagree sharply over a design choice. How do you guide them from argument to collaboration?', ['Ask each person what goal matters most to them and find shared criteria', 'Flip a coin immediately', 'Pick your closest friend’s side', 'Cancel the project feature altogether', 'Send a harsh group message'], 0,
    ['Shifting from personal positions ("my way") to shared goals ("speed & clarity") unlocks win-win solutions.'],
    ['Focus on underlying needs instead of taking sides.', 'Look for a unifying criterion both care about.'], 'planning'),
  mcq('soc_4', 'social_iq', 4, 'You accidentally give wrong directions to a visitor. Ten seconds later you realize the mistake. Best move?', ['Catch up politely, apologize directly, and give the right route', 'Stay quiet hoping they figure it out', 'Walk away faster so they do not see you', 'Blame the street signs loudly', 'Wait until tomorrow'], 0,
    ['Fast accountability fixes the mistake before they walk far and builds immediate trust.'],
    ['Ten seconds is plenty of time to fix it!', 'Honesty + swift action saves them time.'], 'travel'),
  mcq('soc_5', 'social_iq', 5, 'You notice a close colleague making repeated tiny errors this week when they are normally meticulous. Best supportive approach?', ['Check in privately with kindness and ask how they are doing', 'Announce every mistake in the team chat', 'Secretly redo their work without saying anything', 'Report them immediately without speaking to them', 'Joke loudly about their errors'], 0,
    ['Sudden drops in precision often signal stress or fatigue; a private, non-judgmental check-in helps both the person and the work.'],
    ['Protect their dignity first with a private conversation.', 'Curiosity beats criticism.'], 'planning'),
  // Extra General Knowledge (School, Hospital, Ocean, Space)
  mcq('k_6', 'crystallized', 1, 'Which organ pumps oxygenated blood through arteries to the entire human body?', ['The Heart', 'The Stomach', 'The Liver', 'The Kidney', 'The Spleen'], 0,
    ['The muscular heart drives blood through arteries and veins continuously.'],
    ['Feel the rhythmic beat on your chest.', 'Which organ works like a dual pump?'], 'observation'),
  mcq('k_7', 'crystallized', 2, 'In a school science lab, which instrument measures electric current in a circuit?', ['Ammeter', 'Barometer', 'Hygrometer', 'Anemometer', 'Periscope'], 0,
    ['Current is measured in amperes using an ammeter!'],
    ['Electric current unit = Ampere.', 'Barometer measures air pressure; anemometer measures wind.'], 'observation'),
  mcq('k_8', 'crystallized', 4, 'Why do deep-sea submarines use round, thick titanium spheres for crew cabins?', ['Spheres spread high water pressure evenly in all directions', 'Spheres spin faster through seaweed', 'Squares absorb too much moonlight', 'Titanium floats like cork', 'Round windows zoom in naturally'], 0,
    ['Curved spherical geometry has no weak corners, distributing crushing deep-ocean pressure uniformly.'],
    ['Think about why eggshells and arches resist heavy squeezing.', 'Corners concentrate stress; curves spread it.'], 'observation'),
];

export const KIDS_ITEMS: QuestionItem[] = [
  kidItem('kid_v1', 'verbal', 'Tap the happy sun!', ['☀️ Sun', '🌧️ Rain', '🌙 Moon', '❄️ Snow', '💨 Wind'], 0, 'The bright yellow sun shines in the sky!', 'Look for the bright yellow sunshine.'),
  kidItem('kid_f1', 'fluid', 'Pattern: 🍎 🍌 🍎 🍌 🍎 ?', ['🍌', '🍎', '🍇', '🍉', '🍓'], 0, 'Apple, banana, apple, banana — banana comes next!', 'Say apple, banana out loud.'),
  kidItem('kid_wm1', 'working_memory', 'Which animal came SECOND? 🐶 Dog, 🐱 Cat, 🐰 Bunny', ['🐱 Cat', '🐶 Dog', '🐰 Bunny', '🦊 Fox', '🐼 Panda'], 0, 'Dog was 1st, Cat was 2nd!', 'Count 1-2 from the left.'),
  kidItem('kid_sp1', 'processing_speed', 'Tap the group with ALL stars!', ['⭐ ⭐ ⭐', '⭐ 🌙 ⭐', '🌙 ☀️ ⭐', '☀️ ⭐ ☁️', '🌙 ⭐ 🌙'], 0, 'Three bright stars together!', 'Check that every picture is a star.'),
  kidItem('kid_vs1', 'visual_spatial', 'Which shape is a round circle?', ['⚪', '⬜', '🔺', '🔶', '⭐'], 0, 'A circle is smooth and round with no corners!', 'Look for a shape like a ball.'),
  kidItem('kid_q1', 'quantitative', 'Which basket has the MOST strawberries?', ['🍓🍓🍓🍓', '🍓🍓', '🍓', '🍓🍓🍓', '🍽️'], 0, '4 strawberries is the most!', 'Count each group slowly.'),
  kidItem('kid_c1', 'crystallized', 'Which animal lives in the ocean?', ['🐳 Whale', '🦁 Lion', '🦜 Parrot', '🐘 Elephant', '🐇 Rabbit'], 0, 'Whales swim happily in the deep sea!', 'Which one loves water?'),
  kidItem('kid_l1', 'logic', 'Which one does NOT belong with fruits? 🍌 🍇 🚗 🍎', ['🚗 Car', '🍌 Banana', '🍎 Apple', '🍇 Grapes', '🥭 Mango'], 0, 'Bananas, grapes, apples, and mangoes are foods; a car drives on roads!', 'Four are yummy foods.'),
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
    stem: 'एक डिब्बे में 6 लड्डू हैं। ऐसे 5 डिब्बों में कुल कितने लड्डू होंगे?',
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
    stem: 'पौधे दिन में प्रकाश संश्लेषण के दौरान मुख्य रूप से कौन-सी गैस छोड़ते हैं?',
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
  } = params;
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
        picked.push({
          ...shuffleMcqOptions(raw, itemSeed),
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
    | 'sentence_build';

  // Build world-tailored signature deck first so each cognitive world feels like its own game!
  const worldSignatureKinds: InteractiveKind[] = (() => {
    switch (worldId) {
      case 'C01':
        return ['logic_grid', 'path', 'sentence_build', 'group_sort'];
      case 'C02':
        return ['group_sort', 'logic_grid', 'rule_switch', 'balance'];
      case 'C03':
        return ['sentence_build', 'pairs', 'group_sort', 'logic_grid'];
      case 'C04':
        return ['balance', 'stroop_sprint', 'sequence', 'balance'];
      case 'C05':
        return ['matrix', 'rule_switch', 'rotation', 'group_sort'];
      case 'C06':
        return ['rotation', 'path', 'matrix', 'rotation'];
      case 'C07':
        return ['memory_grid', 'sequence', 'sentence_build', 'pairs'];
      case 'C08':
        return ['stroop_sprint', 'symbol_search', 'rule_switch', 'group_sort'];
      case 'C09':
        return ['matrix', 'rule_switch', 'memory_grid', 'symbol_search'];
      case 'C10':
        return ['balance', 'path', 'logic_grid', 'sentence_build'];
      case 'C11':
        return ['pairs', 'sentence_build', 'memory_grid', 'group_sort'];
      case 'C12':
        return ['rule_switch', 'stroop_sprint', 'path', 'logic_grid'];
      default:
        return [];
    }
  })();

  const allKinds: InteractiveKind[] = [
    'balance',
    'path',
    'logic_grid',
    'group_sort',
    'pairs',
    'matrix',
    'rotation',
    'memory_grid',
    'sequence',
    'symbol_search',
    'rule_switch',
    'stroop_sprint',
    'sentence_build',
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
        sentence_build: ['sentence_build'],
      };
      const match = mindWorld.games.find((g) => engineMap[kind].includes(g.engine));
      if (match) return match.name;
    }
    switch (kind) {
      case 'balance':
        return 'Equation Escape';
      case 'path':
        return 'Map Navigation';
      case 'logic_grid':
        return 'Mystery Investigation';
      case 'group_sort':
        return 'Data Detective';
      case 'pairs':
        return 'Synonym & Antonym Quest';
      case 'matrix':
        return 'Matrix Completion';
      case 'rotation':
        return 'Shape Rotation';
      case 'memory_grid':
        return 'Pattern Memory Grid';
      case 'sequence':
        return 'Sequence Master';
      case 'symbol_search':
        return 'Quick Symbol Match';
      case 'rule_switch':
        return 'Rule Switch Challenge';
      case 'stroop_sprint':
        return activeArea === 'quantitative' ? 'Mental Math Race' : 'Color Identification';
      case 'sentence_build':
        return activeArea === 'working_memory' ? 'Reverse Memory' : 'Sentence Reconstruction';
    }
  };

  const makeInteractiveBoard = (
    kind: InteractiveKind,
    itemSeed: number,
    lvl: number,
    activeArea: CognitiveAreaId
  ): QuestionItem => {
    const gName = gameNameForKind(kind, activeArea);
    switch (kind) {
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
      case 'sentence_build':
        return generateSentenceBuildQuestion(lvl, itemSeed, activeArea, gName);
      case 'symbol_search':
      default:
        return { ...generateSymbolSearch(itemSeed, lvl, language), gameName: gName };
    }
  };

  // Map focusArea to its signature tactile puzzle so unit focus shines through
  const focusPreferredKind = (area?: CognitiveAreaId): InteractiveKind | null => {
    switch (area) {
      case 'quantitative':
        return 'balance';
      case 'visual_spatial':
        return 'path';
      case 'logic':
        return 'logic_grid';
      case 'creativity':
        return 'rule_switch';
      case 'verbal':
        return 'sentence_build';
      case 'crystallized':
        return 'group_sort';
      case 'long_term':
        return 'pairs';
      case 'fluid':
        return 'matrix';
      case 'short_term':
        return 'memory_grid';
      case 'working_memory':
        return 'sentence_build';
      case 'processing_speed':
        return 'stroop_sprint';
      default:
        return null;
    }
  };

  const writtenPool = language === 'hi' ? [...HINDI_ITEMS, ...WRITTEN_ITEMS] : WRITTEN_ITEMS;
  let prevType: QuestionType | null = null;

  for (let i = 0; i < count; i++) {
    const itemSeed = seed + i * 313 + rng.nextIntBound(4093) + (worldId ? worldId.charCodeAt(1) * 17 : 0);
    const activeArea =
      focusArea ??
      genAreas[(Math.floor(i / 2) + rng.nextIntBound(genAreas.length)) % genAreas.length];
    const baseAdaptive = resolveAdaptiveLevel(activeArea, difficulty, areaProgress);

    let waveDelta = 0;
    if (i <= 1) waveDelta = -1;
    else if (i >= count - 2 && count >= 6) waveDelta = 1;
    const lvl = Math.max(1, Math.min(5, baseAdaptive + waveDelta));

    let candidate: QuestionItem | null = null;
    let beatLabel = 'Build';

    // 1. Guaranteed Spatial Studio Object Slot (named cleanly with zero "3D" label)
    if (spatialStudioSlots.has(i)) {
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
    // 2. Guaranteed World & Unit Creative Mind-Opener Slot
    else if (mindOpenerSlots.has(i)) {
      const openerName = mindWorld ? mindWorld.games[i % mindWorld.games.length].name : 'Lateral Challenge';
      candidate = {
        ...generateWorldMindOpener(itemSeed, lvl, language, worldId, unitTitle, avoidVariants),
        gameName: openerName,
      };
      beatLabel = i === count - 1 ? 'Mind Finale' : openerName;
    }
    // 3. Opening Warm-Up (Q0): Randomized between unit's signature board and world's signature deck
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
    // 4. Core alternating rhythm: ~70% Interactive Game Boards, ~30% Curated Focus Drills
    else {
      const preferInteractive =
        i % 3 !== 1 ||
        prevType === 'MULTIPLE_CHOICE' ||
        focusArea === 'visual_spatial' ||
        focusArea === 'short_term' ||
        focusArea === 'working_memory' ||
        focusArea === 'processing_speed' ||
        focusArea === 'fluid' ||
        focusArea === 'creativity';

      if (preferInteractive) {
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
            : trial.gameName ?? 'Skill Challenge';
      } else {
        if (
          focusArea &&
          (focusArea === 'family_relations' ||
            focusArea === 'social_iq' ||
            focusArea === 'verbal' ||
            focusArea === 'crystallized' ||
            focusArea === 'logic')
        ) {
          const freshWritten = writtenPool.filter(
            (w) => w.area === focusArea && !avoidVariants.has(w.variantGroup)
          );
          const fallbackWritten = writtenPool.filter(
            (w) => w.area === focusArea && !usedVariants.has(w.variantGroup)
          );
          const areaWritten = freshWritten.length > 0 ? freshWritten : fallbackWritten;
          if (areaWritten.length > 0) {
            const shuffledArea = rng.shuffled(areaWritten);
            const fallbackGame = mindWorld
              ? mindWorld.games[i % mindWorld.games.length].name
              : 'Word Detective';
            candidate = {
              ...shuffleMcqOptions(shuffledArea[0], itemSeed),
              gameName: fallbackGame,
            };
            if (candidate && unitTitle && !candidate.stem.includes(unitTitle)) {
              candidate = {
                ...candidate,
                stem: `[${unitTitle}] ${candidate.stem}`,
              };
            }
          }
        }

        if (!candidate && focusArea) {
          const gen = generateForArea(focusArea, itemSeed, lvl, language);
          if (gen) {
            candidate = {
              ...gen,
              gameName:
                gen.gameName ??
                (mindWorld ? mindWorld.games[i % mindWorld.games.length].name : 'Focus Challenge'),
            };
          }
        }

        if (!candidate) {
          const pickedKind = interactiveDeck[deckCursor % interactiveDeck.length];
          deckCursor += 1;
          candidate = makeInteractiveBoard(pickedKind, itemSeed, lvl, activeArea);
        }

        beatLabel =
          i === count - 1
            ? taskType === 'BOSS' || taskType === 'GUARDIAN'
              ? 'Boss Finale'
              : 'Finale'
            : candidate.gameName ?? 'Focus Challenge';
      }
    }

    const finalItem = candidate ?? {
      ...generateForArea('quantitative', itemSeed, lvl, language)!,
      gameName: 'Number Sequence Quest',
    };
    usedVariants.add(finalItem.variantGroup);
    avoidVariants.add(finalItem.variantGroup);
    prevType = finalItem.type;
    results.push({ ...finalItem, id: `${finalItem.id}_${seed}_${i}` });
    beatLabels.push(beatLabel);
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
        item = generateThemedLogicDeduction(itemSeed, lvl, language, 'C01', 'Standardized Deduction');
        break;
      case 'C02':
        item = generateThemedGroupSort(itemSeed, lvl, language, 'C02', 'Analytical Classification');
        break;
      case 'C03':
        item = generateSentenceBuildQuestion(lvl, itemSeed, 'verbal', 'Verbal Comprehension');
        break;
      case 'C04':
        item = generateThemedBalanceScale(itemSeed, lvl, language, 'C04', 'Numerical Balance');
        break;
      case 'C05':
        item = generateMatrix(itemSeed, lvl, language);
        break;
      case 'C06':
        item = generateRotation(itemSeed, lvl, language);
        break;
      case 'C07':
        item = generateSentenceBuildQuestion(lvl, itemSeed, 'working_memory', 'Working Memory Span');
        break;
      case 'C08':
        item = generateStroopSprintQuestion(lvl, itemSeed, 'processing_speed', 'Processing Speed', 'color_conflict');
        break;
      case 'C09':
        item = generateMemoryGrid(itemSeed, lvl, language);
        break;
      case 'C10':
        item = generateThemedPathTrace(itemSeed, lvl, language, 'C10', 'Route Planning');
        break;
      case 'C11':
        item = generateThemedPairs(itemSeed, lvl, language, 'C11', 'Associative Recall');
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
}): { questions: QuestionItem[]; beatLabels: string[] } {
  const { seed, ageMode, language, areaProgress, weakestArea, worldId = 'C01' } = params;
  const rng = new SeededRng(seed);

  const weakestRating = areaProgress[weakestArea]?.rating ?? 840;
  const baseLvl = weakestRating >= 1120 ? 3 : weakestRating >= 940 ? 2 : 1;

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
  });

  // 4) Speed Sprint
  const speedItem = generateStroopSprintQuestion(
    baseLvl,
    seed + 311 + rng.nextIntBound(500),
    'processing_speed',
    'Focus Sprint',
    rng.nextIntBound(2) === 0 ? 'color_conflict' : 'number_duel'
  );

  // 5) Spatial Challenge
  const spatialItem =
    rng.nextIntBound(2) === 0
      ? generateThemedPathTrace(seed + 521, baseLvl, language, worldId, 'Route Planner')
      : generateRotation(seed + 521, baseLvl, language);

  // 6) Cognitive Flexibility Finale
  const finaleItem = generateRuleSwitchQuestion(
    Math.min(5, baseLvl + 1),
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

