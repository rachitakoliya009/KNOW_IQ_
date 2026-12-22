import {
  AgeModeId,
  AppLanguage,
  CognitiveAreaId,
  QuestionItem,
} from '../types/knowiq';
import { levelDefaultRating } from './eloEngine';
import {
  generateBalanceScale,
  generateRoverPath,
} from './interactiveGenerators';
import {
  generate3DBlockCount,
  generate3DMemoryShelf,
  generate3DTopView,
} from './object3dGenerators';
import { SeededRng } from './seededRng';

const EXPLORER_PLUS: AgeModeId[] = ['explorer', 'teen', 'adult', 'classic', 'comfort'];

export interface WorldPuzzleTheme {
  worldId: string;
  label: string;
  navigatorName: string;
  scaleContext: string;
  blockObjectLabel: string;
  topViewContext: string;
  shelfContext: string;
  logicTheme: {
    title: string;
    rows: [string, string, string];
    cols: [string, string, string];
    verb: string;
  };
  pairsTheme: {
    name: string;
    pairs: [string, string][];
  };
  groupSorts: {
    area: CognitiveAreaId;
    level: number;
    groupTitle: string;
    hint: string;
    members: [string, string, string, string];
    decoys: [string, string, string, string];
  }[];
  mindOpeners: {
    id: string;
    area: CognitiveAreaId;
    level: number;
    stem: string;
    options: [string, string, string, string];
    correctIndex: number;
    hints: [string, string];
    explanationSteps: [string, string];
    nudge?: string;
    takeaway?: string;
  }[];
}

export const WORLD_PUZZLE_THEMES: Record<string, WorldPuzzleTheme> = {
  C01: {
    worldId: 'C01',
    label: 'Bright Schoolhouse',
    navigatorName: 'chalkboard bot',
    scaleContext: 'Classroom Brass Balance',
    blockObjectLabel: 'wooden classroom blocks',
    topViewContext: 'desk block blueprint',
    shelfContext: 'classroom curiosity shelf',
    logicTheme: {
      title: 'Study Club',
      rows: ['Aarav', 'Maya', 'Leo'],
      cols: ['Abacus', 'Globe', 'Prism'],
      verb: 'borrowed the',
    },
    pairsTheme: {
      name: 'Schoolhouse Connections',
      pairs: [
        ['Compass', 'Circles'],
        ['Dictionary', 'Meanings'],
        ['Protractor', 'Angles'],
        ['Atlas', 'Maps'],
        ['Metronome', 'Tempo'],
        ['Index', 'Pages'],
      ],
    },
    groupSorts: [
      {
        area: 'creativity',
        level: 1,
        groupTitle: 'Things that have "Pages" or "Leaves"',
        hint: 'Think of objects made of thin sheets or flat layers.',
        members: ['Notebook', 'Oak Tree', 'Atlas', 'Calendar'],
        decoys: ['Marble', 'Chalk', 'Bell', 'Eraser'],
      },
      {
        area: 'verbal',
        level: 2,
        groupTitle: 'Words that work after "BOOK___"',
        hint: 'Try saying "BOOK" right before each word.',
        members: ['Mark', 'Shelf', 'Worm', 'Case'],
        decoys: ['Lamp', 'Ring', 'Stone', 'Brush'],
      },
    ],
    mindOpeners: [
      {
        id: 'mo_c01_1',
        area: 'creativity',
        level: 1,
        stem: "A clock reads 3:15. What time shows in a mirror?",
        options: ['8:45', '9:15', '3:45', '9:45'],
        correctIndex: 0,
        hints: [
          'A vertical mirror flips left and right: 3 flips to 9, and 15 minutes past flips to 15 minutes before the hour.',
          'Subtract 3:15 from 12:00 to get the exact mirror reading!',
        ],
        explanationSteps: [
          'Mirror reflection around the 12–6 axis obeys Mirror Time = 12:00 − Real Time.',
          '12:00 − 3:15 = 8:45 (the hour hand sits just before 9, and the minute hand points to 9).',
        ],
        nudge: "Which side does 3 flip to in a mirror?",
        takeaway: "Mirror clock time always equals 12:00 minus the real time.",
      },
      {
        id: 'mo_c01_2',
        area: 'logic',
        level: 2,
        stem: "All labels lie. Pull white chalk from \"Mixed\". What’s inside?",
        options: [
          'Only White chalk',
          'Only Color chalk',
          'Both White and Color',
          'Impossible to know yet',
        ],
        correctIndex: 0,
        hints: [
          'Because EVERY label is wrong, the box labeled "Mixed" CANNOT be mixed!',
          'It must be solid — and you just saw a white piece come out of it.',
        ],
        explanationSteps: [
          'Since "Mixed" is guaranteed wrong, that box must contain only one kind of chalk.',
          'Drawing a single white piece proves it holds Only White chalk — which instantly solves the other two boxes too!',
        ],
        nudge: "If \"Mixed\" is wrong, can two colors be inside?",
        takeaway: "One sample from a mislabeled \"Mixed\" box reveals the truth.",
      },
      {
        id: 'mo_c01_3',
        area: 'quantitative',
        level: 3,
        stem: "Number pages 1 to 100. How many \"9\"s do you write?",
        options: ['20 times', '19 times', '11 times', '10 times'],
        correctIndex: 0,
        hints: [
          'Count the 9s in the ones place (9, 19, ..., 99) AND the 9s in the tens place (90–99).',
          'Remember that 99 uses the digit 9 TWICE!',
        ],
        explanationSteps: [
          'Ones place: 9, 19, 29, 39, 49, 59, 69, 79, 89, 99 → 10 times.',
          'Tens place: 90, 91, 92, 93, 94, 95, 96, 97, 98, 99 → 10 more times. Total = 20!',
        ],
        nudge: "Don’t forget the tens place from 90 to 99.",
        takeaway: "Ten 9s in the ones place plus ten in the tens make 20.",
      },
    ],
  },

  C02: {
    worldId: 'C02',
    label: 'Emerald Jungle',
    navigatorName: 'canopy glider drone',
    scaleContext: 'Jungle Seed & Stone Scale',
    blockObjectLabel: 'mossy temple blocks',
    topViewContext: 'canopy drone top-down scan',
    shelfContext: 'botanist field table',
    logicTheme: {
      title: 'Rainforest Scouts',
      rows: ['Kiran', 'Nola', 'Tariq'],
      cols: ['Toucan', 'Jaguar', 'Morpho'],
      verb: 'spotted the',
    },
    pairsTheme: {
      name: 'Jungle Ecology',
      pairs: [
        ['Pollen', 'Nectar'],
        ['Canopy', 'Sunlight'],
        ['Roots', 'Moisture'],
        ['Firefly', 'Biolight'],
        ['Bamboo', 'Shoots'],
        ['River', 'Estuary'],
      ],
    },
    groupSorts: [
      {
        area: 'crystallized',
        level: 1,
        groupTitle: 'Master Camouflage Animals',
        hint: 'Four creatures are famous for blending into leaves, bark, or sand.',
        members: ['Chameleon', 'Leaf Frog', 'Stick Bug', 'Octopus'],
        decoys: ['Flamingo', 'Peacock', 'Toucan', 'Zebra'],
      },
      {
        area: 'creativity',
        level: 2,
        groupTitle: 'Words shared by Trees and Humans',
        hint: 'Think of body parts or life words that both people and trees have!',
        members: ['Trunk', 'Limb', 'Crown', 'Ring'],
        decoys: ['Petal', 'Fossil', 'Pebble', 'Cloud'],
      },
    ],
    mindOpeners: [
      {
        id: 'mo_c02_1',
        area: 'quantitative',
        level: 1,
        stem: "A lily doubles daily, full on Day 20. When was it half?",
        options: ['Day 19', 'Day 10', 'Day 18', 'Day 15'],
        correctIndex: 0,
        hints: [
          'Do not divide 20 by 2! Think backwards by ONE single day.',
          'If it doubles every day, how big was it the day right before it became full?',
        ],
        explanationSteps: [
          'Exponential doubling surprises intuition: half the pond doubles into the whole pond in just 1 day.',
          'Therefore the pond was half-covered on Day 19 — right before Day 20!',
        ],
        nudge: "Think just one day backward from Day 20.",
        takeaway: "Doubling means half becomes full in a single day.",
      },
      {
        id: 'mo_c02_2',
        area: 'creativity',
        level: 2,
        stem: "Walk 1 km South, East, then North—back home! Where are you?",
        options: [
          'At the North Pole',
          'On the Equator',
          'At the South Pole',
          'On a mountain peak',
        ],
        correctIndex: 0,
        hints: [
          'Picture the globe from straight above: lines of longitude meet at a single point.',
          'Walking East moves along a circle of latitude around the pole!',
        ],
        explanationSteps: [
          'From the North Pole, going 1 km South moves along one meridian; going 1 km East traces an arc of equal distance from the pole.',
          'Turning North walks straight back to the North Pole — a curved triangle on a sphere!',
        ],
        nudge: "Where on Earth do all north-south lines meet?",
        takeaway: "On a sphere, straight paths form curved triangles around a pole.",
      },
      {
        id: 'mo_c02_3',
        area: 'logic',
        level: 3,
        stem: "Cross bridge in pairs (1, 2, 5, 10 min), one torch. Fastest?",
        options: ['17 minutes', '19 minutes', '18 minutes', '21 minutes'],
        correctIndex: 0,
        hints: [
          'Do NOT let the 1-minute hiker escort everyone! Pair the two slowest (5 & 10) together so you only pay 10 once.',
          'Step 1: 1 & 2 cross (2m), 1 returns (1m). Now send 5 & 10 across (10m), and 2 brings the torch back (2m)!',
        ],
        explanationSteps: [
          'Send 1+2 (2m) → 1 returns (1m) → send 5+10 together (10m) → 2 returns (2m) → send 1+2 (2m).',
          'Total = 2 + 1 + 10 + 2 + 2 = 17 minutes (beating the greedy 19-minute strategy!).',
        ],
        nudge: "What if 5 and 10 cross together instead of alone?",
        takeaway: "Pair the two slowest hikers so the 10-minute cost happens once.",
      },
    ],
  },

  C03: {
    worldId: 'C03',
    label: 'Medical Clinic',
    navigatorName: 'hospital delivery bot',
    scaleContext: 'Apothecary Dosage Scale',
    blockObjectLabel: 'sterile lab supply cubes',
    topViewContext: 'clinic ward floorplan',
    shelfContext: 'diagnostic instrument tray',
    logicTheme: {
      title: 'Clinic Rounds',
      rows: ['Dr. Rao', 'Dr. Chen', 'Dr. Silva'],
      cols: ['Cardio', 'Optics', 'Neuro'],
      verb: 'led the',
    },
    pairsTheme: {
      name: 'Body & Diagnostics',
      pairs: [
        ['Pulse', 'Artery'],
        ['Lens', 'Retina'],
        ['Alveoli', 'Oxygen'],
        ['Cochlea', 'Hearing'],
        ['Stethoscope', 'Heartbeat'],
        ['Platelet', 'Clotting'],
      ],
    },
    groupSorts: [
      {
        area: 'crystallized',
        level: 1,
        groupTitle: 'Vital Signs Checked in Triage',
        hint: 'Which 4 measurements tell doctors your immediate baseline health?',
        members: ['Pulse', 'Temperature', 'Blood Pressure', 'Breathing Rate'],
        decoys: ['Height', 'Hair Color', 'Shoe Size', 'Eye Shade'],
      },
      {
        area: 'social_iq',
        level: 2,
        groupTitle: 'Calm Empathy Actions in a Clinic',
        hint: 'Select 4 responses that genuinely lower a worried patient’s anxiety.',
        members: ['Listen First', 'Explain Step', 'Warm Tone', 'Check Comfort'],
        decoys: ['Rush Out', 'Use Jargon', 'Interrupt', 'Check Watch'],
      },
    ],
    mindOpeners: [
      {
        id: 'mo_c03_1',
        area: 'quantitative',
        level: 1,
        stem: "Take 3 pills, one every 30 minutes. Total time?",
        options: ['60 minutes', '90 minutes', '45 minutes', '120 minutes'],
        correctIndex: 0,
        hints: [
          'Count the GAPS between tablets, not the number of tablets!',
          'Tablet 1 at 0 min, Tablet 2 at 30 min, Tablet 3 at...?',
        ],
        explanationSteps: [
          'Classic fencepost insight: 3 events have only 2 intervals between them.',
          '0 min (1st) → 30 min (2nd) → 60 min (3rd). Only 60 minutes total!',
        ],
        nudge: "Count the gaps between pills, not the pills.",
        takeaway: "Three events only have two gaps between them.",
      },
      {
        id: 'mo_c03_2',
        area: 'logic',
        level: 2,
        stem: "8 vials, 1 heavier. Minimum balance weighings to find it?",
        options: ['2 weighings', '3 weighings', '4 weighings', '1 weighing'],
        correctIndex: 0,
        hints: [
          'Splitting into 2 groups (4 vs 4) takes 3 weighings — can you split into THREE groups instead?',
          'Weigh 3 vs 3 and leave 2 off the scale! Whichever group is heavier has at most 3 vials left.',
        ],
        explanationSteps: [
          'Weighing 1: Put 3 vs 3 (2 off-scale). The balance immediately narrows it to 3 vials (or the 2 off-scale).',
          'Weighing 2: Put 1 vs 1 from the heavy group — it reveals the exact heavy vial in just 2 weighings!',
        ],
        nudge: "What if you split into three groups instead of two?",
        takeaway: "Splitting into thirds narrows 8 items to 1 in just 2 weighings.",
      },
      {
        id: 'mo_c03_3',
        area: 'social_iq',
        level: 3,
        stem: "Speed vs warmth at clinic intake. Best win-win solution?",
        options: [
          'Fast digital check-in paired with a warm 60-second human greeting',
          'Cancel the change and keep the old slow queue forever',
          'Switch purely to kiosks so no one speaks during intake',
          'Let each shift invent its own separate rules every day',
        ],
        correctIndex: 0,
        hints: [
          'Look for an option that honors BOTH underlying needs: speed AND warmth.',
          'Automate paperwork, not human care!',
        ],
        explanationSteps: [
          'Great problem-solvers reframe "A vs B" conflicts into "How do we protect both values?"',
          'Speeding up forms frees staff to offer calm, unhurried human reassurance.',
        ],
        nudge: "Which choice speeds up forms without rushing people?",
        takeaway: "Automate routine paperwork so humans keep time for calm care.",
      },
    ],
  },

  C04: {
    worldId: 'C04',
    label: 'Ancient History',
    navigatorName: 'desert scarab cart',
    scaleContext: 'Silk Road Merchant Scale',
    blockObjectLabel: 'carved sandstone blocks',
    topViewContext: 'temple courtyard blueprint',
    shelfContext: 'museum artifact pedestal',
    logicTheme: {
      title: 'Royal Scribes',
      rows: ['Sera', 'Darius', 'Imhotep'],
      cols: ['Sundial', 'Papyrus', 'Astrolabe'],
      verb: 'crafted the',
    },
    pairsTheme: {
      name: 'Ancient Wonders & Tools',
      pairs: [
        ['Papyrus', 'Nile'],
        ['Sundial', 'Shadow'],
        ['Aqueduct', 'Water'],
        ['Compass', 'Silk Road'],
        ['Cuneiform', 'Clay'],
        ['Astrolabe', 'Stars'],
      ],
    },
    groupSorts: [
      {
        area: 'crystallized',
        level: 1,
        groupTitle: 'Ancient Timekeeping Devices',
        hint: 'How did civilizations measure hours before batteries or quartz?',
        members: ['Sundial', 'Hourglass', 'Water Clock', 'Candle Clock'],
        decoys: ['Chariot', 'Plow', 'Loom', 'Kiln'],
      },
      {
        area: 'creativity',
        level: 2,
        groupTitle: 'Things You Can "Read" Without Words',
        hint: 'Think of natural or silent clues that tell a story.',
        members: ['Tree Rings', 'Star Chart', 'Footprints', 'Sundial Shadow'],
        decoys: ['Blank Stone', 'Plain Sand', 'Quiet Wind', 'Darkness'],
      },
    ],
    mindOpeners: [
      {
        id: 'mo_c04_1',
        area: 'creativity',
        level: 1,
        stem: "A coin says \"45 B.C.\" How do you spot it’s fake?",
        options: [
          'People in 45 B.C. could not know their year was "Before Christ"',
          'Bronze had not been invented yet in 45 B.C.',
          'Coins were always square, never round',
          'Numbers were never stamped on metal',
        ],
        correctIndex: 0,
        hints: [
          'Think about the label "B.C." itself — when was that calendar system invented?',
          'Nobody living BEFORE an event counts down to it!',
        ],
        explanationSteps: [
          'The B.C./A.D. numbering system was created centuries later.',
          'A genuine ancient coin would never say "B.C." — spotting hidden assumptions is pure critical thinking!',
        ],
        nudge: "Did people back then know what year would come later?",
        takeaway: "Nobody counts backward toward a future event they haven’t seen.",
      },
      {
        id: 'mo_c04_2',
        area: 'quantitative',
        level: 2,
        stem: "With 4-min and 7-min hourglasses, can you time 9 minutes?",
        options: [
          'Yes — start both, flip 4m at 4m, flip 7m at 7m, then flip 4m again at 8m',
          'No — 9 is impossible with 4 and 7',
          'Yes — just run the 7m timer and estimate 2 extra minutes',
          'Yes — run the 4m timer twice and add 1 heartbeat',
        ],
        correctIndex: 0,
        hints: [
          'Track the leftover sand! At minute 7, how much sand is left in the 4-minute glass?',
          'At minute 7, 1 minute remains in the 4m glass. At minute 8, 1 minute has fallen in the 7m glass — flip the 7m glass for 1 more minute!',
        ],
        explanationSteps: [
          'Start 4 & 7 together → at 4m flip 4 → at 7m flip 7 (4m has 1m left) → at 8m flip 7 back (it ran 1m!).',
          'When that 1m drains, total elapsed time = 8 + 1 = 9 exact minutes!',
        ],
        nudge: "What leftover sand stays when the 4-min timer ends?",
        takeaway: "Overlapping timers let you capture exact leftover differences.",
      },
      {
        id: 'mo_c04_3',
        area: 'logic',
        level: 3,
        stem: "At solar noon up North, where does a shadow point?",
        options: ['Due North', 'Due South', 'Due East', 'Straight West'],
        correctIndex: 0,
        hints: [
          'At solar noon in the Northern Hemisphere, the sun sits in the southern sky.',
          'Shadows always fall on the exact OPPOSITE side of the sun!',
        ],
        explanationSteps: [
          'North of the Tropics, the midday sun is always south of overhead.',
          'Therefore its shadow stretches straight away from the sun — pointing Due North!',
        ],
        nudge: "In the Northern Hemisphere, which direction sits the noon sun?",
        takeaway: "A southern noon sun always casts shadows straight North.",
      },
    ],
  },

  C05: {
    worldId: 'C05',
    label: 'Human Brain & Bio',
    navigatorName: 'synapse impulse carrier',
    scaleContext: 'Bio-Lab Precision Balance',
    blockObjectLabel: 'molecular crystal blocks',
    topViewContext: 'microscope slide top view',
    shelfContext: 'neuroscience specimen shelf',
    logicTheme: {
      title: 'Bio Researchers',
      rows: ['Dr. Patel', 'Dr. Kim', 'Dr. Omar'],
      cols: ['Synapse', 'Helix', 'Enzyme'],
      verb: 'mapped the',
    },
    pairsTheme: {
      name: 'Brain & Cell Science',
      pairs: [
        ['Neuron', 'Impulse'],
        ['DNA', 'Double Helix'],
        ['Hippocampus', 'Memory'],
        ['Chloroplast', 'Photosynthesis'],
        ['Enzyme', 'Catalyst'],
        ['Cerebellum', 'Balance'],
      ],
    },
    groupSorts: [
      {
        area: 'crystallized',
        level: 1,
        groupTitle: 'Brain Superpower Habits',
        hint: 'Which 4 daily habits are proven to strengthen memory consolidation?',
        members: ['Deep Sleep', 'Active Recall', 'Brisk Walk', 'Spaced Practice'],
        decoys: ['All-Nighter', 'Endless Cram', 'Dehydration', 'Zero Breaks'],
      },
      {
        area: 'verbal',
        level: 2,
        groupTitle: 'Words with "CELL" or "BIO" Roots',
        hint: 'Look for 4 terms tied to living structures or genetics.',
        members: ['Genome', 'Mitosis', 'Membrane', 'Nucleus'],
        decoys: ['Granite', 'Piston', 'Copper', 'Quasar'],
      },
    ],
    mindOpeners: [
      {
        id: 'mo_c05_1',
        area: 'crystallized',
        level: 1,
        stem: "Why does teaching a puzzle beat silently rereading it?",
        options: [
          'Retrieval forces your brain to spot hidden gaps and rebuild the logic',
          'Speaking aloud increases the room oxygen by 50%',
          'Your ears store memories better than your brain',
          'Re-reading erases old neurons immediately',
        ],
        correctIndex: 0,
        hints: [
          'Compare passive recognition (reading) with active reconstruction (explaining).',
          'Known as the Feynman / Protégé Effect!',
        ],
        explanationSteps: [
          'Silently re-reading creates an "illusion of fluency" because the words look familiar.',
          'Teaching forces active retrieval — revealing exact weak links and strengthening synaptic pathways!',
        ],
        nudge: "What happens to hidden gaps when you explain aloud?",
        takeaway: "Explaining forces your brain to build connections instead of recognizing words.",
      },
      {
        id: 'mo_c05_2',
        area: 'quantitative',
        level: 2,
        stem: "Yeast doubles hourly. Start with 2 cells instead of 1—time saved?",
        options: [
          'Exactly 1 hour faster',
          'Twice as fast (half the time)',
          '2 hours faster',
          '4 hours faster',
        ],
        correctIndex: 0,
        hints: [
          'Starting with 1 cell, how many cells do you have after the VERY FIRST hour?',
          'Starting with 2 cells simply skips Hour 1!',
        ],
        explanationSteps: [
          'Starting with 1 cell produces 2 cells after 1 hour — which is the exact starting state of the second dish.',
          'So starting with 2 cells only saves ONE single hour, not half the total time!',
        ],
        nudge: "How long does 1 cell need to become 2?",
        takeaway: "Starting doubled only skips the very first doubling step: 1 hour.",
      },
      {
        id: 'mo_c05_3',
        area: 'creativity',
        level: 3,
        stem: "Stare at red, then white—you see cyan-green. Why?",
        options: [
          'Red-sensitive eye cones tire temporarily, so green+blue cones dominate',
          'The white wall reflects green paint hidden inside the plaster',
          'Your pupil permanently turns green in bright light',
          'Light bounces back out of your retina onto the wall',
        ],
        correctIndex: 0,
        hints: [
          'White light = Red + Green + Blue. What happens if your Red sensors get fatigued?',
          'When Red weakens, Green + Blue combine to form Cyan!',
        ],
        explanationSteps: [
          'Photoreceptor adaptation temporarily desensitizes red cones.',
          'Viewing white light then excites fresh green and blue cones more strongly — producing a vivid cyan afterimage!',
        ],
        nudge: "Which eye sensors get tired after staring at red?",
        takeaway: "Fatigued red cones briefly let opposite blue-green signals stand out.",
      },
    ],
  },

  C06: {
    worldId: 'C06',
    label: 'Physics & Motion',
    navigatorName: 'magnetic rail puck',
    scaleContext: 'Torque & Lever Balance',
    blockObjectLabel: 'brass & timber test weights',
    topViewContext: 'optics bench top plan',
    shelfContext: 'physics apparatus cabinet',
    logicTheme: {
      title: 'Optics Bench',
      rows: ['Nadia', 'Soren', 'Mei'],
      cols: ['Prism', 'Pendulum', 'Magnet'],
      verb: 'calibrated the',
    },
    pairsTheme: {
      name: 'Forces & Light',
      pairs: [
        ['Prism', 'Refraction'],
        ['Mirror', 'Reflection'],
        ['Lever', 'Fulcrum'],
        ['Magnet', 'Field'],
        ['Pendulum', 'Gravity'],
        ['Wave', 'Frequency'],
      ],
    },
    groupSorts: [
      {
        area: 'crystallized',
        level: 1,
        groupTitle: 'Classic Simple Machines',
        hint: 'Four fundamental mechanical devices that multiply force or change direction.',
        members: ['Lever', 'Pulley', 'Inclined Plane', 'Wedge'],
        decoys: ['Battery', 'Laser', 'Antenna', 'Microchip'],
      },
      {
        area: 'creativity',
        level: 2,
        groupTitle: 'Objects That Work by Spinning',
        hint: 'Which 4 devices rely on rotational inertia or angular motion?',
        members: ['Gyroscope', 'Turbine', 'Top', 'Flywheel'],
        decoys: ['Prism', 'Ruler', 'Thermometer', 'Sponge'],
      },
    ],
    mindOpeners: [
      {
        id: 'mo_c06_1',
        area: 'fluid',
        level: 1,
        stem: "5 gears in a row. Gear #1 turns clockwise. Gear #5?",
        options: ['Clockwise', 'Counter-clockwise', 'It jams completely', 'It stays still'],
        correctIndex: 0,
        hints: [
          'Every time two meshed gears touch, the direction flips! Track odd vs even gears.',
          '#1 CW → #2 CCW → #3 CW → #4 CCW → #5...?',
        ],
        explanationSteps: [
          'All odd-numbered gears in an open chain spin the SAME direction; even gears spin opposite.',
          'Since 5 is odd, Gear #5 spins Clockwise — and notice that a closed loop of 3 or 5 gears would lock solid!',
        ],
        nudge: "Count how the spin direction flips on every odd gear.",
        takeaway: "Odd-numbered gears in a chain always match the first gear’s turn.",
      },
      {
        id: 'mo_c06_2',
        area: 'creativity',
        level: 2,
        stem: "Hold a helium balloon on an accelerating train. Which way tilts?",
        options: [
          'FORWARD (toward the front of the train!)',
          'Backward (toward the rear)',
          'Straight down to the floor',
          'It never moves at all',
        ],
        correctIndex: 0,
        hints: [
          'Think about the AIR inside the train! Air is heavier than helium.',
          'When the train accelerates forward, dense air sloshes toward the back — pushing the lighter helium forward!',
        ],
        explanationSteps: [
          'Dense cabin air lags toward the back during forward acceleration, creating higher pressure at the rear.',
          'Just like bubbles rise against gravity, the light helium balloon is pushed FORWARD into the lower-pressure front!',
        ],
        nudge: "Which is heavier and lags behind—air or the balloon?",
        takeaway: "Dense air sloshes back, pushing the lighter balloon forward.",
      },
      {
        id: 'mo_c06_3',
        area: 'quantitative',
        level: 3,
        stem: "Drop steel and wood balls in a vacuum. Which lands first?",
        options: [
          'Both hit at the exact same instant',
          'The heavy steel ball hits much sooner',
          'The light wooden ball floats upward',
          'The wooden ball hits first because it is less dense',
        ],
        correctIndex: 0,
        hints: [
          'Without air resistance, Galileo proved gravitational acceleration does not depend on mass.',
          'Heavier mass gets more gravitational pull, AND has proportionally more inertia to move — they cancel!',
        ],
        explanationSteps: [
          'Force is F = m·g and acceleration is a = F/m = g — mass cancels out completely!',
          'In a vacuum, even a feather and a bowling ball fall side by side at the exact same rate.',
        ],
        nudge: "With zero air drag, what slows the lighter ball?",
        takeaway: "Without air resistance, gravity accelerates all objects equally.",
      },
    ],
  },

  C07: {
    worldId: 'C07',
    label: 'Computer Lab',
    navigatorName: 'programmable logic bot',
    scaleContext: 'Binary Bit-Weight Scale',
    blockObjectLabel: 'voxel data cubes',
    topViewContext: 'circuit board top layout',
    shelfContext: 'retro hardware workbench',
    logicTheme: {
      title: 'Algorithm Lab',
      rows: ['Ada', 'Alan', 'Grace'],
      cols: ['Binary', 'Compiler', 'Router'],
      verb: 'debugged the',
    },
    pairsTheme: {
      name: 'Computing Fundamentals',
      pairs: [
        ['Bit', '0 or 1'],
        ['Byte', '8 Bits'],
        ['Loop', 'Repeat'],
        ['Pixel', 'Screen Dot'],
        ['Cache', 'Fast Memory'],
        ['Queue', 'First-In First-Out'],
      ],
    },
    groupSorts: [
      {
        area: 'quantitative',
        level: 1,
        groupTitle: 'Exact Powers of 2 (Binary Milestones)',
        hint: 'Double repeatedly starting from 1: 1, 2, 4, 8, 16, 32, 64...',
        members: ['16', '32', '64', '128'],
        decoys: ['24', '48', '100', '96'],
      },
      {
        area: 'logic',
        level: 2,
        groupTitle: 'Core Boolean Logic Gates',
        hint: 'Four classic electronic gates that combine 1s and 0s.',
        members: ['AND', 'OR', 'XOR', 'NOT'],
        decoys: ['SUM', 'LOOP', 'FONT', 'TAB'],
      },
    ],
    mindOpeners: [
      {
        id: 'mo_c07_1',
        area: 'quantitative',
        level: 1,
        stem: "Guess 1–100 with Higher/Lower hints. Maximum smart guesses?",
        options: ['7 guesses', '50 guesses', '14 guesses', '25 guesses'],
        correctIndex: 0,
        hints: [
          'Each guess cuts the remaining possibilities in HALF (100 → 50 → 25 → 13...).',
          '2⁷ = 128, which is already bigger than 100!',
        ],
        explanationSteps: [
          'Always guessing the middle eliminates half the range every turn: 100 → 50 → 25 → 12 → 6 → 3 → 1.',
          'Just 7 guesses guarantee finding ANY number from 1 to 100!',
        ],
        nudge: "Each guess cuts the remaining range right in half.",
        takeaway: "Halving 100 seven times drops it below 1 every time.",
      },
      {
        id: 'mo_c07_2',
        area: 'logic',
        level: 2,
        stem: "Lamp: (A AND B) OR C. A=Off, B=On, C=On. Lamp state?",
        options: [
          'Yes — Override C alone satisfies the OR gate',
          'No — Switch A is OFF so nothing can turn it on',
          'Only if B turns OFF first',
          'It blinks forever',
        ],
        correctIndex: 0,
        hints: [
          'Evaluate the parentheses first: (OFF AND ON) = FALSE.',
          'Now evaluate: FALSE OR TRUE = ?',
        ],
        explanationSteps: [
          '(A AND B) is FALSE because A is OFF.',
          'But FALSE OR C (TRUE) evaluates to TRUE — so the lamp turns ON cleanly!',
        ],
        nudge: "Does OR need both sides true, or just one?",
        takeaway: "An OR override turns everything ON whenever C is true.",
      },
      {
        id: 'mo_c07_3',
        area: 'creativity',
        level: 3,
        stem: "3 switches outside, 1 bulb inside. Enter once. How know?",
        options: [
          'Turn Switch 1 ON for 5 minutes, turn it OFF, turn Switch 2 ON, then check light & warmth',
          'Turn all 3 switches ON and hope for the best',
          'Flip Switch 1 quickly 10 times before opening the door',
          'It is mathematically impossible in one visit',
        ],
        correctIndex: 0,
        hints: [
          'A light bulb gives you TWO signals, not just brightness! What else does a lit bulb produce?',
          'Heat! Lit = Switch 2, Off-but-Warm = Switch 1, Off-and-Cold = Switch 3!',
        ],
        explanationSteps: [
          'Thinking beyond binary "On/Off" reveals a second physical state: temperature!',
          'Lit → #2, Unlit & Warm → #1, Unlit & Cold → #3. Lateral thinking turns 2 states into 3!',
        ],
        nudge: "What else does a lit bulb give off besides light?",
        takeaway: "Checking both light and warmth turns one peek into three clues.",
      },
    ],
  },

  C08: {
    worldId: 'C08',
    label: 'Cyber Security',
    navigatorName: 'firewall patrol scanner',
    scaleContext: 'Vault Checksum Balance',
    blockObjectLabel: 'encrypted vault blocks',
    topViewContext: 'security grid top blueprint',
    shelfContext: 'cryptographer key rack',
    logicTheme: {
      title: 'Cipher Defense',
      rows: ['Zara', 'Vikram', 'Elena'],
      cols: ['Firewall', 'Passkey', 'Cipher'],
      verb: 'hardened the',
    },
    pairsTheme: {
      name: 'Cryptography & Trust',
      pairs: [
        ['Cipher', 'Scramble'],
        ['Firewall', 'Gatekeeper'],
        ['Hash', 'Fingerprint'],
        ['2FA', 'Second Lock'],
        ['Phishing', 'Fake Bait'],
        ['Backup', 'Safety Copy'],
      ],
    },
    groupSorts: [
      {
        area: 'logic',
        level: 1,
        groupTitle: 'Smart Cyber Hygiene Habits',
        hint: 'Pick the 4 habits that genuinely protect an account.',
        members: ['Unique Passphrase', '2FA Code', 'Verify URL', 'Software Update'],
        decoys: ['123456 Password', 'Public Sticky Note', 'Blind Link Click', 'Share OTP'],
      },
      {
        area: 'creativity',
        level: 2,
        groupTitle: 'Everyday Things That Act Like "Keys"',
        hint: 'Which 4 items unlock access by proving identity or matching a pattern?',
        members: ['Fingerprint', 'PIN Code', 'Voiceprint', 'QR Pass'],
        decoys: ['Envelope', 'Sticker', 'Poster', 'Notebook'],
      },
    ],
    mindOpeners: [
      {
        id: 'mo_c08_1',
        area: 'logic',
        level: 1,
        stem: "Caesar +1 turns a word into \"JOGP\". Original word?",
        options: ['INFO', 'JUMP', 'JOIN', 'ICON'],
        correctIndex: 0,
        hints: [
          'To decrypt a +1 forward shift, shift each letter BACKWARD by −1!',
          'J→I, O→N, G→F, P→O.',
        ],
        explanationSteps: [
          'Reverse the shift by stepping 1 letter backward in the alphabet.',
          'J(−1)=I, O(−1)=N, G(−1)=F, P(−1)=O → "INFO"!',
        ],
        nudge: "Shift each letter one step backward in the alphabet.",
        takeaway: "Reversing a shift cipher simply steps every letter back by the same key.",
      },
      {
        id: 'mo_c08_2',
        area: 'creativity',
        level: 2,
        stem: "Mail a locked diamond safely without ever mailing keys. How?",
        options: [
          'Alice locks box → Bob adds his lock & returns → Alice removes hers → Bob unlocks his',
          'Alice hides the key inside the locked box',
          'Alice leaves the box unlocked and writes "Do Not Open"',
          'They must meet in person; two padlocks cannot help',
        ],
        correctIndex: 0,
        hints: [
          'Two padlocks can sit on the SAME box latch at the same time!',
          'Think in 3 trips: Locked by A → Locked by A+B → Locked by B only!',
        ],
        explanationSteps: [
          'This famous 3-pass protocol inspired modern public-key cryptography!',
          'Neither key ever leaves its owner, yet the box stays locked during every single trip.',
        ],
        nudge: "Can the box carry two padlocks at the same time?",
        takeaway: "Double-locking lets each person add and remove only their own lock.",
      },
      {
        id: 'mo_c08_3',
        area: 'quantitative',
        level: 3,
        stem: "Why is a 4-word passphrase stronger than \"P@ssw0r1\"?",
        options: [
          'Length multiplies combinations exponentially far faster than a few symbols',
          'Computers cannot read hyphens at all',
          'Words with animals are immune to math',
          'Shorter passwords always expire in 24 hours',
        ],
        correctIndex: 0,
        hints: [
          'Compare total character length: 24 characters vs 8 characters!',
          'Every extra character multiplies guesses dramatically — and human brains remember 4 vivid words easily.',
        ],
        explanationSteps: [
          'Entropy grows exponentially with length: 4 random words from a 4,000-word list give ~48+ bits of entropy (>256 trillion combinations!).',
          'Predictable substitutions like "@" for "a" are among the very first patterns attackers test.',
        ],
        nudge: "Which grows faster—character length or tricky symbols?",
        takeaway: "Extra length multiplies possible guesses far more than swapped symbols.",
      },
    ],
  },

  C09: {
    worldId: 'C09',
    label: 'Deep Ocean Trench',
    navigatorName: 'abyssal mini-sub',
    scaleContext: 'Submarine Ballast Scale',
    blockObjectLabel: 'coral reef modules',
    topViewContext: 'sonar trench top map',
    shelfContext: 'marine station specimen rack',
    logicTheme: {
      title: 'Abyssal Crew',
      rows: ['Capt. Kai', 'Dr. Lin', 'Mate Hugo'],
      cols: ['Sonar', 'Submersible', 'Beacon'],
      verb: 'operated the',
    },
    pairsTheme: {
      name: 'Ocean Depths',
      pairs: [
        ['Sonar', 'Echo'],
        ['Tide', 'Moonlight'],
        ['Coral', 'Reef'],
        ['Current', 'Drift'],
        ['Mariana', 'Trench'],
        ['Kelp', 'Forest'],
      ],
    },
    groupSorts: [
      {
        area: 'crystallized',
        level: 1,
        groupTitle: 'Ocean Creatures That Produce Their Own Light',
        hint: 'Bioluminescence lights up the midnight zone!',
        members: ['Anglerfish', 'Crystal Jelly', 'Vampire Squid', 'Lanternfish'],
        decoys: ['Dolphin', 'Sea Turtle', 'Walrus', 'Pelican'],
      },
      {
        area: 'creativity',
        level: 2,
        groupTitle: 'Words Connected to Both Water & Money',
        hint: 'Listen for clever double meanings!',
        members: ['Current', 'Bank', 'Liquid', 'Float'],
        decoys: ['Pebble', 'Anchor', 'Coral', 'Mast'],
      },
    ],
    mindOpeners: [
      {
        id: 'mo_c09_1',
        area: 'quantitative',
        level: 1,
        stem: "6 ladder rungs show on a boat. Tide rises 2m. Now?",
        options: [
          'Still 6 rungs — the submarine rises WITH the tide!',
          '4 rungs',
          '2 rungs',
          '8 rungs',
        ],
        correctIndex: 0,
        hints: [
          'Wait — is the ladder bolted to the pier or attached to the floating hull?',
          'A floating vessel lifts right up alongside the rising water!',
        ],
        explanationSteps: [
          'Because the ladder hangs from the floating vessel, both ship and ladder rise smoothly with the tide.',
          'The water level relative to the hull stays identical — still 6 rungs!',
        ],
        nudge: "Does the boat stay anchored down, or rise with water?",
        takeaway: "A floating boat lifts its ladder right along with the tide.",
      },
      {
        id: 'mo_c09_2',
        area: 'fluid',
        level: 2,
        stem: "Sonar echo returns in 2s at 1,500 m/s. Reef distance?",
        options: ['1,500 meters', '3,000 meters', '750 meters', '6,000 meters'],
        correctIndex: 0,
        hints: [
          'Remember: an echo travels THERE and BACK (a round trip)!',
          '2 seconds round-trip = 1 second one-way.',
        ],
        explanationSteps: [
          'Total distance traveled by the sound wave is 2s × 1,500 m/s = 3,000 m.',
          'Divide by 2 for the one-way distance to the reef: 1,500 meters!',
        ],
        nudge: "Does the sound travel to the reef once or twice?",
        takeaway: "An echo covers a round trip, so distance is half the travel time.",
      },
      {
        id: 'mo_c09_3',
        area: 'creativity',
        level: 3,
        stem: "Drop an anchor from a pool boat. Water rises or falls?",
        options: [
          'It FALLS slightly!',
          'It rises sharply',
          'It stays at the exact same millimeter',
          'It overflows immediately',
        ],
        correctIndex: 0,
        hints: [
          'Floating objects displace their WEIGHT in water; sunk objects displace only their VOLUME.',
          'Steel is ~8× denser than water — which displaces more water: its weight or its small volume?',
        ],
        explanationSteps: [
          'Inside the boat, the heavy anchor pushed down a huge volume of water equal to its heavy WEIGHT.',
          'Sunk on the bottom, it only displaces its small physical VOLUME — so the water level actually DROPS!',
        ],
        nudge: "Does an anchor push more water floating or sunk?",
        takeaway: "Floating displaces its full weight; sunk displaces only its smaller volume.",
      },
    ],
  },

  C10: {
    worldId: 'C10',
    label: 'City Architecture',
    navigatorName: 'automated metro rail',
    scaleContext: 'Bridge Counterweight Scale',
    blockObjectLabel: 'architectural model blocks',
    topViewContext: 'skyline blueprint top view',
    shelfContext: 'architect drafting shelf',
    logicTheme: {
      title: 'Skyline Studio',
      rows: ['Arjun', 'Clara', 'Mateo'],
      cols: ['Suspension', 'Dome', 'Cantilever'],
      verb: 'engineered the',
    },
    pairsTheme: {
      name: 'Engineering & Landmarks',
      pairs: [
        ['Arch', 'Compression'],
        ['Cable', 'Tension'],
        ['Triangle', 'Rigid Truss'],
        ['Blueprint', 'Floorplan'],
        ['Atrium', 'Daylight'],
        ['Foundation', 'Bedrock'],
      ],
    },
    groupSorts: [
      {
        area: 'visual_spatial',
        level: 1,
        groupTitle: 'Shapes That Tile a Flat Floor With Zero Gaps',
        hint: 'Which 4 regular shapes pack cleanly edge-to-edge on a plaza?',
        members: ['Square', 'Hexagon', 'Equilateral Triangle', 'Rectangle'],
        decoys: ['Circle', 'Regular Pentagon', 'Octagon', 'Star'],
      },
      {
        area: 'creativity',
        level: 2,
        groupTitle: 'Parts Shared by Bridges & Music',
        hint: 'Look for 4 terms architects and musicians both love!',
        members: ['Bridge', 'Chord', 'Span', 'Scale'],
        decoys: ['Cement', 'Rivet', 'Pillar', 'Grout'],
      },
    ],
    mindOpeners: [
      {
        id: 'mo_c10_1',
        area: 'visual_spatial',
        level: 1,
        stem: "Why do bridges and cranes trust triangles over squares?",
        options: [
          'A triangle cannot collapse or lean without changing its side lengths',
          'Triangles use zero steel bolts',
          'Squares cannot hold any vertical weight at all',
          'Triangles are always lighter than air',
        ],
        correctIndex: 0,
        hints: [
          'Imagine pinning 4 popsicle sticks into a square vs 3 sticks into a triangle — push the side!',
          'The square skews into a diamond; the triangle locks rigid!',
        ],
        explanationSteps: [
          'With fixed side lengths, a triangle’s three angles are mathematically locked (SSS congruence).',
          'Adding one diagonal brace turns a wobbly square into two rock-solid triangles!',
        ],
        nudge: "Push a square’s corner vs a triangle’s corner—what happens?",
        takeaway: "Triangles can’t change angle without changing side lengths, so they stay rigid.",
      },
      {
        id: 'mo_c10_2',
        area: 'quantitative',
        level: 2,
        stem: "Elevator takes 12s from Floor 1 to 5. Floor 1 to 9?",
        options: ['24 seconds', '21.6 seconds', '27 seconds', '18 seconds'],
        correctIndex: 0,
        hints: [
          'Count the FLOORS CLIMBED, not the floor numbers! Floor 1 to Floor 5 is only 4 flights.',
          '4 flights = 12s → 3 seconds per flight. Floor 1 to Floor 9 = 8 flights!',
        ],
        explanationSteps: [
          'Floor 1 → 5 climbs 4 stories in 12 seconds (3 seconds per story).',
          'Floor 1 → 9 climbs 8 stories: 8 × 3 = 24 seconds (exactly double, not 9/5!).',
        ],
        nudge: "Count floor gaps climbed, not the floor numbers.",
        takeaway: "Floor 1 to 5 is 4 gaps; Floor 1 to 9 is 8 gaps (double the time).",
      },
      {
        id: 'mo_c10_3',
        area: 'creativity',
        level: 3,
        stem: "Why are street manhole covers almost always round?",
        options: [
          'A circle has constant width so the lid can NEVER fall down its own hole',
          'Round iron is 10× cheaper to melt',
          'Square metal rusts overnight',
          'Cars cannot drive over straight edges',
        ],
        correctIndex: 0,
        hints: [
          'Compare the diagonal of a square to its side length — could a tilted square slip through?',
          'A square’s diagonal is √2 (~1.41×) wider than its side, so a square lid can drop straight down!',
        ],
        explanationSteps: [
          'Every diameter of a circle is identical, so a round lid cannot slip diagonally into its smaller lip.',
          'Bonus engineering win: heavy round covers can also be rolled safely by one worker!',
        ],
        nudge: "Try turning a square lid sideways over its hole.",
        takeaway: "A circle has equal width every way, so the lid can’t fall in.",
      },
    ],
  },

  C11: {
    worldId: 'C11',
    label: 'Solar System Station',
    navigatorName: 'Mars terrain rover',
    scaleContext: 'Orbital Payload Scale',
    blockObjectLabel: 'lunar habitat modules',
    topViewContext: 'Mars rover crater overhead map',
    shelfContext: 'space station tool bay',
    logicTheme: {
      title: 'Helios Crew',
      rows: ['Cmdr. Nova', 'Pilot Ravi', 'Eng. Sofia'],
      cols: ['Mars', 'Europa', 'Saturn'],
      verb: 'charted',
    },
    pairsTheme: {
      name: 'Solar System Wonders',
      pairs: [
        ['Saturn', 'Ice Rings'],
        ['Mars', 'Red Dust'],
        ['Europa', 'Subsurface Ocean'],
        ['Mercury', 'Fastest Orbit'],
        ['Jupiter', 'Great Red Spot'],
        ['Comet', 'Solar Tail'],
      ],
    },
    groupSorts: [
      {
        area: 'crystallized',
        level: 1,
        groupTitle: 'Rocky Inner Planets of Our Solar System',
        hint: 'The 4 compact worlds orbiting closest to the Sun.',
        members: ['Mercury', 'Venus', 'Earth', 'Mars'],
        decoys: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'],
      },
      {
        area: 'creativity',
        level: 2,
        groupTitle: 'Things With "Rings" in Science & Life',
        hint: 'Which 4 things are known for circular bands or rings?',
        members: ['Saturn', 'Tree Trunk', 'Olympics', 'Boxing'],
        decoys: ['Comet', 'Pyramid', 'Glacier', 'Canyon'],
      },
    ],
    mindOpeners: [
      {
        id: 'mo_c11_1',
        area: 'crystallized',
        level: 1,
        stem: "Space station feels 90% gravity. Why do astronauts float?",
        options: [
          'They and the station are continuously free-falling AROUND Earth together',
          'Space has zero gravity everywhere past the clouds',
          'The station uses giant floor magnets to repel people',
          'Air inside the cabin pushes astronauts upward',
        ],
        correctIndex: 0,
        hints: [
          'Imagine being inside a falling elevator — both you and the floor fall at the same rate.',
          'Orbit means moving sideways so fast that as you fall, Earth curves away beneath you!',
        ],
        explanationSteps: [
          'Gravity holds the station in orbit at 28,000 km/h — it never disappears!',
          'Astronauts experience weightlessness because they and the cabin fall together in endless free-fall around the horizon.',
        ],
        nudge: "Are they sitting still above Earth, or falling around it?",
        takeaway: "Orbiting is continuous free-fall that keeps missing Earth’s curve.",
      },
      {
        id: 'mo_c11_2',
        area: 'quantitative',
        level: 2,
        stem: "Sunlight takes 8 min. Solar flare erupts now—when seen?",
        options: ['8 minutes later', 'Instantly (0 seconds)', '1 hour later', '24 hours later'],
        correctIndex: 0,
        hints: [
          'Even light has a cosmic speed limit (~300,000 km/s).',
          'Every time you look at the Sun or stars, you are looking back in time!',
        ],
        explanationSteps: [
          'Earth sits ~150 million km from the Sun, so photons need ~8 minutes and 20 seconds to cross the gap.',
          'Nothing — not even sight or radio alerts — can outrun light.',
        ],
        nudge: "Can news of the flare outrun its own light?",
        takeaway: "Nothing travels faster than light, so we always see the Sun 8 minutes late.",
      },
      {
        id: 'mo_c11_3',
        area: 'creativity',
        level: 3,
        stem: "Add 6.3m rope around Earth’s equator. Gap height all around?",
        options: [
          'About 1 full meter (high enough to crawl under!)',
          'Less than a human hair',
          '1 millimeter',
          'Zero — Earth is way too big to notice',
        ],
        correctIndex: 0,
        hints: [
          'Use Circumference C = 2πR! Notice that the change ΔR = ΔC / (2π) does NOT depend on Earth’s radius R at all!',
          '6.3 ÷ (2 × 3.14) ≈ 1.0 meter!',
        ],
        explanationSteps: [
          'One of math’s most mind-blowing truths: ΔR = ΔC / (2π) is identical for a basketball OR Planet Earth!',
          'Adding ~6.28 meters of rope lifts the entire ring a full 1 meter off the planet everywhere!',
        ],
        nudge: "Circumference grows by 2π times the height—Earth’s size cancels!",
        takeaway: "Adding 2π meters lifts ANY circle by 1 meter, no matter its size.",
      },
    ],
  },

  C12: {
    worldId: 'C12',
    label: 'Cosmos & Universe',
    navigatorName: 'starlight probe',
    scaleContext: 'Gravity Well Balance',
    blockObjectLabel: 'starlight crystal monoliths',
    topViewContext: 'observatory starfield plan',
    shelfContext: 'cosmic observatory vault',
    logicTheme: {
      title: 'Deep Space Array',
      rows: ['Dr. Vega', 'Dr. Orion', 'Dr. Lyra'],
      cols: ['Pulsar', 'Nebula', 'Quasar'],
      verb: 'imaged the',
    },
    pairsTheme: {
      name: 'Astrophysics & Cosmos',
      pairs: [
        ['Light-Year', 'Distance'],
        ['Pulsar', 'Spinning Star'],
        ['Nebula', 'Star Nursery'],
        ['Horizon', 'No Return'],
        ['Prism', 'Starlight Spectrum'],
        ['Galaxy', 'Billion Suns'],
      ],
    },
    groupSorts: [
      {
        area: 'crystallized',
        level: 1,
        groupTitle: 'Famous Night-Sky Constellations',
        hint: 'Four classic star patterns mapped by ancient and modern astronomers.',
        members: ['Orion', 'Cassiopeia', 'Ursa Major', 'Cygnus'],
        decoys: ['Europa', 'Andromeda', 'Halley', 'Titan'],
      },
      {
        area: 'creativity',
        level: 2,
        groupTitle: 'Cosmic Terms That Also Exist in Everyday Life',
        hint: 'Four space words you can also find in kitchens, music, or cities!',
        members: ['Orbit', 'Eclipse', 'Cluster', 'Horizon'],
        decoys: ['Parsec', 'Quasar', 'Redshift', 'Aphelion'],
      },
    ],
    mindOpeners: [
      {
        id: 'mo_c12_1',
        area: 'crystallized',
        level: 1,
        stem: "A photo of a galaxy 2M light-years away shows what?",
        options: [
          'The galaxy as it looked 2 million years AGO',
          'The galaxy as it looks this exact second',
          'A mirror reflection of our own Milky Way',
          'The galaxy 2 million years in the future',
        ],
        correctIndex: 0,
        hints: [
          'A light-year is the distance light travels in 1 full year.',
          'Those photons started their journey 2 million years ago!',
        ],
        explanationSteps: [
          'Telescopes are real-life time machines: looking deeper into space means looking further back in time.',
          'Light from Andromeda left ~2.5 million years ago before reaching your eyes tonight!',
        ],
        nudge: "How long ago did that light leave the galaxy?",
        takeaway: "Looking deep into space always means looking backward in time.",
      },
      {
        id: 'mo_c12_2',
        area: 'logic',
        level: 2,
        stem: "Can every star be hotter than another in 1,000 stars?",
        options: [
          'No — the coolest star in a finite set cannot be hotter than any other star',
          'Yes — if the stars form a circle',
          'Yes — as long as all temperatures are positive',
          'Only if there are an even number of stars',
        ],
        correctIndex: 0,
        hints: [
          'Try it with just 3 stars (cool, medium, hot). Which star breaks the claim?',
          'Every finite group of numbers ALWAYS has a minimum element!',
        ],
        explanationSteps: [
          'Testing a big claim on a tiny example (3 stars) is a classic mathematician’s superpower.',
          'The minimum-temperature star has no star strictly cooler than it — disproving the statement instantly!',
        ],
        nudge: "What about the very coolest star in the group?",
        takeaway: "In any finite set, the minimum element has nothing strictly below it.",
      },
      {
        id: 'mo_c12_3',
        area: 'creativity',
        level: 3,
        stem: "Fold 0.1 mm paper 42 times. Roughly how thick?",
        options: [
          'Tall enough to reach from Earth ALL THE WAY to the Moon!',
          'About the height of a classroom desk',
          'Roughly a 10-story apartment building',
          'About 4 meters tall',
        ],
        correctIndex: 0,
        hints: [
          'Every fold DOUBLES the thickness: 2¹⁰ ≈ 1,000, so 2⁴⁰ ≈ 1 TRILLION layers!',
          '4.4 trillion × 0.1 mm ≈ 440,000 km — farther than the Moon (384,400 km)!',
        ],
        explanationSteps: [
          '2⁴² = 4,398,046,511,104 layers. Multiplied by 0.1 mm ≈ 439,800 km!',
          'Human intuition expects linear growth, but exponential doubling crosses the Earth–Moon gap in just 42 steps!',
        ],
        nudge: "Doubling 42 times multiplies thickness by over 4 trillion.",
        takeaway: "Exponential growth turns tiny sheets into Moon-distance stacks fast.",
      },
    ],
  },
};

export function getWorldPuzzleTheme(worldId?: string): WorldPuzzleTheme {
  if (worldId && WORLD_PUZZLE_THEMES[worldId]) {
    return WORLD_PUZZLE_THEMES[worldId];
  }
  return WORLD_PUZZLE_THEMES.C01;
}

/**
 * 1. World-Themed Interactive 3D Real-World Object Puzzle
 * Rotates seamlessly across 3D Block Count, 3D Top-View Blueprint, and 3D Memory Shelf!
 */
export function generateThemed3DPuzzle(
  seed: number,
  level: number,
  language: AppLanguage,
  worldId?: string,
  _unitTitle?: string,
  modeOverride?: 'block_count' | 'top_view' | 'memory_shelf'
): QuestionItem {
  const theme = getWorldPuzzleTheme(worldId);
  const absSeed = Math.abs(seed);
  const mode =
    modeOverride ??
    (absSeed % 3 === 0 ? 'block_count' : absSeed % 3 === 1 ? 'top_view' : 'memory_shelf');

  if (mode === 'block_count') {
    const base = generate3DBlockCount(seed, level, language);
    return {
      ...base,
      stem: `Spin and count all blocks, including hidden ones.`,
      choiceReason: `Volume count · ${theme.label}`,
      socraticNudge: `Rotate once more—any blocks hidden behind the front stack?`,
      takeaway: `Check all four sides so hidden back-row cubes count too.`,
    };
  }
  if (mode === 'top_view') {
    const base = generate3DTopView(seed, level, language);
    return {
      ...base,
      stem: `Pick the matching top-down view.`,
      choiceReason: `Top-down view · ${theme.label}`,
      socraticNudge: `Count the outer silhouette from directly overhead.`,
      takeaway: `Top-down views flatten height into a clean footprint shape.`,
    };
  }
  const base = generate3DMemoryShelf(seed, level, language);
  return {
    ...base,
    stem: `Spot which object vanishes.`,
    choiceReason: `Object recall · ${theme.label}`,
      socraticNudge: `Scan left-to-right to spot the empty shelf spot.`,
      takeaway: `Grouping objects into pairs makes missing items pop out instantly.`,
  };
}

/**
 * 2. World-Themed Interactive 2D Balance Scale
 */
export function generateThemedBalanceScale(
  seed: number,
  level: number,
  language: AppLanguage,
  worldId?: string,
  _unitTitle?: string
): QuestionItem {
  const theme = getWorldPuzzleTheme(worldId);
  const base = generateBalanceScale(seed, level, language);
  return {
    ...base,
    stem: `Add chips until both sides balance.`,
    choiceReason: `Balance scale · ${theme.label}`,
      socraticNudge: `How much heavier is the left pan right now?`,
      takeaway: `Exact balance means adding the missing gap, not guessing chips.`,
  };
}

/**
 * 3. World-Themed Interactive 2D Spatial Navigator (Path Trace)
 */
export function generateThemedPathTrace(
  seed: number,
  level: number,
  language: AppLanguage,
  worldId?: string,
  _unitTitle?: string
): QuestionItem {
  const theme = getWorldPuzzleTheme(worldId);
  const base = generateRoverPath(seed, level, language);
  return {
    ...base,
    stem: `Follow the steps. Tap the landing tile.`,
    choiceReason: `Path trace · ${theme.label}`,
      socraticNudge: `Trace one arrow at a time from Start.`,
      takeaway: `Updating direction step by step avoids losing track on turns.`,
  };
}

/**
 * 4. World-Themed Interactive 2D 3×3 Logic Deduction Grid
 */
export function generateThemedLogicDeduction(
  seed: number,
  level: number,
  language: AppLanguage,
  worldId?: string,
  _unitTitle?: string
): QuestionItem {
  const theme = getWorldPuzzleTheme(worldId);
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const { title, rows, cols, verb } = theme.logicTheme;
  const perm = rng.shuffled([0, 1, 2]);
  const rOrder = rng.shuffled([0, 1, 2]);
  const [r0, r1, r2] = rOrder;
  const c0 = perm[r0];
  const c1 = perm[r1];
  const c2 = perm[r2];

  let clues: string[];
  let explainSteps: string[];
  if (lvl <= 2) {
    clues = rng.shuffled([
      `${rows[r0]} ${verb} ${cols[c0]}.`,
      `${rows[r1]} did NOT pick ${cols[c2]}.`,
      `${rows[r2]} did NOT pick ${cols[c0]} or ${cols[c1]}.`,
    ]);
    explainSteps = [
      `Direct clue locks ${rows[r0]} → ${cols[c0]}.`,
      `${rows[r1]} avoids ${cols[c2]} (and ${cols[c0]} is taken), so ${rows[r1]} → ${cols[c1]} and ${rows[r2]} → ${cols[c2]}.`,
    ];
  } else {
    clues = rng.shuffled([
      `${rows[r0]} never ${verb} ${cols[c1]}.`,
      `${rows[r0]} never ${verb} ${cols[c2]}.`,
      `${rows[r1]} never ${verb} ${cols[c2]}.`,
    ]);
    explainSteps = [
      `${rows[r0]} ruled out both ${cols[c1]} and ${cols[c2]}, forcing ${rows[r0]} → ${cols[c0]}.`,
      `With ${cols[c0]} taken and ${rows[r1]} ruling out ${cols[c2]}, ${rows[r1]} → ${cols[c1]} and ${rows[r2]} → ${cols[c2]}.`,
    ];
  }
  return {
    id: `gen_tlog_${theme.worldId}_${lvl}_${seed}`,
    area: 'logic',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'LOGIC_DEDUCTION',
    stem: `Place one ✓ per row and column.`,
    options: [],
    correctIndex: 0,
    openAnswer: perm.join(','),
    explanationSteps: explainSteps,
    hints: [
      `Spot who is eliminated from two choices first — that locks their exact match!`,
      `${rows[r0]} matches ${cols[c0]}. Cross out that column for everyone else.`,
    ],
    generatorName: 'themed_logic_deduction',
    generatorSeed: seed,
    variantGroup: `vg_tlog_${theme.worldId}_l${lvl}_${seed % 7}`,
    visualPayload: {
      kind: 'LogicDeduction',
      rowLabels: [...rows],
      colLabels: [...cols],
      clues,
      solutionRowToCol: perm,
    },
    choiceReason: `Logic grid · ${theme.label}`,
      socraticNudge: `Lock the clue that rules out two choices first.`,
      takeaway: `Every confirmed ✓ instantly clears its entire row and column.`,
  };
}

/**
 * 5. World-Themed Interactive 2D Secret Group Sort (4-of-8 Connections Board)
 */
export function generateThemedGroupSort(
  seed: number,
  level: number,
  language: AppLanguage,
  worldId?: string,
  _unitTitle?: string,
  excludeVariants?: Set<string>
): QuestionItem {
  const theme = getWorldPuzzleTheme(worldId);
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));

  const makeKey = (wId: string, title: string) =>
    `vg_tgrp_${wId}_${title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 20)}`;

  const localCandidates = theme.groupSorts.map((gs) => ({ worldId: theme.worldId, gs }));
  const freshLocal = localCandidates.filter(
    (c) => !excludeVariants?.has(makeKey(c.worldId, c.gs.groupTitle))
  );
  let pool = freshLocal;
  if (pool.length === 0) {
    const allCandidates = Object.values(WORLD_PUZZLE_THEMES).flatMap((t) =>
      t.groupSorts.map((gs) => ({ worldId: t.worldId, gs }))
    );
    const freshAll = allCandidates.filter(
      (c) => !excludeVariants?.has(makeKey(c.worldId, c.gs.groupTitle))
    );
    pool = freshAll.length > 0 ? freshAll : localCandidates;
  }
  const chosenEntry = rng.pick(rng.shuffled(pool));
  const picked = chosenEntry.gs;
  const pickedWorldId = chosenEntry.worldId;

  const combined = [
    ...picked.members.map((text) => ({ text, isMember: true })),
    ...picked.decoys.map((text) => ({ text, isMember: false })),
  ];
  const shuffled = rng.shuffled(combined);
  const tiles = shuffled.map((t) => t.text);
  const correctIndices = shuffled
    .map((t, idx) => (t.isMember ? idx : -1))
    .filter((idx) => idx >= 0);
  return {
    id: `gen_tgrp_${pickedWorldId}_${lvl}_${seed}`,
    area: picked.area,
    ageModes: EXPLORER_PLUS,
    difficultyLevel: Math.max(1, Math.min(5, Math.round((lvl + picked.level) / 2))),
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'GROUP_SORT',
    stem: `Pick 4 tiles sharing one hidden link.`,
    options: [],
    correctIndex: 0,
    openAnswer: correctIndices.join(','),
    explanationSteps: [
      `Secret Connection: ${picked.groupTitle}.`,
      `Matching 4 tiles: ${picked.members.join(' · ')}.`,
    ],
    hints: [
      picked.hint,
      `Starter clue: "${picked.members[0]}" is one of the 4 matching tiles!`,
    ],
    generatorName: 'themed_group_sort',
    generatorSeed: seed,
    variantGroup: `vg_tgrp_${pickedWorldId}_${picked.groupTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 20)}`,
    visualPayload: {
      kind: 'GroupSort',
      promptCategoryHint: picked.hint,
      groupTitle: picked.groupTitle,
      tiles,
      correctIndices,
      pickCount: 4,
    },
    choiceReason: `Hidden link · ${theme.label}`,
      socraticNudge: `Look beyond surface meaning—try wordplay or category.`,
      takeaway: `Strong groups connect all four tiles under one exact rule.`,
  };
}

/**
 * 6. World-Themed Interactive 2D Pairs Match Board
 */
export function generateThemedPairs(
  seed: number,
  level: number,
  language: AppLanguage,
  worldId?: string,
  _unitTitle?: string
): QuestionItem {
  const theme = getWorldPuzzleTheme(worldId);
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const pairCount = lvl >= 3 ? 4 : 3;
  const chosen = rng.shuffled(theme.pairsTheme.pairs).slice(0, pairCount);
  const leftItems = chosen.map((p) => p[0]);
  const rightItems = rng.shuffled(chosen.map((p) => p[1]));
  const correctPairs: Record<number, number> = {};
  chosen.forEach((pair, idx) => {
    correctPairs[idx] = rightItems.indexOf(pair[1]);
  });
  return {
    id: `gen_tpair_${theme.worldId}_${lvl}_${seed}`,
    area: 'long_term',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'PAIRS_MATCH',
    stem: `Tap matching pairs to link them.`,
    options: [],
    correctIndex: 0,
    openAnswer: Object.entries(correctPairs)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([k, v]) => `${k}:${v}`)
      .join(','),
    explanationSteps: chosen.map(([a, b]) => `${a} ↔ ${b}`),
    hints: [
      `Start with the pair you feel most sure about — matching it shrinks the remaining choices!`,
      `"${chosen[0][0]}" connects directly with "${chosen[0][1]}".`,
    ],
    generatorName: 'themed_pairs',
    generatorSeed: seed,
    variantGroup: `vg_tpair_${theme.worldId}_l${lvl}_${seed % 5}`,
    visualPayload: { kind: 'Pairs', leftItems, rightItems, correctPairs },
    choiceReason: `Pairs match · ${theme.label}`,
      socraticNudge: `Lock your most obvious pair first to shrink the rest.`,
      takeaway: `Matching sure pairs narrows the tricky choices automatically.`,
  };
}

/**
 * 7. World-Themed Creative "Think Differently" Mind-Opener Challenge
 * Shuffles option order deterministically so the correct answer is never stuck at A.
 */
export function generateWorldMindOpener(
  seed: number,
  level: number,
  language: AppLanguage,
  worldId?: string,
  _unitTitle?: string,
  excludeVariants?: Set<string>
): QuestionItem {
  const theme = getWorldPuzzleTheme(worldId);
  const rng = new SeededRng(seed);

  const localFresh = theme.mindOpeners.filter((m) => !excludeVariants?.has(`vg_${m.id}`));
  let pool = localFresh;
  if (pool.length === 0) {
    const crossWorldFresh = Object.values(WORLD_PUZZLE_THEMES)
      .flatMap((t) => t.mindOpeners)
      .filter((m) => !excludeVariants?.has(`vg_${m.id}`));
    pool =
      crossWorldFresh.length > 0
        ? crossWorldFresh
        : Object.values(WORLD_PUZZLE_THEMES).flatMap((t) => t.mindOpeners);
  }
  const picked = rng.pick(rng.shuffled(pool));

  const order = rng.shuffled([0, 1, 2, 3]);
  const shuffledOptions = order.map((idx) => picked.options[idx]);
  const newCorrectIdx = order.indexOf(picked.correctIndex);

  return {
    id: `${picked.id}_${seed}`,
    area: picked.area,
    ageModes: EXPLORER_PLUS,
    difficultyLevel: picked.level,
    itemRating: levelDefaultRating(picked.level),
    language,
    type: 'MULTIPLE_CHOICE',
    stem: picked.stem,
    options: shuffledOptions,
    correctIndex: newCorrectIdx,
    explanationSteps: [...picked.explanationSteps],
    socraticNudge: picked.nudge ?? picked.hints[0],
    takeaway: picked.takeaway ?? picked.explanationSteps[picked.explanationSteps.length - 1],
    hints: [...picked.hints],
    generatorName: 'world_mind_opener',
    generatorSeed: seed,
    variantGroup: `vg_${picked.id}`,
    choiceReason: `Creative mind-opening perspective shift in ${theme.label}`,
  };
}
