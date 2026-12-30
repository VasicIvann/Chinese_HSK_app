/** Types and calls for the HSK-format practice (listening, reading, writing, grammar). */

import { apiRequest } from "@/lib/api/client";
import { announceXp, type XpAward } from "@/lib/api/progress";
import type { HskVersion } from "@/lib/api/types";

export type Section = "listening" | "reading" | "writing";
export type ExerciseLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** One spoken turn: m = man, f = woman, n = narrator / single speaker. */
export type AudioLine = { s: "m" | "f" | "n"; t: string };

type Base = { id: string; level: number; versions?: HskVersion[]; generated?: boolean };

export type PicChoiceItem = Base & {
  type: "pic_choice" | "pic_answer";
  audio: AudioLine[];
  fr: string;
  options: string[];
  answer: number;
};
export type PicJudgeItem = Base & { type: "pic_judge"; audio: AudioLine[]; fr: string; picture: string; answer: boolean };
export type MatchQuestion = { audio: AudioLine[]; fr: string; answer: number };
export type MatchItem = Base & { type: "pic_match" | "word_match"; options: string[]; items: MatchQuestion[] };
export type McqItem = Base & {
  type: "short_mcq" | "long_mcq" | "passage_mcq";
  audio: AudioLine[];
  question: string;
  fr: string;
  question_fr: string;
  options: string[];
  options_fr: string[];
  answer: number;
};
export type PassageJudgeItem = Base & {
  type: "passage_judge";
  audio: AudioLine[];
  fr: string;
  statement: string;
  statement_fr: string;
  answer: boolean;
};
export type CharPinyinItem = Base & {
  type: "char_pinyin";
  before: string;
  pinyin: string;
  after: string;
  answer: string;
  fr: string;
};
export type ReorderItem = Base & { type: "reorder"; words: string[]; answers: string[]; fr: string };
/**
 * Imposed word. Words now come from the learner's vocabulary (pinyin + translation, no model
 * sentence: Claude writes one when the sentence is wrong); bank items had reference + fr.
 */
export type MakeSentenceItem = Base & {
  type: "make_sentence";
  word: string;
  pinyin?: string;
  translation?: string;
  source?: SentenceWords;
  reference?: string;
  fr?: string;
  /** Grammar-structure items: `word` is the structure (虽然……，但是……). */
  kind?: "structure";
  /** The hint: what the structure expresses (no pattern). */
  meaning?: string;
  /** Shown in the correction only when the sentence is wrong. */
  pattern?: string;
  example?: { zh: string; fr: string };
  grammar_point?: string;
  history?: "new" | "failed" | "passed";
};

// ---- Reading (阅读): the text is read, not heard. Group items hold several questions.

/** 5 sentences, 6 pictures described in French. */
export type ReadPicMatchItem = Base & {
  type: "read_pic_match";
  options: string[];
  items: { text: string; fr: string; answer: number }[];
};
/** 5 sentences, 6 Chinese sentences that answer / follow them. */
export type ReadMatchItem = Base & {
  type: "read_match";
  options: string[];
  options_fr: string[];
  items: { text: string; fr: string; answer: number }[];
};
/** 5 sentences with a blank written （ ）, 6 words. Dialogues are "A：…\nB：…". */
export type WordFillItem = Base & {
  type: "word_fill";
  options: string[];
  items: { text: string; fr: string; answer: number }[];
};
export type ReadQuestion = {
  question: string;
  question_fr: string;
  options: string[];
  options_fr: string[];
  answer: number;
};
/** A short text and one ★ question. */
export type ReadMcqItem = Base & ReadQuestion & { type: "read_mcq"; text: string; fr: string };
/** A longer text and two ★ questions. */
export type ReadPassageItem = Base & { type: "read_passage"; text: string; fr: string; items: ReadQuestion[] };

/** HSK 4 to 6: a text with numbered blanks written {1}, {2}…; options per blank (words or clauses). */
export type ClozeItem = Base & {
  type: "cloze";
  text: string;
  fr: string;
  /** HSK 6: words to choose, or sentences to put back (one list of options for every blank). */
  kind?: "words" | "sentences";
  items: { options: string[]; options_fr: string[]; answer: number }[];
};
/**
 * HSK 4-5: sentences / paragraphs shown shuffled; `answer` = indices of `segments` in the right
 * order. Five or more segments: one question per position (HSK 3.0 level 5), else one question.
 */
export type OrderItem = Base & { type: "order"; segments: string[]; answer: number[]; fr: string };

export type ReadingItem = ReadPicMatchItem | ReadMatchItem | WordFillItem | ReadMcqItem | ReadPassageItem | ClozeItem | OrderItem;

/** Five or more segments are scored one question per position. */
export const orderQuestions = (item: OrderItem) => (item.segments.length >= 5 ? item.segments.length : 1);

/** HSK 4 to 6, listening: one recording (a talk or a dialogue), two to four questions. */
export type PassageGroupItem = Base & {
  type: "passage_group";
  audio: AudioLine[];
  fr: string;
  items: ReadQuestion[];
};
/** HSK 4-5 writing: a picture (described) and a word → write a sentence; Claude grades it. */
export type PicSentenceItem = Base & { type: "pic_sentence"; picture: string; word: string; reference: string; fr: string };
/** HSK 4 to 6, writing: an essay, graded and corrected by Claude (free-writing correction). */
export type EssayItem = Base & {
  type: "essay";
  kind: "topic" | "words" | "pictures" | "practical" | "argument";
  prompt: string;
  words: string[];
  scenes: string[];
  min_chars: number;
};

/** Dictation (listening tab): a sentence from the bank to write down from the recording. */
export type DictationItem = Base & {
  type: "dictation";
  text: string;
  fr: string;
  history?: "new" | "failed" | "passed";
};

/**
 * What is imposed: any already-seen word, one of the 50 weakest "À revoir" words,
 * or a grammar structure of the syllabus (up to the set's level).
 */
export type SentenceWords = "seen" | "weak" | "structures";

export type ExerciseItem =
  | PicChoiceItem
  | PicJudgeItem
  | MatchItem
  | McqItem
  | PassageJudgeItem
  | CharPinyinItem
  | ReorderItem
  | MakeSentenceItem
  | DictationItem
  | ReadingItem
  | PassageGroupItem
  | PicSentenceItem
  | EssayItem;

export type PartInfo = {
  part: string;
  numbers: string;
  type: string;
  count: number;
  pinyin: boolean;
  title: string;
  how: string;
  mix?: { type: string; count: number; kind?: string }[];
  /** Essay parts: the kind of task asked (topic, words to use, pictures). */
  kind?: string;
  /** A practice part that is not in the exam (left out of the full paper). */
  extra?: boolean;
};

export type CatalogPart = PartInfo & {
  available: number;
  /** Imposed-word part only: words offered by each source. */
  word_counts?: (Record<SentenceWords, number> & { structures_new?: number }) | null;
  attempts: number;
  last: { score: number; total: number; at: string } | null;
  best: { score: number; total: number } | null;
};

export type DictationSummary = {
  available: number;
  /** Sentences never dictated yet. */
  new: number;
  attempts: number;
  last: { score: number; total: number; at: string } | null;
  best: { score: number; total: number } | null;
};

export type Catalog = {
  version: HskVersion;
  level: number;
  section: Section;
  parts: CatalogPart[];
  /** Listening only. */
  dictation?: DictationSummary;
};

export type ExerciseSet = {
  version: HskVersion;
  level: number;
  section: Section;
  part: string;
  parts: (PartInfo & { items: ExerciseItem[]; word_source?: SentenceWords; word_pool?: number })[];
  quota_remaining?: number;
};

export type SentenceCheck = {
  correct: boolean;
  uses_word: boolean;
  corrected: string;
  pinyin: string;
  translation: string;
  explanation: string;
  /** Only when the sentence is wrong: a model sentence written by Claude. */
  model?: string;
  model_pinyin?: string;
  model_translation?: string;
};

export type GrammarExample = { zh: string; fr: string };
export type GrammarQuiz = { q: string; options: string[]; answer: number; why: string };
export type GrammarPoint = {
  id: string;
  /** Official code, e.g. "二60". */
  code: string;
  level: number;
  no: number;
  item: string;
  category: string;
  detail: string;
  content: string;
  title: string;
  explanation: string;
  pattern: string;
  examples: GrammarExample[];
  quiz: GrammarQuiz[];
  last: { score: number; total: number } | null;
};

// The page sends the HSK version it shows, so a switch in progress never mixes formats.

export function getCatalog(section: Section, level: ExerciseLevel, version: HskVersion) {
  return apiRequest<Catalog>(`/v1/exercises/catalog?section=${section}&level=${level}&version=${version}`);
}

export function getDictationSet(level: ExerciseLevel, version: HskVersion) {
  return apiRequest<ExerciseSet>(`/v1/exercises/dictation?level=${level}&version=${version}`);
}

export function getExerciseSet(
  section: Section,
  level: ExerciseLevel,
  part: string,
  version: HskVersion,
  words: SentenceWords = "seen"
) {
  return apiRequest<ExerciseSet>(
    `/v1/exercises/set?section=${section}&level=${level}&part=${encodeURIComponent(part)}&version=${version}&words=${words}`
  );
}

export function generateExerciseSet(section: Section, level: ExerciseLevel, part: string, version: HskVersion) {
  return apiRequest<ExerciseSet>("/v1/exercises/generate", {
    method: "POST",
    body: { section, level, part, version },
  });
}

export function postExerciseResult(body: {
  section: Section | "grammar" | "classifiers" | "tones" | "speaking" | "handwriting";
  version?: HskVersion;
  level: ExerciseLevel;
  part: string;
  answers: { id: string; correct: boolean }[];
}) {
  return apiRequest<{ id: number; score: number; total: number; xp?: XpAward }>("/v1/exercises/results", {
    method: "POST",
    body,
  }).then((result) => {
    announceXp(result.xp); // "+N XP" and, when it happens, the new rank
    return result;
  });
}

/** One word written by hand, said, or whose tones were given, outside a set. */
export function postWordPractice(body: {
  entry_id: number;
  mode: "guided" | "memory" | "repeat" | "read" | "tones";
  correct: boolean;
}) {
  return apiRequest<{ xp?: XpAward }>("/v1/exercises/word", { method: "POST", body }).then((result) => {
    announceXp(result.xp);
    return result;
  });
}

export function checkSentence(level: ExerciseLevel, word: string, sentence: string, meaning?: string) {
  return apiRequest<SentenceCheck>("/v1/exercises/check-sentence", {
    method: "POST",
    body: { level, word, sentence, ...(meaning ? { meaning } : {}) },
  });
}

/** Imposed-word part: replace the current word / structure (a skipped structure counts as mastered). */
export function skipSentenceItem(body: {
  version: HskVersion;
  level: ExerciseLevel;
  words: SentenceWords;
  skipped: string;
  exclude: string[];
}) {
  return apiRequest<{ item: MakeSentenceItem }>("/v1/exercises/skip", { method: "POST", body });
}

export function checkStructure(level: ExerciseLevel, structure: string, sentence: string, meaning?: string) {
  return apiRequest<SentenceCheck>("/v1/exercises/check-structure", {
    method: "POST",
    body: { level, structure, sentence, ...(meaning ? { meaning } : {}) },
  });
}

export function getGrammar(level: ExerciseLevel, version: HskVersion) {
  return apiRequest<{ level: number; version: HskVersion; points: GrammarPoint[] }>(
    `/v1/grammar?level=${level}&version=${version}`
  );
}
