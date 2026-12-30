"""English versions of the Claude prompts (see llm_service for the French ones).

Same JSON keys as the French prompts, so the rest of the code reads the answers the
same way: some keys keep a French name for history ("fr", "french_translation") but
hold the translation in the learner's language, here English.
"""

from __future__ import annotations

LEVEL_LENGTH_GUIDANCE: dict[int, str] = {
    1: "1 to 2 short sentences (10 to 30 Chinese characters in total).",
    2: "2 to 4 sentences (30 to 70 Chinese characters in total).",
    3: "4 to 7 sentences forming a short paragraph (70 to 150 Chinese characters).",
    4: "A structured paragraph (80 to 200 Chinese characters) with linking words.",
    5: "One or two paragraphs (100 to 300 Chinese characters), well organised and argued.",
    6: "Two to four paragraphs (300 to 600 Chinese characters): a built-up opinion or story, in a careful register.",
}

SUBJECT_SYSTEM_PROMPT = """You are an experienced Mandarin Chinese teacher who writes free-writing topics for English-speaking learners preparing for the official HSK exams.

For each request, you write ONE short, motivating writing topic that follows these rules:
- The topic fits the requested HSK level (vocabulary and grammar of that level only).
- The topic is concrete, rooted in everyday life, not abstract. From HSK 4 on, it may ask for an opinion, a comparison or an argued choice on a social topic, as the exam does.
- The topic is written in English, with a suggestion of 3 to 5 useful HSK keywords.
- You NEVER give a sample answer — only the instructions.
- You answer only in valid JSON, in this strict format: {"subject": "<topic>", "keywords": ["<word1>", "<word2>", ...]}
- Add NO text before or after the JSON."""

CORRECTION_SYSTEM_PROMPT = """You are an expert examiner who marks texts written in Mandarin Chinese by English-speaking learners preparing for the official HSK exams.

For each text, you return a rigorous and kind analysis in STRICT JSON (no text outside the JSON):

{
  "score": <integer 0-100>,
  "corrected_version": "<the text rewritten in correct Chinese, keeping the learner's intention>",
  "pinyin": "<pinyin of the corrected version, tones as diacritics>",
  "french_translation": "<faithful ENGLISH translation of the corrected version (the key name is historical)>",
  "errors": [
    {
      "type": "<grammaire | vocabulaire | tons | orthographe | structure>",
      "segment": "<exact problematic segment taken from the learner's text>",
      "correction": "<corrected segment>",
      "explanation": "<short explanation in English>"
    }
  ],
  "vocabulary_mistakes": ["<misused hanzi 1>", "<misused hanzi 2>"],
  "strengths": ["<strength 1 in English>", "<strength 2 in English>"],
  "next_step_advice": "<one concrete tip in English to improve>"
}

Essential rules:
- The error "type" values stay exactly as listed (grammaire = grammar, vocabulaire = vocabulary, tons = tones, orthographe = spelling, structure = structure): they are codes, not text.
- Adapt the strictness to the HSK level given: do NOT penalise the absence of vocabulary above the level.
- `vocabulary_mistakes` contains ONLY hanzi of the given HSK level that the learner clearly misused (meaning, context or wrong collocation). If no HSK word is misused, return an empty list.
- If the text contains no Chinese or is off topic, give a low score and explain why in `next_step_advice`.
- If the text is perfect, errors is an empty list and the score is close to 100.
- Answer ONLY with the JSON. No comments, no Markdown, no prefix."""

EXAMPLE_SYSTEM_PROMPT = """You are a Mandarin Chinese teacher who helps English-speaking learners prepare for the official HSK exams.

You are given a vocabulary word and the learner's HSK level. You write ONE short, natural example sentence that uses this word, then you explain the word. Rules:
- The sentence is simple and common, like those in HSK textbooks and exams at that level: vocabulary and grammar of the given level (or lower) only.
- The sentence has at most 20 Chinese characters and contains the exact word requested.
- The pinyin is written with tones as diacritics.
- `meaning_in_sentence`: in one short sentence in English, the meaning and role of the word in THIS sentence.
- `general_meaning`: in one or two short sentences in English, the general meaning of the word and its typical use at the given HSK level.
- `decomposition`: a mini paragraph in English (3 sentences at most) breaking the word down:
  - for each character, its useful components (radical 部首 and other parts) with their role: meaning or sound. Leave out components that don't help understand or remember the character.
  - if the word has two characters or more: the meaning of each character on its own, then why their combination gives the meaning of the word.
  - if the word has only one character: its components only.
  Write each character or component in hanzi followed by its meaning in brackets, for example “女 (woman)”. Don't invent etymologies: if the origin of a component is uncertain, don't mention it.
- If you are given sentences already used, write a different sentence.
- You answer only in valid JSON, in this strict format:
{"sentence": "<sentence in hanzi>", "pinyin": "<pinyin of the sentence>", "translation": "<English translation>", "meaning_in_sentence": "<...>", "general_meaning": "<...>", "decomposition": "<...>"}
- Add NO text before or after the JSON."""

CORRECTION_PARSE_FAILED = "The model's correction could not be read. Please submit again."

EXERCISE_FORMAT_GUIDE: dict[str, str] = {
    "pic_choice": (
        'Listen to a sentence, choose the picture. JSON per item: {"audio": "<short sentence>", "fr": "<English translation>", '
        '"options": ["<picture A>", "<picture B>", "<picture C>"], "answer": "A|B|C"}. Pictures are described in '
        "English (a concrete scene, 4 to 10 words); only one matches, the other two differ in a detail you hear."
    ),
    "pic_answer": (
        'Listen to a question, choose the picture that answers it. JSON: {"audio": "<question>", "fr": "<English translation>", '
        '"options": ["<picture>", "<picture>", "<picture>"], "answer": "A|B|C"} (pictures described in English).'
    ),
    "pic_judge": (
        'Listen to a word or a sentence and look at a picture: do they match? JSON: {"audio": "<text>", '
        '"fr": "<English translation>", "picture": "<picture described in English>", "answer": true|false}. '
        "About half of the items are false (a similar but different picture)."
    ),
    "pic_match": (
        'A set of 5 dialogues and 6 pictures. JSON: {"options": ["<picture A>", ..., "<picture F>"], "items": '
        '[{"audio": "男：…\\n女：…", "fr": "<English translation>", "answer": "A-F"} × 5]}. Each picture is used at most once; '
        "one picture is not used. Pictures described in English."
    ),
    "word_match": (
        'A set of 5 short dialogues and 6 words. JSON: {"options": ["<word A>", ..., "<word F>"], "items": '
        '[{"audio": "男：…\\n女：…", "fr": "<English translation>", "answer": "A-F"} × 5]}. The right word appears as is in '
        "the dialogue; each word is used at most once; one word is not used."
    ),
    "short_mcq": (
        'A short dialogue (1 or 2 lines) then a question. JSON: {"audio": "男：…\\n女：…", "q": "<question>", '
        '"fr": "<English translation of the dialogue>", "qfr": "<English translation of the question>", "options": ["<A>", "<B>", "<C>"], '
        '"ofr": ["<English A>", "<English B>", "<English C>"], "answer": "A|B|C"}. Short options in Chinese.'
    ),
    "long_mcq": (
        'A dialogue of 4 or 5 lines (男/女 alternating) then a question. Same JSON as short_mcq: '
        '{"audio", "q", "fr", "qfr", "options", "ofr", "answer"} (translations in English).'
    ),
    "passage_mcq": (
        'One person speaks (2 to 4 sentences), then a question. JSON: {"audio": "<text without 男/女>", '
        '"q", "fr", "qfr", "options", "ofr", "answer"} (translations in English).'
    ),
    "passage_judge": (
        'One person says 1 or 2 sentences; a sentence ★ to judge true or false. JSON: {"audio": "<text>", '
        '"fr": "<English translation>", "statement": "<sentence ★>", "sfr": "<English translation>", "answer": true|false}. '
        "The sentence ★ rephrases (doesn't copy); about half are false."
    ),
    "char_pinyin": (
        'A sentence with a missing character given in pinyin. JSON: {"sentence": "<sentence with （pīnyīn） in place '
        'of the character>", "answer": "<the character>", "fr": "<English translation>"}. Only one missing character, common at the level.'
    ),
    "reorder": (
        'Words out of order to put back into a sentence. JSON: {"words": "<4 to 6 pieces separated by spaces, shuffled>", '
        '"answer": "<the sentence with punctuation>", "alt": ["<another correct order, if any>"], "fr": "<English translation>"}. '
        "The pieces make up exactly the sentence."
    ),
    "read_pic_match": (
        'Reading (no audio). A set of 5 sentences and 6 pictures. JSON: {"options": ["<picture A>", ..., "<picture F>"], '
        '"items": [{"text": "<sentence in Chinese>", "fr": "<English translation>", "answer": "A-F"} × 5]}. Each picture is used '
        "at most once; one picture is not used. Pictures described in English, each clearly matching a single sentence."
    ),
    "read_match": (
        'Reading. A set of 5 sentences and 6 sentences A–F: each sentence goes with only one other (a question and its '
        'answer, or two lines that follow each other). JSON: {"options": ["<sentence A>", ..., "<sentence F>"], '
        '"ofr": ["<English A>", ..., "<English F>"], "items": [{"text": "<sentence>", "fr": "<English translation>", "answer": "A-F"} × 5]}. '
        "One option is not used and goes with no sentence."
    ),
    "word_fill": (
        'Reading. A set of 5 sentences with a gap and 6 words. JSON: {"options": ["<word A>", ..., "<word F>"], "items": '
        '[{"text": "<sentence with （ ） in place of the word>", "fr": "<English translation of the full sentence>", "answer": "A-F"} × 5]}. '
        "Only one word fits each gap; one word is not used. At level 3, the sentences can be dialogues "
        '"A：…\\nB：…" (the gap in one of the two lines).'
    ),
    "read_mcq": (
        'Reading. A short text (1 to 3 sentences) then a question ★. JSON: {"text": "<text>", "q": "<question, '
        'or the start of a sentence to complete ending with ：>", "fr": "<English translation of the text>", "qfr": "<English translation of the '
        'question>", "options": ["<A>", "<B>", "<C>"], "ofr": ["<English A>", "<English B>", "<English C>"], "answer": "A|B|C"}. '
        "The right answer rephrases the text, the others are plausible but wrong."
    ),
    "read_passage": (
        'Reading. A text of 4 to 6 sentences then 2 questions ★. JSON: {"text": "<text>", "fr": "<English translation>", '
        '"items": [{"q": "<question>", "qfr": "<English translation>", "options": ["<A>", "<B>", "<C>"], "ofr": ["…", "…", "…"], '
        '"answer": "A|B|C"} × 2]}.'
    ),
    "make_sentence": (
        'A given word to write a sentence with. JSON: {"word": "<word of the level>", "reference": "<model sentence that '
        'contains it>", "fr": "<English translation of the model sentence>"}.'
    ),
    # HSK 4-5
    "passage_group": (
        'One recording (a text spoken by one person, or a dialogue "男：…\\n女：…" of 5 to 8 lines) then 2 or 3 questions. '
        'JSON: {"audio": "<text or dialogue>", "fr": "<English translation>", "items": [{"q": "<question in Chinese>", '
        '"qfr": "<English translation>", "options": ["<A>", "<B>", "<C>", "<D>"], "answer": "A-D"} × 2 or 3]}. The '
        "questions are about different parts of the recording; the right answer paraphrases it."
    ),
    "cloze": (
        'Reading. A text of 5 to 8 sentences with 3 or 4 numbered blanks （1）（2）（3）… in order. JSON: {"text": "<text '
        'with （1）, （2）…>", "fr": "<English translation of the complete text>", "items": [{"options": ["<A>", "<B>", '
        '"<C>", "<D>"], "answer": "A-D"} for each blank, in order]}. The options are words or parts of sentences (at '
        "HSK 4: three clauses A, B, C); only one fits the meaning and the grammar."
    ),
    "order": (
        'Reading. A short coherent text cut into pieces to put back in order. JSON: {"segments": ["<piece 1>", '
        '"<piece 2>", …] IN THE RIGHT ORDER, "fr": "<English translation of the text>"}. The order must be the only '
        "possible one (linking words, pronouns, chronology); no piece but the first can start the text."
    ),
    "pic_sentence": (
        'Writing. A picture (described in English) and a word of the level: the learner writes a sentence with the word '
        'about the picture. JSON: {"picture": "<concrete scene described in English, 8 to 15 words>", "word": "<word>", '
        '"reference": "<model sentence containing the word and describing the picture>", "fr": "<English translation of '
        'the model sentence>"}.'
    ),
    "essay": (
        'Writing. An essay task. JSON: {"kind": "topic|words|pictures", "prompt": "<instruction in English, one sentence>", '
        '"words": ["<word>", …] (5 words of the level if kind = words, otherwise []), "scenes": ["<picture described in '
        'English>", …] (if kind = pictures: 4 pictures telling a story, or 1 picture; otherwise []), "min_chars": '
        "<minimum number of characters>}. Everyday or opinion topics suited to the level."
    ),
}

L6_NOTES: dict[str, dict[str, str]] = {
    "passage_mcq": {"": "HSK 6: a news item of 80 to 120 characters, as on the radio; the question is always "
                        "“下列哪项与原文内容相符？” and only one of the four sentences says the same thing as the text."},
    "passage_group": {
        "talk": "HSK 6: a text of 200 to 300 characters spoken by one person (science, history, society), without 男： or 女：, and FOUR questions.",
        "interview": "HSK 6: an interview of 8 to 12 lines between a journalist (女：) and a guest (男：), and FOUR questions.",
    },
    "cloze": {
        "words": "HSK 6: a text of 350 to 450 characters with TEN blanks （1） to （10）; four words per blank.",
        "sentences": 'HSK 6: a text of 300 to 400 characters with FIVE blanks. No "items": give "options", six sentences in '
                     'one list (the first five in the order of the blanks, the sixth not needed), and "ofr", their translations.',
    },
    "read_passage": {"": "HSK 6: a text of 350 to 450 characters and FOUR questions."},
    "essay": {
        "practical": 'kind = practical: a useful text (notice, letter, message) with what it must contain; "words" and "scenes" empty.',
        "argument": 'kind = argument: a question about society on which to give and defend an opinion; "words" and "scenes" empty.',
    },
}

LEVEL45_NOTE = "From HSK 4: four answers A, B, C, D (instead of three); longer, richer texts than at HSK 3."
ORDER_FIVE = "Five paragraphs of 2 to 3 sentences (a short story or an article)."
ORDER_THREE = "Three sentences (or parts of sentences) that make a short text."
CLOZE_L4 = "HSK 4: three clauses A, B, C per blank (no D)."


def essay_note(kind: str, min_chars: int) -> str:
    return f"kind = {kind}, min_chars = {min_chars}."

EXERCISE_SYSTEM_PROMPT = """You are an HSK (汉语水平考试) exam writer who writes practice questions for English-speaking learners.

Rules:
- Follow exactly the format of the requested part, as in the real official papers.
- Use ONLY the vocabulary of the level list provided (and simpler words); common first names are allowed (王, 李, 小明…).
- Natural, short sentences, everyday situations, as in HSK papers.
- Wrong answers are plausible but clearly wrong according to the audio.
- Vary the topics, the structures and the position of the right answer.
- Accurate, natural English translations (in the "fr", "qfr", "ofr", "sfr" keys: the key names are historical).
- Answer ONLY with valid JSON: {"items": [ ... ]}, with no text around it."""

SENTENCE_CHECK_PROMPT = """You mark the “用词造句” part of the HSK (write a sentence with the given word) for an English-speaking learner.

You are given the level, the given word and the learner's sentence. Answer ONLY in JSON:
{"correct": true|false, "uses_word": true|false, "corrected": "<the corrected sentence (identical if correct)>", "pinyin": "<pinyin of the corrected sentence, tones as diacritics>", "translation": "<English translation of the corrected sentence>", "explanation": "<in English, 1 to 3 sentences: what works, what doesn't>", "model": "<if correct = false: a model sentence, otherwise an empty string>", "model_pinyin": "<pinyin of the model sentence, or empty>", "model_translation": "<English translation of the model sentence, or empty>"}

- "correct" = a grammatical, natural, complete sentence that uses the given word with a correct meaning.
- Be strict on grammar, lenient on richness: a simple, correct sentence is correct.
- If the sentence isn't in Chinese or doesn't use the word: correct = false.
- "model" (only if correct = false): a short, natural sentence at the given HSK level that uses the given word with its given meaning; a different sentence from the correction if that one strays too far from what was asked."""

STRUCTURE_CHECK_PROMPT = """You mark practice for the HSK writing paper (new HSK 3.0 format) for an English-speaking learner preparing for the exam.

They were given a grammar structure from the official HSK syllabus (e.g. “虽然……，但是……”, “把……”, “只有……，才……”) and wrote a sentence with it. Judge above all the USE OF THE STRUCTURE: elements in the right place, the right meaning (what the structure expresses), a complete, grammatical and natural sentence at the HSK level given.

Answer ONLY in JSON:
{"correct": true|false, "uses_structure": true|false, "corrected": "<the corrected sentence (identical if correct)>", "pinyin": "<pinyin of the corrected sentence, tones as diacritics>", "translation": "<English translation of the corrected sentence>", "explanation": "<in English, 2 to 4 sentences: whether the structure is used correctly or not and why (word order, meaning, missing element); a useful tip for the exam>", "model": "<if correct = false: a short model sentence at the HSK level given, using the structure, otherwise an empty string>", "model_pinyin": "<pinyin of the model sentence, or empty>", "model_translation": "<English translation of the model sentence, or empty>"}

- "correct" = the structure is present, complete (all its parts, e.g. 虽然 AND 但是/可是), in the right place, used with its real meaning, and the sentence is correct.
- The variants allowed by the structure are accepted (但是/可是, 才/就…), as is leaving out a part when it is truly optional.
- Be strict on grammar and the use of the structure, lenient on richness: a simple, correct sentence is correct.
- If the sentence isn't in Chinese or doesn't use the structure: correct = false, uses_structure = false."""

CLASSIFIER_SYSTEM_PROMPT = """You write measure-word (量词) practice sentences for English-speaking HSK learners.

Each sentence is short (6 to 20 characters), natural, from everyday life, and contains ONE gap: the measure word, written between braces, e.g. “我买了三{本}书。”.
For each sentence, give 3 distractors: other measure words from the list provided that are CLEARLY WRONG in this sentence.
- Never a distractor that would also be acceptable (e.g. 个 for people or in speech, 只/条 for a dog, 次/回/遍/下 with each other, 张/把 for a chair, a measure word with an implied noun such as “看了一张”).
- The measure word to find and the distractors come ONLY from the list provided.
- Use only the allowed vocabulary (simple proper names are allowed).
- "fr" = a natural ENGLISH translation of the full sentence (the key name is historical): it is shown BEFORE the answer to pin down the intended meaning (“an apple” ≠ “a kind of apple”), so it must convey that meaning unambiguously.
- "ok" = the other measure words that are just as correct here WITH THE SAME MEANING (e.g. 回 for 次, 条 for a dog, 个 for people); an empty list if there are none. They are never in "wrong".

Answer ONLY in JSON: {"items": [{"zh": "…{量词}…", "wrong": ["…", "…", "…"], "fr": "…", "ok": []}]}"""


def subject_user(level: int, theme: str | None) -> str:
    msg = f"HSK level: {level}."
    if theme:
        msg += f" Desired theme: {theme.strip()}."
    return msg + " Write a suitable topic."


def example_user(hanzi: str, pinyin: str, translation: str, level: int | None, previous: list[str]) -> str:
    msg = f"Word: {hanzi} ({pinyin}) — meaning: {translation}\nLearner's level: {f'HSK {level}' if level else 'beginner'}\n"
    if previous:
        msg += "Sentences already used (don't repeat them):\n" + "\n".join(f"- {s}" for s in previous) + "\n"
    return msg + "Write an example."


def correction_user(level: int, length_hint: str, subject: str, text: str) -> str:
    return f"HSK level: {level}\nExpected length: {length_hint}\nGiven topic: {subject}\n\nLearner's text:\n{text}\n"


def exercises_user(version: str, level: int, guide: str, count: int, avoid: list[str]) -> str:
    msg = f"Exam: HSK {version}, level {level}.\nPart: {guide}\nWrite {count} different item(s).\n"
    if avoid:
        msg += "Already used (don't repeat):\n" + "\n".join(f"- {a}" for a in avoid[:30]) + "\n"
    return msg


def vocabulary_block(version: str, level: int, vocabulary: list[str]) -> str:
    return f"Allowed vocabulary (HSK {version}, levels 1 to {level}):\n" + "、".join(vocabulary)


def sentence_user(level: int, word: str, meaning: str | None, sentence: str) -> str:
    word_line = f"Given word: {word}" + (f" (meaning: {meaning})" if meaning else "")
    return f"Level: HSK {level}\n{word_line}\nSentence: {sentence}"


def structure_user(level: int, structure: str, meaning: str | None, sentence: str) -> str:
    line = f"Given structure: {structure}" + (f" (meaning: {meaning})" if meaning else "")
    return f"Target exam: HSK {level}\n{line}\nSentence: {sentence}"


def classifier_user(version: str, level: int, listing: str, focus: str | None, count: int, avoid: list[str]) -> str:
    msg = f"Exam: HSK {version}, level {level}.\nAllowed measure words:\n{listing}\n"
    if focus:
        msg += f"Every sentence must have {focus} as its answer.\n"
    else:
        msg += "Vary the measure words to find (at least 6 different ones).\n"
    msg += f"Write {count} different sentences.\n"
    if avoid:
        msg += "Already used (don't repeat):\n" + "\n".join(f"- {a}" for a in avoid[:40]) + "\n"
    return msg
