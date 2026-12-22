import { AppLanguage, QuestionItem } from '../types/knowiq';

type SimplePromptKey =
  | 'matrix'
  | 'numberSeries'
  | 'rotation'
  | 'memoryGrid'
  | 'workingMemory'
  | 'symbolSearch'
  | 'pairs'
  | 'arithmetic'
  | 'balance'
  | 'logic'
  | 'rover'
  | 'groupSort'
  | 'blockCount3d'
  | 'topView3d'
  | 'memoryShelf3d'
  | 'stroop'
  | 'ruleSwitch'
  | 'compare'
  | 'sentenceReverse';

interface SimplePromptPack {
  stems: Record<SimplePromptKey, string>;
  takeaways: Partial<Record<SimplePromptKey, string>>;
}

const EN_SIMPLE: SimplePromptPack = {
  stems: {
    matrix: 'Pick the missing piece in the 3×3 pattern.',
    numberSeries: 'Which number comes next?',
    rotation: 'Pick the same shape turned clockwise (not flipped).',
    memoryGrid: 'Remember the glowing squares. Tap the same ones.',
    workingMemory: 'Tap the numbers in the right order.',
    symbolSearch: 'Tap every matching symbol in the grid.',
    pairs: 'Match each item on the left with its pair.',
    arithmetic: 'Solve this quick math problem.',
    balance: 'Add weights to balance the scale.',
    logic: 'Use the clues to solve the grid.',
    rover: 'Plan the path from start to the goal.',
    groupSort: 'Sort each item into the right group.',
    blockCount3d: 'Turn the shape. Count all solid blocks.',
    topView3d: 'Pick the matching top-down view.',
    memoryShelf3d: 'Find which object disappeared.',
    stroop: 'Tap the INK color, not the word.',
    ruleSwitch: 'Follow the active rule to pick the answer.',
    compare: 'Pick the bigger or smaller value quickly.',
    sentenceReverse: 'Rebuild the sequence backwards.',
  },
  takeaways: {
    matrix: 'Match the row color and missing column shape.',
    numberSeries: 'Check the step between each pair of numbers.',
    rotation: 'Turn the longest side clockwise; skip mirror flips.',
    memoryGrid: 'Group glowing squares into one simple shape.',
    workingMemory: 'Say the numbers in small pairs to remember them.',
    symbolSearch: 'Scan one row at a time, left to right.',
    pairs: 'Match the easiest pair first to narrow options.',
    arithmetic: 'Break the math into small, simple steps.',
    balance: 'Both sides need the exact same total weight.',
    logic: 'Cross out impossible boxes using one clue at a time.',
    rover: 'Trace one step ahead to avoid blocked squares.',
    groupSort: 'Spot the shared rule connecting each group.',
    blockCount3d: 'Count layer by layer, including hidden bottom blocks.',
    topView3d: 'Look straight down at which squares hold a block.',
    memoryShelf3d: 'Picture the shelf left to right before items hide.',
    stroop: 'Focus on ink color and ignore what the word says.',
    ruleSwitch: 'Pause for a split second when the rule changes.',
    compare: 'Estimate size first before checking exact digits.',
    sentenceReverse: 'Start from the last item and step backward.',
  },
};

/**
 * Short everyday 1-line prompts (under ~12 words) for previously English-only
 * interactive, 3D Spatial Lab, and Mindverse puzzles across all 15 languages.
 */
const LOCALIZED_SHORT_PROMPTS: Partial<Record<AppLanguage, Partial<Record<SimplePromptKey, string>>>> = {
  hi: {
    balance: 'तराजू को बराबर करने के लिए सही वज़न चुनें।',
    logic: 'संकेतों की मदद से सही उत्तर चुनें।',
    rover: 'शुरू से लक्ष्य तक सही रास्ता चुनें।',
    groupSort: 'हर चीज़ को सही समूह में रखें।',
    blockCount3d: 'आकृति घुमाएँ। कुल कितने ब्लॉक हैं?',
    topView3d: 'ऊपर से देखने पर कौन-सा नक्शा सही है?',
    memoryShelf3d: 'ध्यान से देखें। कौन-सी चीज़ गायब हुई?',
    stroop: 'शब्द नहीं, स्याही का रंग चुनें।',
    ruleSwitch: 'मौजूदा नियम के अनुसार सही उत्तर चुनें।',
    compare: 'जल्दी से बड़ा या छोटा मान चुनें।',
    sentenceReverse: 'क्रम को उलटा करके जोड़ें।',
  },
  gu: {
    balance: 'ત્રાજવું સરખું કરવા સાચું વજન મૂકો.',
    logic: 'હિન્ટ વાંચીને સાચો જવાબ શોધો.',
    rover: 'શરૂઆતથી લક્ષ્ય સુધીનો રસ્તો પસંદ કરો.',
    groupSort: 'દરેક વસ્તુને સાચા જૂથમાં મૂકો.',
    blockCount3d: 'આકાર ફેરવો. કુલ કેટલા બ્લોક છે?',
    topView3d: 'ઉપરથી જોતાં કયો નકશો સાચો છે?',
    memoryShelf3d: 'યાદ રાખો. કઈ વસ્તુ ગાયબ થઈ?',
    stroop: 'શબ્દ નહીં, શાહીનો રંગ પસંદ કરો.',
    ruleSwitch: 'ચાલુ નિયમ મુજબ જવાબ પસંદ કરો.',
    compare: 'ઝડપથી મોટું કે નાનું મૂલ્ય પસંદ કરો.',
    sentenceReverse: 'ક્રમને ઊલટો ગોઠવો.',
  },
  mr: {
    balance: 'तराजू समतोल करण्यासाठी योग्य वजन निवडा.',
    logic: 'इशाऱ्यावरून योग्य उत्तर शोधा.',
    rover: 'सुरुवातीपासून लक्ष्यापर्यंतचा मार्ग निवडा.',
    groupSort: 'प्रत्येक वस्तू योग्य गटात ठेवा.',
    blockCount3d: 'आकार फिरवा. एकूण किती ठोकळे आहेत?',
    topView3d: 'वरून पाहताना कोणता नकाशा बरोबर आहे?',
    memoryShelf3d: 'लक्षात ठेवा. कोणती वस्तू गायब झाली?',
    stroop: 'शब्द नाही, शाईचा रंग निवडा.',
    ruleSwitch: 'सध्याच्या नियमानुसार उत्तर निवडा.',
    compare: 'लगेच मोठी किंवा लहान संख्या निवडा.',
    sentenceReverse: 'क्रम उलट करून लावा.',
  },
  es: {
    balance: 'Añade pesas para equilibrar la balanza.',
    logic: 'Usa las pistas para resolverlo.',
    rover: 'Traza el camino hasta la meta.',
    groupSort: 'Ordena cada elemento en su grupo.',
    blockCount3d: 'Gira la figura. ¿Cuántos bloques hay?',
    topView3d: 'Elige la vista superior correcta.',
    memoryShelf3d: '¿Qué objeto desapareció del estante?',
    stroop: 'Toca el color de la TINTA, no la palabra.',
    ruleSwitch: 'Sigue la regla activa para responder.',
    compare: 'Elige el valor mayor o menor rápido.',
    sentenceReverse: 'Ordena la secuencia al revés.',
  },
  fr: {
    balance: 'Ajoute des poids pour équilibrer la balance.',
    logic: 'Utilise les indices pour résoudre la grille.',
    rover: 'Trace le chemin vers l’arrivée.',
    groupSort: 'Classe chaque élément dans le bon groupe.',
    blockCount3d: 'Tourne la forme. Combien de blocs ?',
    topView3d: 'Choisis la bonne vue du dessus.',
    memoryShelf3d: 'Quel objet a disparu ?',
    stroop: 'Touche la couleur de l’ENCRE, pas le mot.',
    ruleSwitch: 'Suis la règle active pour répondre.',
    compare: 'Choisis la valeur plus grande ou petite.',
    sentenceReverse: 'Reconstruis la suite à l’envers.',
  },
  pt: {
    balance: 'Coloque pesos para equilibrar a balança.',
    logic: 'Use as pistas para resolver a grade.',
    rover: 'Trace o caminho até o destino.',
    groupSort: 'Coloque cada item no grupo certo.',
    blockCount3d: 'Gire a forma. Quantos blocos existem?',
    topView3d: 'Escolha a vista de cima correta.',
    memoryShelf3d: 'Qual objeto desapareceu?',
    stroop: 'Toque na cor da TINTA, não na palavra.',
    ruleSwitch: 'Siga a regra ativa para responder.',
    compare: 'Escolha o valor maior ou menor.',
    sentenceReverse: 'Monte a sequência ao contrário.',
  },
  zh: {
    balance: '添加砝码，让天平保持平衡。',
    logic: '根据线索完成推理。',
    rover: '画出从起点到终点的路线。',
    groupSort: '把每一项放进正确的组。',
    blockCount3d: '旋转图形，数一数共有几块？',
    topView3d: '选择正确的俯视图。',
    memoryShelf3d: '哪一件物品消失了？',
    stroop: '点击文字的“颜色”，忽略字义。',
    ruleSwitch: '按当前规则选择答案。',
    compare: '快速选出较大或较小的值。',
    sentenceReverse: '按倒序重新排列。',
  },
  ar: {
    balance: 'أضف أوزاناً لتتوازن الكفتان.',
    logic: 'استخدم التلميحات لحل الشبكة.',
    rover: 'اختر المسار من البداية للهدف.',
    groupSort: 'ضع كل عنصر في مجموعته الصحيحة.',
    blockCount3d: 'أدر الشكل. كم مكعباً فيه؟',
    topView3d: 'اختر المنظر العلوي المطابق.',
    memoryShelf3d: 'أي غرض اختفى؟',
    stroop: 'انقر على لون الحبر لا الكلمة.',
    ruleSwitch: 'اتبع القاعدة الحالية للإجابة.',
    compare: 'اختر القيمة الأكبر أو الأصغر بسرعة.',
    sentenceReverse: 'أعد الترتيب بالعكس.',
  },
  ur: {
    balance: 'ترازو برابر کرنے کے لیے وزن رکھیں۔',
    logic: 'اشاروں کی مدد سے حل کریں۔',
    rover: 'شروع سے منزل تک راستہ بنائیں۔',
    groupSort: 'ہر چیز کو درست گروپ میں رکھیں۔',
    blockCount3d: 'شکل گھمائیں۔ کل کتنے بلاک ہیں؟',
    topView3d: 'اوپر سے دیکھنے والا درست نقشہ چنیں۔',
    memoryShelf3d: 'کون سی چیز غائب ہوئی؟',
    stroop: 'لفظ نہیں، سیاہی کا رنگ ٹیپ کریں۔',
    ruleSwitch: 'موجودہ اصول کے مطابق جواب دیں۔',
    compare: 'جلدی سے بڑا یا چھوٹا نمبر چنیں۔',
    sentenceReverse: 'ترتیب کو الٹا کر کے لگائیں۔',
  },
  bn: {
    balance: 'পাল্লা সমান করতে সঠিক ওজন দিন।',
    logic: 'ইঙ্গিত দেখে সঠিক উত্তর খুঁজুন।',
    rover: 'শুরু থেকে লক্ষ্যে যাওয়ার পথ খুঁজুন।',
    groupSort: 'প্রতিটি জিনিস সঠিক দলে রাখুন।',
    blockCount3d: 'আকার ঘোরান। মোট কয়টি ব্লক আছে?',
    topView3d: 'উপর থেকে দেখা সঠিক ছবিটি বাছুন।',
    memoryShelf3d: 'কোন জিনিসটি হারিয়ে গেল?',
    stroop: 'শব্দ নয়, কালির রঙ ট্যাপ করুন।',
    ruleSwitch: 'বর্তমান নিয়ম মেনে উত্তর বাছুন।',
    compare: 'দ্রুত বড় বা ছোট মান বাছুন।',
    sentenceReverse: 'ক্রমটি উল্টো করে সাজান।',
  },
  id: {
    balance: 'Tambahkan beban agar timbangan seimbang.',
    logic: 'Gunakan petunjuk untuk memecahkan teka-teki.',
    rover: 'Buat jalur dari awal ke tujuan.',
    groupSort: 'Masukkan setiap item ke grup yang tepat.',
    blockCount3d: 'Putar bentuk. Hitung semua balok.',
    topView3d: 'Pilih tampilan dari atas yang cocok.',
    memoryShelf3d: 'Benda mana yang menghilang?',
    stroop: 'Ketuk warna TINTA, bukan kata.',
    ruleSwitch: 'Ikuti aturan aktif untuk menjawab.',
    compare: 'Pilih nilai lebih besar atau kecil.',
    sentenceReverse: 'Susun urutan secara terbalik.',
  },
  te: {
    balance: 'త్రాసు సమతుల్యం చేయడానికి బరువు జోడించండి.',
    logic: 'సూచనలతో సరైన సమాధానం కనుగొనండి.',
    rover: 'ప్రారంభం నుండి లక్ష్యానికి దారి చూపండి.',
    groupSort: 'ప్రతి అంశాన్ని సరైన గుంపులో ఉంచండి.',
    blockCount3d: 'ఆకారాన్ని తిప్పండి. మొత్తం ఎన్ని బ్లాకులు?',
    topView3d: 'పై నుండి కనిపించే సరైన చిత్రం ఎంచుకోండి.',
    memoryShelf3d: 'ఏ వస్తువు మాయమైంది?',
    stroop: 'పదం కాదు, ఇంక్ రంగుపై ట్యాప్ చేయండి.',
    ruleSwitch: 'ప్రస్తుత నియమం ప్రకారం సమాధానం ఇవ్వండి.',
    compare: 'త్వరగా పెద్ద లేదా చిన్న విలువ ఎంచుకోండి.',
    sentenceReverse: 'క్రమాన్ని వెనుకకు అమర్చండి.',
  },
  ta: {
    balance: 'தராசை சமநிலைப்படுத்த எடையைச் சேர்க்கவும்.',
    logic: 'குறிப்புகளைக் கொண்டு விடையைக் கண்டறியவும்.',
    rover: 'தொடக்கத்திலிருந்து இலக்குக்கு வழி வரையவும்.',
    groupSort: 'ஒவ்வொன்றையும் சரியான குழுவில் வைக்கவும்.',
    blockCount3d: 'வடிவத்தைச் சுழற்றி மொத்த கட்டைகளை எண்ணவும்.',
    topView3d: 'மேலிருந்து பார்க்கும் சரியான படத்தைத் தேர்ந்தெடுக்கவும்.',
    memoryShelf3d: 'எந்தப் பொருள் காணாமல் போனது?',
    stroop: 'சொல்லை அல்ல, மையின் நிறத்தைத் தட்டவும்.',
    ruleSwitch: 'தற்போதைய விதியின்படி பதிலளிக்கவும்.',
    compare: 'பெரிய அல்லது சிறிய மதிப்பைத் தேர்ந்தெடுக்கவும்.',
    sentenceReverse: 'வரிசையை தலைகீழாக அமைக்கவும்.',
  },
  kn: {
    balance: 'ತಕ್ಕಡಿಯನ್ನು ಸಮತೋಲನ ಮಾಡಲು ತೂಕ ಸೇರಿಸಿ.',
    logic: 'ಸುಳಿವುಗಳ ಸಹಾಯದಿಂದ ಉತ್ತರ ಹುಡುಕಿ.',
    rover: 'ಆರಂಭದಿಂದ ಗುರಿಗೆ ದಾರಿ ಆಯ್ಕೆ ಮಾಡಿ.',
    groupSort: 'ಪ್ರತಿಯೊಂದನ್ನು ಸರಿಯಾದ ಗುಂಪಿಗೆ ಹಾಕಿ.',
    blockCount3d: 'ಆಕಾರ ತಿರುಗಿಸಿ. ಒಟ್ಟು ಎಷ್ಟು ಬ್ಲಾಕ್‌ಗಳು?',
    topView3d: 'ಮೇಲಿನಿಂದ ಕಾಣುವ ಸರಿಯಾದ ಚಿತ್ರ ಆರಿಸಿ.',
    memoryShelf3d: 'ಯಾವ ವಸ್ತು ಕಾಣೆಯಾಗಿದೆ?',
    stroop: 'ಪದವಲ್ಲ, ಶಾಯಿಯ ಬಣ್ಣ ಟ್ಯಾಪ್ ಮಾಡಿ.',
    ruleSwitch: 'ಪ್ರಸ್ತುತ ನಿಯಮದ ಪ್ರಕಾರ ಉತ್ತರಿಸಿ.',
    compare: 'ವೇಗವಾಗಿ ದೊಡ್ಡ ಅಥವಾ ಚಿಕ್ಕ ಮೌಲ್ಯ ಆರಿಸಿ.',
    sentenceReverse: 'ಕ್ರಮವನ್ನು ಹಿಮ್ಮುಖವಾಗಿ ಜೋಡಿಸಿ.',
  },
};

function detectPromptKey(question: QuestionItem): SimplePromptKey | null {
  const payload = question.visualPayload;
  const kind = payload?.kind;
  const gen = (question.generatorName ?? '').toLowerCase();
  const type = question.type;

  if (payload?.kind === 'Object3DChallenge') {
    if (payload.mode === 'top_view') return 'topView3d';
    if (payload.mode === 'memory_shelf') return 'memoryShelf3d';
    return 'blockCount3d';
  }
  if (gen.includes('block_count')) return 'blockCount3d';
  if (gen.includes('top_view')) return 'topView3d';
  if (gen.includes('memory_shelf')) return 'memoryShelf3d';
  if (type === 'BALANCE_SCALE' || kind === 'BalanceScale') return 'balance';
  if (type === 'LOGIC_DEDUCTION' || kind === 'LogicDeduction') return 'logic';
  if (type === 'PATH_TRACE' || kind === 'PathTrace') return 'rover';
  if (type === 'GROUP_SORT' || kind === 'GroupSort') return 'groupSort';
  if (type === 'PATTERN_MATRIX' || kind === 'MatrixGrid') return 'matrix';
  if (type === 'ROTATION_CHOICE' || kind === 'PolyominoRotation') return 'rotation';
  if (type === 'MEMORY_GRID' || kind === 'MemoryGrid') return 'memoryGrid';
  if (type === 'ORDER_SEQUENCE' || kind === 'Sequence') return 'workingMemory';
  if (type === 'SYMBOL_SEARCH' || kind === 'SymbolSearch') return 'symbolSearch';
  if (type === 'PAIRS_MATCH' || kind === 'Pairs') return 'pairs';
  if (type === 'STROOP_SPRINT' || kind === 'StroopSprint' || gen.includes('stroop')) return 'stroop';
  if (type === 'RULE_SWITCH' || kind === 'RuleSwitch' || gen.includes('rule_switch')) return 'ruleSwitch';
  if (gen.includes('compare') || gen.includes('greater')) return 'compare';
  if (
    type === 'SENTENCE_BUILD' ||
    kind === 'SentenceBuild' ||
    gen.includes('sentence_build') ||
    gen.includes('reverse_seq')
  ) {
    return 'sentenceReverse';
  }
  if (gen.includes('number_series') || gen.includes('series')) return 'numberSeries';
  if (gen.includes('arith')) return 'arithmetic';
  return null;
}

/**
 * Shortens wordy academic phrases into clean everyday micro-copy (<= ~12 words when possible).
 */
export function simplifyEnglishPhrase(text: string): string {
  const cleaned = text
    .replace(/^Quick Arithmetic:\s*Compute\s*/i, 'Solve: ')
    .replace(/^Balance Puzzle:\s*If\s*/i, 'If ')
    .replace(/\s*\(not flipped\)/gi, '')
    .replace(/\s*\(right to left\)/gi, ' backwards')
    .replace(/Memorize the (\d+) glowing tiles, then tap the exact same squares\.?/i, 'Remember the $1 glowing squares, then tap them.')
    .replace(/Tap every ([^ ]+) symbol in the grid\. Focus on accuracy first\.?/i, 'Tap every $1 symbol.')
    .replace(/\s+Focus on accuracy first\.?/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned;
}

export interface ResolvedQuestionCopy {
  primaryStem: string;
  secondaryEnglishStem: string | null;
  shortTakeaway: string | null;
  secondaryEnglishTakeaway: string | null;
}

/**
 * Resolves a concise primary stem in the player's language plus a quiet
 * Secondary English helper line underneath (hidden when language is already English
 * or when the user disables Secondary English in Settings).
 */
export function resolveQuestionDisplayCopy(
  question: QuestionItem,
  language: AppLanguage,
  showSecondaryEnglish = true
): ResolvedQuestionCopy {
  const promptKey = detectPromptKey(question);
  const rawPrimary = (question.stem ?? '').trim();

  // Swap English-only interactive/3D/Mindverse stems for concise native phrasing when non-English
  const isLikelyEnglishStem =
    language !== 'en' &&
    /^[\x20-\x7E\u00B0\u00D7\u2212\u2605\u2192\u2014\u2019\u201C\u201D\u00F7]+$/.test(rawPrimary);
  const localizedShort =
    language !== 'en' && promptKey ? LOCALIZED_SHORT_PROMPTS[language]?.[promptKey] : undefined;

  const primaryStem =
    localizedShort && isLikelyEnglishStem
      ? localizedShort
      : language === 'en'
        ? simplifyEnglishPhrase(rawPrimary)
        : rawPrimary;

  // Compact 1-line takeaway (prefer explicit takeaway, fallback to concise last step)
  const rawTakeaway = (
    question.takeaway ||
    question.explanationSteps[question.explanationSteps.length - 1] ||
    ''
  ).trim();
  const shortTakeaway = rawTakeaway
    ? simplifyEnglishPhrase(rawTakeaway)
    : promptKey
      ? EN_SIMPLE.takeaways[promptKey] ?? null
      : null;

  if (language === 'en' || !showSecondaryEnglish) {
    return {
      primaryStem,
      secondaryEnglishStem: null,
      shortTakeaway,
      secondaryEnglishTakeaway: null,
    };
  }

  const candidateEnglish = (
    question.secondaryEnglishStem ||
    (isLikelyEnglishStem ? simplifyEnglishPhrase(rawPrimary) : undefined) ||
    (promptKey ? EN_SIMPLE.stems[promptKey] : undefined) ||
    ''
  ).trim();

  const normalizedPrimary = primaryStem.toLowerCase();
  const secondaryEnglishStem =
    candidateEnglish && candidateEnglish.toLowerCase() !== normalizedPrimary
      ? candidateEnglish
      : null;

  const candidateTakeawayEn = (
    question.secondaryEnglishTakeaway ||
    (promptKey ? EN_SIMPLE.takeaways[promptKey] : undefined) ||
    ''
  ).trim();
  const secondaryEnglishTakeaway =
    candidateTakeawayEn &&
    (!shortTakeaway || candidateTakeawayEn.toLowerCase() !== shortTakeaway.toLowerCase())
      ? candidateTakeawayEn
      : null;

  return {
    primaryStem,
    secondaryEnglishStem,
    shortTakeaway,
    secondaryEnglishTakeaway,
  };
}
