# Phase 1 — English as the main language (FR kept)

Goal: a FR / EN switch next to the theme button, saved on the account; **everything**
follows it: interface, word meanings, exercise and reading content, grammar and
classifier cards, Claude's answers and prompts. English is the default for new
visitors (French if the browser is in French).

Work happens on branch `feat/i18n`, pushed after each step so nothing is lost.
Merge to `main` (= deploy) only when every box is ticked and verified.

## Decisions
- Language stored in `user_settings` (`language` = `en` | `fr`), localStorage before login.
- The client sends `X-Language` on every request; the API answers in that language
  (content fields keep their names, e.g. `fr` = "translation in the user's language").
- English word meanings: <https://github.com/drkameleon/complete-hsk-vocabulary>
  (MIT), matched on hanzi + pinyin (96 %); the rest translated by hand from French.
- Content sources (YAML) get `en` fields next to the French ones; build scripts check both.

## Steps
- [x] 1. Foundations: backend `language` setting + `X-Language`; frontend i18n module,
      dictionaries, provider, FR/EN button in the top bar, saved on the account
- [x] 2. Interface strings, area by area (each checked in EN and FR)
  - [x] top bar, layouts, banners, landing, sign in / sign up, shared buttons (rating, level, version, listen)
  - [x] Comprehension (setup, question, rating, summary, study tools, drawing pad)
  - [x] Listening / Reading / Writing practice (catalog, runner, all question types, dictation)
  - [x] Grammar
  - [x] Classifiers
  - [x] Tones
  - [x] Expression
  - [x] Account (dashboard, study stats, word lists, gallery, settings)
  - [x] Admin
- [x] 3. API error messages in both languages
- [x] 4. Word meanings in English (migration + data), synonyms per language
- [x] 5. Content in English
  - [x] exercise bank (listening / writing) + formats (titles, instructions)
  - [x] reading bank
  - [x] grammar structures (writing part 2)
  - [x] grammar points (210 cards)
  - [x] classifier cards and sentences
  - [x] expression subjects
- [x] 6. Claude in the user's language (corrections, examples, subjects, generated series, sentence grading)
- [x] 7. Full verification (tests, build, browser EN + FR on desktop and phone), then merge / deploy

## How to translate a component
`import { messages, useT } from "@/lib/i18n";` then a `const M = messages({ en: {...}, fr: {...} })`
next to the component and `const t = useT(M)`. Functions for texts with values.
For one or two inline texts: `const tr = useTr(); tr("English", "Français")`.
Outside React (toasts in hooks, error strings): `tr()` from `@/lib/i18n/language`.
Dates: `useLocale()`. Tests run in French by default (tests/setup.ts); add a block per area
to `tests/i18n-english.test.tsx` (renders in English, fails on any French text left).

## Log
- 2026-12-16: step 7 — verification: 172 backend + 140 frontend tests, tsc, production build;
  browser sweep of every page EN/FR × desktop/phone (no other-language text, <html lang> right,
  no page errors); inside vocabulary, listening, reading, writing, grammar, measure words, tones in
  English; FR/EN switch saved on the account (PUT /v1/account/settings, picked up by a fresh browser).
  Then PR → CI → squash merge → Render/Vercel deploy (migrations 0010 + 0011).
- 2026-12-15: step 6 done — every Claude prompt exists in English (`app/services/llm_prompts_en.py`)
  and French (`llm_service.py`); the request's X-Language picks one (topics, correction + length
  guidance + parse-failure advice, examples, generated series, measure-word sentences, sentence and
  structure grading). Word meanings / classifier usages sent to Claude are the English ones.
  Migration 0011: `language` column on `generated_exercises` and `word_examples` (old rows = fr);
  pools, example lists and duplicate checks only use items of the current language.
  `tests/test_llm_language.py` (8 tests); 172 backend tests. Next: step 7 (full verification, deploy).
- 2026-12-15: step 5 done — grammar points translated (1,295 strings); all 3,655 content strings
  have English versions (`data/i18n/en/`). Alignment spot-checked every ~80 entries; line breaks
  preserved. API test checks catalog, grammar, measure words and sets in English. 164 backend tests.
  Note for step 6: generated content stored in the DB (exercise pool, measure-word sentences,
  examples) is in the language it was generated in.
- 2026-12-15: step 5 mostly done — design: sources stay French, English in `data/i18n/en/*.json`
  ({French: English}), applied by `app/services/content_i18n.localize` on the content endpoints
  (catalog, sets, replacement item, dictation, grammar, measure words, topics).
  `scripts/i18n_missing.py` lists gaps; `tests/test_content_i18n.py` fails on any. Done: formats,
  topics, structures, measure words, whole exercise bank (incl. reading) — 2,306 strings. Left:
  grammar points (1,295 strings).
- 2026-12-15: step 4 done — `translation_en` / `alt_translations_en` in the 10 vocabulary CSVs
  (6,096 rows): multi-character words from complete-hsk-vocabulary, tidied and proofread (≈330
  corrections), all 880 single characters + 34 homograph rows + 75 missing words written by hand.
  Migration `0010_english_meanings` (matches hanzi + pinyin + French meaning, idempotent; tested on
  a fresh DB and on a copy with progress: 3,986/3,986 entries filled). `Entry.translation` /
  `alt_translations` are now properties following X-Language (French fallback); synonyms indexed per
  language. Working files kept out of the repo (/home/claude/work/en).
- 2026-12-15: step 3 done — every HTTP error / stream error / service exception shown to users goes
  through `tr(en, fr)` (auth, quotas, drawings, exercises, classifiers, expression, admin, SRS).
  Internal validation messages of build scripts (exercise_schema) stay French. 155 backend tests.
- 2026-12-15: step 2 finished — Account (dashboard, KPI, charts, study stats, mastery lists, drawings)
  and Admin translated; plural rules per language (FR: 0-1 singular, EN: only 1). A sweep found no
  French left outside the dictionaries. `tests/i18n-english.test.tsx` covers every area (21 tests).
  Next: step 3 (API messages).
- 2026-12-15: Free writing done (page, topic picker, correction, recent texts). Error types stay
  stored in French, label translated. Quota boxes now show the real limit (was hard-coded 20/50).
- 2026-12-15: Tones done (page, both sessions, tone labels via `toneLabel()`, sandhi notes). 137 tests.
- 2026-12-15: Grammar and Measure words done (page, cards, quizzes, typed answers, feedback). The
  English checker now skips pinyin (tone-mark rule) and has its own self-test. 134 tests pass.
- 2026-12-15: practice area done (catalog page, runner + score, every question type, audio panel,
  true/false, reading, dictation). Part titles / instructions still come from the API in French
  (step 5). 130 tests pass.
- 2026-12-15: Comprehension area done (setup, page, question, summary, examples, drawing pad and
  thumbnails). `messages()` now accepts nested groups; shared texts in `lib/i18n/common.ts`;
  `currentLocale()` for dates outside React. 126 tests pass.
- 2026-12-15: step 2, first area done — landing, sign in / sign up (zod messages, locale sent at
  sign-up = current language), server banner, session-expired toast, version hints and toasts,
  voice errors, rating / level / version / listen buttons. `useTr()` hook added.
  `tests/i18n-english.test.tsx` created. 122 tests pass.
- 2026-12-15: step 1 done — `app/core/language.py` (+ middleware, `tr()`), `language` account
  setting, `lib/i18n` (provider, `messages`, `useT`, `useLocale`), `X-Language` sent by the API
  client and the SSE stream, FR/EN button (`components/language-toggle.tsx`), top bar and
  theme button translated, page language and site description in English.
- 2026-12-15: plan written; English word-meaning source chosen.
