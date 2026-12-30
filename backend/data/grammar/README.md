# Grammar points (HSK levels 1–6)

- `official.csv` — the official grammar list (语法等级大纲) of
  《国际中文教育中文水平等级标准》, levels 1–6: 48 + 81 + 81 + 76 + 71 + 67 points, transcribed by
  [HSK-official-Query-System](https://github.com/shawkynasr/HSK-official-Query-System) (MIT).
- `src/l1.yaml`, `src/l2.yaml`, `src/l3.yaml` — French title, explanation, pattern,
  examples and quiz for each official number, written for this app (English in
  `../i18n/en/grammar.json`).
- `src/l4_*.yaml`, `src/l5_*.yaml`, `src/l6_*.yaml` — the same for levels 4–6, with the English written next
  to each French field (`title_en`, `explanation_en`, `pattern_en`, examples `[zh, fr, en]`,
  quiz `q_en` / `why_en`); the build adds those pairs to `../i18n/en/grammar.json`.
- `points.json` — built by `python scripts/build_grammar.py` (quiz options shuffled;
  the right answer is written first in the sources).
