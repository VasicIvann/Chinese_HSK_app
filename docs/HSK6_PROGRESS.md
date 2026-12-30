# HSK 6 (new format 3.0 only)

Read this first to resume. HSK 6 of the old format 2.0 is not offered. Three deliveries, each deployed before the next.
The levels offered by each section are set in one place: `frontend/lib/levels.ts` (and `GRAMMAR_LEVELS`,
`MEASURE_WORD_LEVELS` in `frontend/lib/public/content.ts` for the public pages). Raise a section to 6 when its content is in.

- [x] A. Words. 1,800 official words, French and English written by hand: `backend/data/hsk3/src/hsk6_*.txt` →
  `scripts/build_vocabulary_6.py` → `hsk6.csv` → migration `0025_hsk6_vocabulary`. Used by the quiz, tones, speaking,
  handwriting (259 more stroke files), exam goal, settings, welcome steps, public lists. 1,098 more native recordings.
- [x] B. Grammar: the 67 official points of level 6 (GF 0025-2021, No. 358 to 424), in `backend/data/grammar/src/l6_*.yaml`.
- [x] C. Papers: listening (16 news items, 10 talks, 6 interviews), reading (3 texts with ten blanks, 4 with sentences to put
  back, 10 long texts), writing (8 practical texts, 8 argued essays), in `backend/data/exercises/src/l6.yaml` and
  `l6_reading.yaml`; 20 writing structures, 17 measure words, 12 free-writing topics. Every part has two full sets or more.

How levels 4 and 5 were written (sources, item types, build scripts): `docs/HSK45_PROGRESS.md`.
