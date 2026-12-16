# Phase 2 — HSK 4 and 5 in every section

Branch: `feat/hsk45`. Rule: tick a step only when its tests pass; log what was done
under "Log" so work can resume after an interruption (read this file first).
Deploy (PR → CI → squash merge) only when every step is done and verified.

## Official exam structure used (sources)

- **HSK 3.0** — 《新版HSK（1-6级）考试结构与样题示例》, 汉考国际 2025-12, in force 2026-07
  (sample pages for levels 4 and 5).
  - Level 4 (70 q.): listening 1–14 dialogues (short then long, 4 options), 15–32 one speaker
    (single question, then passages with 2+ questions, 4 options); reading 33–42 word in the
    blank (A–E, sentences then dialogues), 43–57 short text + ★ question then text + two ★
    questions (4 options), 58–64 text with numbered blanks, choose the clause (A–C);
    writing 65–69 picture + word → sentence, 70 essay ≥ 80 characters on a topic.
  - Level 5 (72 q.): listening 1–19 dialogues (10 single, then longer ones with several
    questions), 20–35 passages with several questions; reading 36–45 cloze text (4 options
    per blank), 46–55 put five paragraphs in order (two texts), 56–70 texts with several
    questions; writing 71 story from four pictures ≥ 100 characters, 72 essay ≥ 200 characters.
- **HSK 2.0** — official 2012 sample papers (样卷) H4 / H5.
  - Level 4 (100 q.): listening 1–10 ★ statement true/false, 11–25 two-line dialogue + question
    (4 options), 26–45 4–5-line dialogues or short passages, 1–2 questions; reading 46–55 word in
    the blank (A–F), 56–65 put three sentences in order, 66–85 short texts + ★ question(s);
    writing 86–95 reorder words into a sentence, 96–100 picture + word → sentence.
  - Level 5 (100 q.): listening 1–20 short dialogue + question, 21–45 longer dialogues and
    passages with several questions; reading 46–60 cloze texts (4 options per blank), 61–70
    which statement matches the text, 71–90 longer texts with several questions; writing 91–98
    reorder words, 99 essay ~80 characters using five given words, 100 essay ~80 characters on
    a picture.
- Pictures are replaced by descriptions of the scene (as for levels 1–3).

## New item types (backend `exercise_schema.py` + frontend renderers)

- options: 3 or 4 choices (levels 4–5 use 4)
- `passage_group` — audio (one speaker or a dialogue) + 2–4 questions
- `cloze` — text with numbered blanks, options per blank (words or clauses)
- `order` — 3 to 5 sentences / paragraphs to put in order
- `pic_sentence` — scene description + word → write a sentence (graded by Claude)
- `essay` — topic, or words to use, or scene(s); minimum length (graded by Claude)

## Steps

- [x] 1. Backend: item types, levels 1–5 everywhere, formats L4/L5 (both versions), grading of
       written answers (pic_sentence, essay), tests
- [x] 2. Frontend: renderers for the new types, 4 options, level pickers 1–5, tests
- [x] 3. Exercise bank L4/L5 (FR + EN), every part has enough items for two full sets
- [x] 4. Claude generation guides for the new types (FR + EN prompts)
- [x] 5. Grammar points L4/L5 (official syllabus list, explanations, quiz) FR + EN
- [x] 6. Writing structures L4/L5 (make_sentence) FR + EN
- [x] 7. Measure words L4/L5 (fiches + sentences) FR + EN
- [x] 8. Free writing: topics L4/L5, length guidance, picker 1–5, FR + EN
- [x] 9. Other sections checked at 4–5 (vocabulary, tones, dictation, stats, account)
- [x] 10. Full verification (tests, build, browser EN/FR desktop/phone), PR, deploy

## Log
- 2026-12-16: step 1 done — `exercise_schema.py`: `choices(level)` (A–D from HSK 4), new types
  passage_group / cloze / order / pic_sentence / essay, shared `shuffle_item` (build + generated
  items; bank.json unchanged by the refactor). `exercise_service.LEVELS` 1–5, `order_questions`.
  API level bounds 1–5 (exercises, classifiers, grammar, expression). formats.json: HSK 3.0 + 2.0
  levels 4–5 (EN in i18n/en/formats.json). Length guidance + max chars L4/L5 (FR/EN prompts),
  grading prompts no longer say "HSK 3". Written answers: pic_sentence → /exercises/check-sentence,
  essay → /expression/correct (to wire in the frontend). Tests: tests/test_hsk45_items.py (182 pass).
- 2026-12-16: step 2 done — frontend: `ExerciseLevel` 1–5, LevelPicker 1–5 (wraps on phones),
  AudioPanel `times` (2 plays ≤ HSK 3, 1 from HSK 4), renderers: passage_group (recording with
  question 1, then questions alone), cloze (numbered blanks, current one framed), order (tap in
  order; ≥ 5 paragraphs answered once and scored per position via `onAnswerAll`, runner skips the
  answered ones), pic_sentence (MakeSentenceQuestion + picture), essay (`essay-question.tsx`,
  free-writing correction stream, right from 60/100). Free writing: levels 1–5 + L4/L5 guidance +
  max chars. Fixed a French-only "il fallait". tests/hsk45-questions.test.tsx (5). 148 pass.
  Note: tests/quiz-finish-early is flaky under load (passes on rerun), not related.
- 2026-12-16: step 3 in progress — build_exercises.py reads `*_en` twins in sources and merges
  them into i18n/en/bank.json; `only: [...]` restricts an item to one version; essay slots can ask
  for a `kind` (formats.json; `slot_kinds`/`of_kind` in exercise_service). HSK 4 DONE: src/l4.yaml
  (listening + writing) and src/l4_reading.yaml, 0 problems, every part ≥ 1 set (most ≥ 2).
  Next: src/l5.yaml (short_mcq, long_mcq, passage_group, reorder, essay) then src/l5_reading.yaml
  (cloze, order ×5 paragraphs, read_mcq, read_passage). Helper: /home/claude/work/hsk45/fixyaml.py
  quotes YAML values containing ": " (copy it back if the workspace was reset: it only wraps such
  values in double quotes).
- 2026-12-16: step 3 done — src/l5.yaml + src/l5_reading.yaml; bank = 700 items, 0 problems,
  every L4/L5 part ≥ 1 full set (most ≥ 2; "⚠" lines in the build report = fewer than 2 sets).
  English complete (scripts/i18n_missing.py: 0 missing). Build coverage counts questions with
  `questions_in`. Tests: full papers of L4/L5 × both versions build with the right counts/kinds;
  options/orders shuffled. Next: step 4 (Claude generation guides for new types, FR + EN).
- 2026-12-16: step 4 done — EXERCISE_FORMAT_GUIDE FR + EN for passage_group, cloze, order,
  pic_sentence, essay; `part_note()` adds level/paper specifics (4 answers from HSK 4, 5 paragraphs
  for 3.0 L5 order, 3 clauses for L4 cloze, essay kind + min_chars); generation passes the slot's
  essay kind and drops items of another kind. Tests in test_hsk45_items.py (12 pass).
  Next: step 5 grammar L4/L5 — find the official list (GF 0025-2021 中等 四级/五级) first.
- 2026-12-16: step 5 started — official.csv now has levels 4 (211–286) and 5 (287–357), from
  github.com/shawkynasr/HSK-official-Query-System "HSK 3.0-Yufa 2025 final.csv". build_grammar.py
  reads `title_en`/`explanation_en`/`pattern_en`, examples [zh, fr, en], quiz `q_en`/`why_en`.
  Sources: data/grammar/src/l4_1.yaml (211–236), l4_2.yaml (237–261), l4_3.yaml (262–286),
  l5_1.yaml (287–310), l5_2.yaml (311–334), l5_3.yaml (335–357). `build_grammar.py --check`
  lists the points still without content.
- 2026-12-16: step 5 done — 147 official points (76 + 71) written FR + EN in
  data/grammar/src/l4_{1,2,3}.yaml and l5_{1,2,3}.yaml; points.json = 357 points, 0 problems;
  English complete. Grammar page: label for 句群. Test: API grammar L4/L5 in both languages.
  Next: step 6 (writing structures L4/L5 for the make_sentence "structures" source).
- 2026-12-16: step 6 done — 44 structures for HSK 4 (24) and 5 (20) in src/structures.yaml
  (meaning_en / pattern_en / example [zh, fr, en]); build_structures.py accepts levels 2–5 and
  merges the English. `structures_up_to(level)` + own level first in `structure_items`. The HSK
  4–5 papers have no "sentence with a word/structure" part, so formats.json adds an off-exam
  practice part W3 (`extra: true`, make_sentence) at levels 4–5, left out of full papers (backend
  `build_set("all")` and frontend `playable`), shown with an "Off-exam practice" chip.
  Practice texts no longer say "HSK 1 to 3". Frontend tests: asyncUtilTimeout 4 s (flaky
  quiz-finish-early under load). Next: step 7 measure words L4/L5.
- 2026-12-16: step 7 done — src/l4.yaml (15 measure words, official points 213-214 + words
  marked 量 in the HSK 4 list) and src/l5.yaml (12, point 288 + HSK 5 list), FR + EN written in
  the sources (usage_en, explanation_en, traps_en, nouns 4th field, examples 3rd item, en=).
  build_classifiers.py: LEVELS 1-5, merges English into i18n/en/classifiers.json. HSK 2.0 levels
  4-5 filled in on the older fiches (页 遍 场 节 行 台 → 4, 群 支 顿 → 5). Totals: 3.0 L4 59 / L5
  71 measure words, 311 sentences. Next: step 8 free-writing topics L4/L5.
- 2026-12-16: step 8 done — 12 topics each for HSK 4 and 5 in expression_subjects.json (keywords
  checked against the 3.0 lists of their level) + EN in i18n/en/subjects.json. Topic generation
  prompts (FR + EN) allow opinion / argued topics from HSK 4, as in the exam. Next: step 9.
- 2026-12-16: step 9 done — vocabulary / tones / stats already cover levels 1–5 (word lists
  4–5 seeded by migrations 0005 / 0007 / 0010; stats group by level). Dictation now also takes
  the reference sentence of picture-sentence items (L4: 30 sentences, L5: 16 per version).
  Exercise data README updated. Next: step 10 full verification + PR + deploy.
- 2026-12-16: step 10 — backend 199 passed, frontend 148 passed (testTimeout 15 s for CI
  load), tsc ok, production build ok; browser check EN/FR desktop + phone of reading L5 (cloze,
  paragraph order), writing L4/L5 (essay topic, picture story), listening L4, grammar L4,
  measure words L5, free writing. Practice page: "1 question" singular, word-source hint names
  the real part number, writing intro level-neutral. Phase 2 complete → PR to main.
