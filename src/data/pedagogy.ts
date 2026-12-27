/**
 * Pedagogical reference data aligned with CEFR Companion Volume (Pre-A1 -> B1)
 * and adult-learner ESL best practices (Cambridge / British Council).
 */

export type SurvivalPhrase = { en: string; fa: string; when: string };

export const SURVIVAL_PHRASES: SurvivalPhrase[] = [
  {
    en: "Could you repeat that, please?",
    fa: "می‌شود دوباره تکرار کنید؟",
    when: "When you missed a word",
  },
  {
    en: "A little slower, please.",
    fa: "کمی آهسته‌تر، لطفاً.",
    when: "When speech is too fast",
  },
  {
    en: "What does ___ mean?",
    fa: "معنی ___ چیست؟",
    when: "For an unfamiliar word",
  },
  {
    en: "How do you spell that?",
    fa: "این چطور هجی می‌شود؟",
    when: "To write a word correctly",
  },
  {
    en: "I don't understand yet.",
    fa: "هنوز متوجه نشدم.",
    when: "To pause and clarify",
  },
  {
    en: "Let me try again.",
    fa: "اجازه بدهید دوباره امتحان کنم.",
    when: "After a correction",
  },
];

export type GrammarTableSpec = {
  caption: string;
  captionFa: string;
  headers: string[];
  rows: string[][];
};

export const GRAMMAR_TABLES: Record<string, GrammarTableSpec> = {
  g1: {
    caption: "Subject Pronouns Reference",
    captionFa: "جدول ضمیرهای فاعلی",
    headers: ["Pronoun", "Persian", "Example"],
    rows: [
      ["I", "من", "I am Sara."],
      ["you", "تو / شما", "You are my friend."],
      ["he", "او (مذکر)", "He is a doctor."],
      ["she", "او (مؤنث)", "She is a teacher."],
      ["it", "آن (شیء / حیوان)", "It is a book."],
      ["we", "ما", "We are students."],
      ["they", "آن‌ها", "They are friends."],
    ],
  },
  g2: {
    caption: "The Verb TO BE — Present Forms",
    captionFa: "جدول زمان حال فعل بودن",
    headers: ["Subject", "Full Form", "Short Form", "Example"],
    rows: [
      ["I", "am", "I'm", "I'm a student."],
      ["you / we / they", "are", "you're / we're / they're", "We're ready."],
      ["he / she / it", "is", "he's / she's / it's", "She's from Iran."],
    ],
  },
  g3: {
    caption: "TO BE — Positive, Negative & Question",
    captionFa: "مقایسه مثبت، منفی و سوالی",
    headers: ["Form", "Pattern", "Example"],
    rows: [
      ["Positive (+)", "Subject + am/is/are + ...", "She is a doctor."],
      ["Negative (−)", "Subject + am/is/are + not", "She isn't a doctor."],
      ["Question (?)", "Am/Is/Are + Subject + ...?", "Is she a doctor?"],
      ["Short Answer", "Yes, ... / No, ...", "Yes, she is. / No, she isn't."],
    ],
  },
  g4: {
    caption: "Choosing a, an, or the",
    captionFa: "انتخاب درست حروف تعریف",
    headers: ["Article", "When to Use", "Example"],
    rows: [
      ["a", "Consonant sound (first mention / jobs)", "a student, a university"],
      ["an", "Vowel sound (first mention / jobs)", "an engineer, an hour"],
      ["the", "Specific item both speakers know", "the book on the table"],
    ],
  },
  g8: {
    caption: "Present Simple — Verb Forms",
    captionFa: "ساختار حال ساده",
    headers: ["Subject", "Positive", "Negative", "Question"],
    rows: [
      ["I / you / we / they", "I work.", "I don't work.", "Do you work?"],
      ["he / she / it", "She works.", "She doesn't work.", "Does she work?"],
    ],
  },
  g10: {
    caption: "Prepositions of Time & Place",
    captionFa: "حروف اضافه زمان و مکان",
    headers: ["Prep", "Time", "Place", "Example"],
    rows: [
      ["in", "months, years, parts of day", "cities, countries, inside", "in Tehran / in May"],
      ["on", "days, dates", "surfaces", "on Monday / on the table"],
      ["at", "exact clock time", "specific point / address", "at 7 o'clock / at home"],
    ],
  },
  g11: {
    caption: "Present Simple vs. Present Continuous",
    captionFa: "مقایسه حال ساده و حال استمراری",
    headers: ["Tense", "Use", "Time Clues", "Example"],
    rows: [
      ["Present Simple", "Routines & permanent facts", "every day, always, usually", "I work every day."],
      ["Present Continuous", "Actions happening right now", "now, right now, today", "I am working now."],
    ],
  },
  g15: {
    caption: "Adverbs of Frequency Scale",
    captionFa: "مقیاس قیدهای تکرار",
    headers: ["Adverb", "Approx. %", "Position Rule", "Example"],
    rows: [
      ["always", "100%", "Before main verb", "I always drink tea."],
      ["usually", "80%", "After TO BE", "I am usually early."],
      ["often", "60%", "Before main verb", "We often eat out."],
      ["sometimes", "40%", "Before main verb", "He sometimes walks."],
      ["never", "0%", "No 'not' needed", "She never smokes."],
    ],
  },
  g21: {
    caption: "Subject vs. Object Pronouns",
    captionFa: "ضمیر فاعلی در برابر مفعولی",
    headers: ["Subject (Doer)", "Object (Receiver)", "Example"],
    rows: [
      ["I", "me", "She helps me."],
      ["you", "you", "I know you."],
      ["he", "him", "I called him."],
      ["she", "her", "Listen to her."],
      ["we", "us", "Join us."],
      ["they", "them", "We saw them."],
    ],
  },
  g22: {
    caption: "Possessive Adjective vs. Pronoun",
    captionFa: "صفت ملکی در برابر ضمیر ملکی",
    headers: ["Adjective (+ noun)", "Pronoun (alone)", "Example"],
    rows: [
      ["my book", "mine", "This book is mine."],
      ["your phone", "yours", "Is that phone yours?"],
      ["his / her bag", "his / hers", "The bag is hers."],
      ["our house", "ours", "The house is ours."],
      ["their office", "theirs", "That office is theirs."],
    ],
  },
  g26: {
    caption: "High-Frequency Irregular Verbs",
    captionFa: "افعال بی‌قاعده پرکاربرد",
    headers: ["Base Form", "Past Simple", "Example"],
    rows: [
      ["go / come", "went / came", "I went to the market."],
      ["have / do", "had / did", "She had a busy day."],
      ["eat / drink", "ate / drank", "We ate rice for lunch."],
      ["see / buy", "saw / bought", "He bought a phone."],
      ["say / take", "said / took", "She took the bus."],
      ["give / make", "gave / made", "I made coffee."],
    ],
  },
  g30: {
    caption: "Comparative & Superlative Patterns",
    captionFa: "الگوی صفت مقایسه‌ای و عالی",
    headers: ["Type", "Comparative", "Superlative"],
    rows: [
      ["Short (big)", "bigger than", "the biggest"],
      ["Long (beautiful)", "more beautiful than", "the most beautiful"],
      ["Irregular (good)", "better than", "the best"],
      ["Irregular (bad)", "worse than", "the worst"],
    ],
  },
  g36: {
    caption: "Past Simple vs. Present Perfect",
    captionFa: "گذشته ساده در برابر حال کامل",
    headers: ["Tense", "Focus", "Time Words", "Example"],
    rows: [
      ["Past Simple", "Finished past time", "yesterday, last week, in 2020", "I visited Tehran last year."],
      ["Present Perfect", "Life experience / result now", "ever, never, just, already, since", "I have visited Tehran."],
    ],
  },
};

export const PRONUNCIATION_COACHING = [
  {
    pair: "/v/ vs. /w/",
    tip: "Persian speakers sometimes blend 'very' and 'water'. Teeth touch lower lip for /v/; round lips forward for /w/.",
    examples: "very / water · visit / window",
  },
  {
    pair: "Silent initial H",
    tip: "'hour' starts with a vowel sound → use 'an hour', not 'a hour'. 'hospital' has a voiced H → 'a hospital'.",
    examples: "an hour · a hospital · a hotel",
  },
  {
    pair: "3rd-person -s",
    tip: "Say the final -s clearly for he/she/it in Present Simple so the listener hears the tense immediately.",
    examples: "She works · He likes · It rains",
  },
  {
    pair: "Initial s- clusters",
    tip: "Avoid adding an extra /e/ before words starting with st-, sp-, sk-. Start straight on the /s/ hiss.",
    examples: "student (not e-student) · station · sleep",
  },
];
