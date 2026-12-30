# HSK-format exercises (levels 1–6)

- `formats.json` — the parts of each paper, per version and level, in the order and
  with the number of questions of the real exam:
  - **HSK 3.0**: 《新版HSK（1-6级）考试结构与样题示例》 (汉考国际, published 2025-12,
    in force 2026-07).
  - **HSK 2.0**: the official 2012 sample papers (样卷).
  Pictures of the real papers are replaced by French descriptions of the scene.
  HSK 3.0 level 2, writing part 1 is listed but not reproduced: the sample shows
  only six picture options and its instruction is not published in text.
  HSK 6 exists in the new format only (82 questions): news items, talks and interviews to listen to,
  a text with ten blanks, sentences to put back, long texts, a practical text and an argued essay.
- `src/l1.yaml` … `src/l6.yaml` — the question bank, written for this app (format of
  each item type: `app/services/exercise_schema.py`).
- `src/l1_reading.yaml` … `src/l3_reading.yaml` — the reading (阅读) parts of levels
  1–3, HSK 3.0 format only: sentence ↔ picture, sentence ↔ reply, word in the blank,
  short text + ★ question, longer text + two questions.
- `src/l4_reading.yaml`, `src/l5_reading.yaml` — the reading parts of levels 4–5 for
  both versions: cloze texts (选词填空), sentence ordering (排列顺序), short texts with
  four answers, longer texts with several questions.
- `src/l6_reading.yaml` — level 6: `cloze` items are of two kinds, ten words to choose or five sentences
  to put back (`options` + `ofr`: one shared list, one sentence too many).
- From level 4 every question has four options, and the listening plays each
  recording once, as in the exam. Level 4–5 items give their English next to the
  French (`fr_en`, `q_en`, …); the build merges it into `data/i18n/en/bank.json`.
- `src/structures.yaml` — the grammar structures of the "sentence with a structure"
  part (HSK 3.0 level 3) and, for levels 4–5, of the off-exam practice part W3
  (`extra: true` in `formats.json`, never included in a full paper).
- `bank.json` — built from the sources by `python scripts/build_exercises.py`,
  which validates every item, checks that its Chinese only uses characters of the
  level's word lists (`../hsk2`, `../hsk3`), records which versions it fits, and
  shuffles the options (the right answer is written first in the sources).

Learners can also ask Claude for a brand-new series of any part ("Nouvelle série"):
generated items go through the same validation and are kept for that learner.

The Listening tab also offers a sentence dictation (`app/services/dictation_service.py`):
single sentences of this bank that have their own French translation (picture sentences
of level 4–5 writing included).
