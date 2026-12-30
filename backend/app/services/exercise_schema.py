"""Shape of HSK exercise items: one parser for the reviewed bank and for Claude's output.

Authoring format (YAML in `data/exercises/src`, JSON from Claude), per type:

- pic_choice / pic_answer: audio, fr, options (3 picture descriptions in French), answer "A"-"C"
- pic_judge: audio, fr, picture (French description), answer true/false
- pic_match / word_match: options (6 pictures or 6 words), items: 5 × {audio, fr, answer "A"-"F"}
- short_mcq / long_mcq / passage_mcq: audio, q, fr, qfr, options (3, Chinese), ofr, answer "A"-"C"
- passage_judge: audio, fr, statement, sfr, answer true/false
- char_pinyin: sentence with the blank as （pinyin）, answer (the character(s)), fr
- reorder: words (space separated), answer (the sentence), alt (other correct orders), fr
- make_sentence: word, reference (a model sentence), fr

Reading (阅读, HSK 3.0), the text is read, not heard:
- read_pic_match: options (6 pictures, French), items: 5 × {text, fr, answer "A"-"F"}
- read_match: options (6 Chinese sentences), ofr (their translations), items: 5 × {text, fr, answer}
  (a question and its reply, or a sentence and the one that follows it)
- word_fill: options (6 words), items: 5 × {text with the blank as （ ）, fr, answer}
- read_mcq: text, q, fr, qfr, options (3, Chinese), ofr, answer "A"-"C"
- read_passage: text, fr, items: 2 × {q, qfr, options (3), ofr, answer}

`audio` is one line per speaker turn; "男：" / "女：" mark the speaker. In reading texts,
dialogues are written one turn per line ("A：…").
"""

from __future__ import annotations

import random
import re
from typing import Any

ITEM_TYPES = (
    "pic_choice",
    "pic_answer",
    "pic_judge",
    "pic_match",
    "word_match",
    "short_mcq",
    "long_mcq",
    "passage_mcq",
    "passage_judge",
    "char_pinyin",
    "reorder",
    "make_sentence",
    "read_pic_match",
    "read_match",
    "word_fill",
    "read_mcq",
    "read_passage",
    # Levels 4-5
    "passage_group",
    "cloze",
    "order",
    "pic_sentence",
    "essay",
)
READING_TYPES = ("read_pic_match", "read_match", "word_fill", "read_mcq", "read_passage", "cloze", "order")
# Items made of several questions sharing one set of options / one text, and how many
# (typical number: read_passage, passage_group and cloze accept 2-5 at levels 4-5).
GROUP_SIZES = {
    "pic_match": 5,
    "word_match": 5,
    "read_pic_match": 5,
    "read_match": 5,
    "word_fill": 5,
    "read_passage": 2,
    "passage_group": 2,
    "cloze": 4,
}
# Written answers graded by Claude (no fixed answer).
WRITTEN_TYPES = ("make_sentence", "pic_sentence", "essay")
ESSAY_KINDS = ("topic", "words", "pictures", "practical", "argument")
# A cloze blank in the sources: （1）, (2)… ; stored as {1}, {2}…
_CLOZE_BLANK = re.compile(r"[（(]\s*(\d+)\s*[）)]")
_FILL_BLANK = re.compile(r"[（(]\s*[）)]")
LETTERS = "ABCDEF"
SPEAKERS = {"男": "m", "女": "f"}
_BLANK = re.compile(r"[（(]\s*([a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüê\s']+)\s*[）)]")
_HAN = re.compile(r"[一-鿿]")


class InvalidItem(ValueError):
    pass


def _text(raw: dict, key: str, required: bool = True) -> str:
    value = raw.get(key)
    if value is None or (isinstance(value, str) and not value.strip()):
        if required:
            raise InvalidItem(f"champ « {key} » manquant")
        return ""
    return str(value).strip()


def parse_audio(script: str) -> list[dict[str, str]]:
    lines = []
    for line in str(script).strip().splitlines():
        line = line.strip()
        if not line:
            continue
        speaker = "n"
        match = re.match(r"^(男|女)\s*[：:]\s*(.+)$", line)
        if match:
            speaker, line = SPEAKERS[match.group(1)], match.group(2).strip()
        lines.append({"s": speaker, "t": line})
    if not lines or not any(_HAN.search(line["t"]) for line in lines):
        raise InvalidItem("audio vide ou sans chinois")
    return lines


def _letter(raw: Any, n: int) -> int:
    letter = str(raw).strip().upper()[:1]
    if letter not in LETTERS[:n]:
        raise InvalidItem(f"réponse « {raw} » hors de A–{LETTERS[n - 1]}")
    return LETTERS.index(letter)


def _bool(raw: Any) -> bool:
    if isinstance(raw, bool):
        return raw
    value = str(raw).strip().lower()
    if value in {"true", "vrai", "✓", "√", "对", "yes", "1"}:
        return True
    if value in {"false", "faux", "✗", "×", "x", "错", "no", "0"}:
        return False
    raise InvalidItem(f"réponse vrai/faux illisible : {raw}")


def choices(level: int) -> int:
    """Answer choices of a multiple-choice question: A–C up to HSK 3, A–D from HSK 4."""
    return 4 if level >= 4 else 3


def _group_range(raw: dict, low: int, high: int) -> list[dict]:
    questions = raw.get("items")
    if not isinstance(questions, list) or not low <= len(questions) <= high:
        raise InvalidItem(f"il faut entre {low} et {high} questions")
    return questions


def _question(q: dict, n: int) -> dict[str, Any]:
    """One ★ / spoken question with its own options (read_passage, passage_group)."""
    return {
        "question": _text(q, "q").lstrip("★ ").strip(),
        "question_fr": _text(q, "qfr"),
        "options": _options(q, n),
        "options_fr": _options(q, n, "ofr") if q.get("ofr") else [],
        "answer": _letter(q.get("answer"), n),
    }


def _options(raw: dict, n: int, key: str = "options") -> list[str]:
    options = raw.get(key)
    if not isinstance(options, list) or len(options) != n or not all(str(o).strip() for o in options):
        raise InvalidItem(f"il faut exactement {n} options")
    options = [str(o).strip() for o in options]
    if len(set(options)) != n:
        raise InvalidItem("options en double")
    return options


def _chinese(raw: dict, key: str) -> str:
    value = _text(raw, key)
    if not _HAN.search(value):
        raise InvalidItem(f"« {key} » doit être en chinois")
    return value


def _group(raw: dict, size: int) -> list[dict]:
    questions = raw.get("items")
    if not isinstance(questions, list) or len(questions) != size:
        raise InvalidItem(f"il faut exactement {size} questions par série")
    return questions


def _distinct_answers(parsed: list[dict]) -> None:
    if len({q["answer"] for q in parsed}) != len(parsed):
        raise InvalidItem("chaque option ne sert qu'une fois dans une série")


def _reading(raw: dict[str, Any], item_type: str, level: int = 1) -> dict[str, Any]:
    n = choices(level)
    if item_type == "read_pic_match":
        options = _options(raw, 6)
        parsed = [
            {"text": _chinese(q, "text"), "fr": _text(q, "fr"), "answer": _letter(q.get("answer"), 6)}
            for q in _group(raw, 5)
        ]
        _distinct_answers(parsed)
        return {"options": options, "items": parsed}
    if item_type == "read_match":
        options = _options(raw, 6)
        parsed = [
            {"text": _chinese(q, "text"), "fr": _text(q, "fr"), "answer": _letter(q.get("answer"), 6)}
            for q in _group(raw, 5)
        ]
        _distinct_answers(parsed)
        return {"options": options, "options_fr": _options(raw, 6, "ofr"), "items": parsed}
    if item_type == "word_fill":
        options = _options(raw, 6)
        parsed = []
        for q in _group(raw, 5):
            text = _chinese(q, "text")
            if len(_FILL_BLANK.findall(text)) != 1:
                raise InvalidItem(f"« {text} » doit contenir un seul trou （ ）")
            parsed.append({"text": _FILL_BLANK.sub("（ ）", text), "fr": _text(q, "fr"), "answer": _letter(q.get("answer"), 6)})
        _distinct_answers(parsed)
        for q in parsed:
            if options[q["answer"]] in q["text"].replace("（ ）", ""):
                raise InvalidItem(f"le mot « {options[q['answer']]} » est déjà dans la phrase")
        return {"options": options, "items": parsed}
    if item_type == "read_mcq":
        return {
            "text": _chinese(raw, "text"),
            "question": _text(raw, "q").lstrip("★ ").strip(),
            "fr": _text(raw, "fr"),
            "question_fr": _text(raw, "qfr"),
            "options": _options(raw, n),
            # Translations of the options: required up to HSK 3, optional after.
            "options_fr": _options(raw, n, "ofr") if level < 4 or raw.get("ofr") else [],
            "answer": _letter(raw.get("answer"), n),
        }
    if item_type == "cloze":
        return _cloze(raw, level)
    if item_type == "order":
        return _order(raw)
    # read_passage: two questions up to HSK 3, two to five from HSK 4
    questions = _group(raw, 2) if level < 4 else _group_range(raw, 2, 5)
    parsed = [_question(q, n) for q in questions]
    if level < 4 and any(not q["options_fr"] for q in parsed):
        raise InvalidItem("champ « ofr » manquant")
    return {"text": _chinese(raw, "text"), "fr": _text(raw, "fr"), "items": parsed}


def _cloze(raw: dict[str, Any], level: int) -> dict[str, Any]:
    """A text with numbered blanks （1）（2）…, each with its own options (words or clauses)."""
    text = _chinese(raw, "text")
    numbers = [int(m) for m in _CLOZE_BLANK.findall(text)]
    most = 10 if level >= 6 else 6
    if not 2 <= len(numbers) <= most or numbers != list(range(1, len(numbers) + 1)):
        raise InvalidItem(f"le texte doit contenir les trous （1）（2）… dans l'ordre (2 à {most})")
    cloze = {"text": _CLOZE_BLANK.sub(lambda m: "{" + m.group(1) + "}", text), "fr": _text(raw, "fr")}
    if level >= 6 and raw.get("options"):
        # HSK 6: sentences to put back, chosen in one shared list (written in the order of the
        # blanks) with one too many.
        size = len(numbers) + 1
        options = _options(raw, size)
        options_fr = _options(raw, size, "ofr") if raw.get("ofr") else []
        items = [{"options": options[:], "options_fr": options_fr[:], "answer": i} for i in range(len(numbers))]
        return {**cloze, "kind": "sentences", "items": items}
    blanks = _group_range(raw, len(numbers), len(numbers))
    parsed = []
    for q in blanks:
        options = q.get("options")
        size = len(options) if isinstance(options, list) else 0
        if size not in (3, 4):
            raise InvalidItem("il faut 3 ou 4 options par trou")
        parsed.append(
            {
                "options": _options(q, size),
                "options_fr": _options(q, size, "ofr") if q.get("ofr") else [],
                "answer": _letter(q.get("answer"), size),
            }
        )
    return {**cloze, **({"kind": "words"} if level >= 6 else {}), "items": parsed}


def _order(raw: dict[str, Any]) -> dict[str, Any]:
    """Sentences / paragraphs written in the right order (the build shuffles them).

    Three or four sentences = one question (the whole order); five or more = one
    question per position, as in HSK 3.0 level 5."""
    segments = raw.get("segments")
    if not isinstance(segments, list) or not 3 <= len(segments) <= 6:
        raise InvalidItem("il faut de 3 à 6 phrases / paragraphes à ordonner")
    segments = [str(x).strip() for x in segments]
    if not all(_HAN.search(x) for x in segments) or len(set(segments)) != len(segments):
        raise InvalidItem("phrases vides, non chinoises ou en double")
    return {
        "segments": segments,
        "answer": list(range(len(segments))),
        "fr": _text(raw, "fr"),
    }


def order_questions(item: dict[str, Any]) -> int:
    return len(item["segments"]) if len(item["segments"]) >= 5 else 1


def normalize(raw: dict[str, Any], item_type: str, level: int) -> dict[str, Any]:
    """Validate an authored / generated item and return the shape the app uses."""
    if item_type not in ITEM_TYPES:
        raise InvalidItem(f"type inconnu : {item_type}")
    item: dict[str, Any] = {"type": item_type, "level": level}

    if item_type in READING_TYPES:
        item |= _reading(raw, item_type, level)
    elif item_type in ("pic_choice", "pic_answer"):
        item |= {
            "audio": parse_audio(_text(raw, "audio")),
            "fr": _text(raw, "fr"),
            "options": _options(raw, 3),
            "answer": _letter(raw.get("answer"), 3),
        }
    elif item_type == "pic_judge":
        item |= {
            "audio": parse_audio(_text(raw, "audio")),
            "fr": _text(raw, "fr"),
            "picture": _text(raw, "picture"),
            "answer": _bool(raw.get("answer")),
        }
    elif item_type in ("pic_match", "word_match"):
        options = _options(raw, 6)
        questions = raw.get("items")
        if not isinstance(questions, list) or len(questions) != 5:
            raise InvalidItem("il faut exactement 5 questions par série")
        parsed = [
            {
                "audio": parse_audio(_text(q, "audio")),
                "fr": _text(q, "fr"),
                "answer": _letter(q.get("answer"), 6),
            }
            for q in questions
        ]
        if len({q["answer"] for q in parsed}) != 5:
            raise InvalidItem("chaque option ne sert qu'une fois dans une série")
        if item_type == "word_match":
            for q in parsed:
                heard = "".join(line["t"] for line in q["audio"])
                if options[q["answer"]] not in heard:
                    raise InvalidItem(f"le mot « {options[q['answer']]} » n'est pas dans le dialogue")
                others = [o for i, o in enumerate(options) if i != q["answer"] and o in heard]
                if others:
                    raise InvalidItem(f"le dialogue contient aussi « {others[0]} » : ambigu")
        item |= {"options": options, "items": parsed}
    elif item_type in ("short_mcq", "long_mcq", "passage_mcq"):
        n = choices(level)
        item |= {
            "audio": parse_audio(_text(raw, "audio")),
            "question": _text(raw, "q"),
            "fr": _text(raw, "fr"),
            "question_fr": _text(raw, "qfr"),
            "options": _options(raw, n),
            "options_fr": _options(raw, n, "ofr") if raw.get("ofr") else [],
            "answer": _letter(raw.get("answer"), n),
        }
        turns = len(item["audio"])
        if item_type == "long_mcq" and turns < 4:
            raise InvalidItem("un dialogue long a au moins 4 répliques")
        if item_type == "short_mcq" and turns > 2:
            raise InvalidItem("un dialogue court a au plus 2 répliques")
    elif item_type == "passage_judge":
        item |= {
            "audio": parse_audio(_text(raw, "audio")),
            "fr": _text(raw, "fr"),
            "statement": _text(raw, "statement").lstrip("★ ").strip(),
            "statement_fr": _text(raw, "sfr"),
            "answer": _bool(raw.get("answer")),
        }
    elif item_type == "char_pinyin":
        sentence = _text(raw, "sentence")
        match = _BLANK.search(sentence)
        if not match:
            raise InvalidItem("la phrase doit contenir le trou sous la forme （pinyin）")
        answer = _text(raw, "answer")
        if not _HAN.fullmatch(answer) and not all(_HAN.fullmatch(c) for c in answer):
            raise InvalidItem("la réponse doit être en caractères chinois")
        item |= {
            "before": sentence[: match.start()],
            "pinyin": " ".join(match.group(1).split()),
            "after": sentence[match.end():],
            "answer": answer,
            "fr": _text(raw, "fr"),
        }
    elif item_type == "reorder":
        words = _text(raw, "words").split()
        answer = _text(raw, "answer")
        alts = [str(a).strip() for a in (raw.get("alt") or []) if str(a).strip()]
        strip = lambda s: re.sub(r"[。？！，、?!,.\s]", "", s)  # noqa: E731
        for sentence in [answer, *alts]:
            if sorted(strip(sentence)) != sorted("".join(words)):
                raise InvalidItem(f"« {sentence} » n'utilise pas exactement les mots donnés")
        if len(words) < 3:
            raise InvalidItem("au moins 3 morceaux à remettre dans l'ordre")
        item |= {"words": words, "answers": [answer, *alts], "fr": _text(raw, "fr")}
    elif item_type == "passage_group":
        n = choices(level)
        item |= {
            "audio": parse_audio(_text(raw, "audio")),
            "fr": _text(raw, "fr"),
            "items": [_question(q, n) for q in _group_range(raw, 2, 4)],
        }
        if level >= 6:  # two different parts of the paper
            item["kind"] = "interview" if len({line["s"] for line in item["audio"]}) > 1 else "talk"
    elif item_type == "pic_sentence":
        word = _text(raw, "word")
        reference = _text(raw, "reference")
        if word not in reference:
            raise InvalidItem("la phrase modèle doit contenir le mot")
        item |= {"picture": _text(raw, "picture"), "word": word, "reference": reference, "fr": _text(raw, "fr")}
    elif item_type == "essay":
        kind = _text(raw, "kind")
        if kind not in ESSAY_KINDS:
            raise InvalidItem(f"type de rédaction inconnu : {kind}")
        try:
            min_chars = int(raw.get("min_chars"))
        except (TypeError, ValueError):
            raise InvalidItem("champ « min_chars » manquant") from None
        words = [str(w).strip() for w in raw.get("words") or [] if str(w).strip()]
        scenes = [str(x).strip() for x in raw.get("scenes") or [] if str(x).strip()]
        if kind == "words" and len(words) < 3:
            raise InvalidItem("au moins 3 mots à utiliser")
        if kind == "pictures" and not scenes:
            raise InvalidItem("au moins une scène décrite")
        item |= {"kind": kind, "prompt": _text(raw, "prompt"), "words": words, "scenes": scenes, "min_chars": min_chars}
    elif item_type == "make_sentence":
        word = _text(raw, "word")
        reference = _text(raw, "reference")
        if word not in reference:
            raise InvalidItem("la phrase modèle doit contenir le mot")
        item |= {"word": word, "reference": reference, "fr": _text(raw, "fr")}
    return item


def chinese_texts(item: dict[str, Any]) -> list[str]:
    """Every Chinese string of an item (for the vocabulary check)."""
    texts: list[str] = []
    for line in item.get("audio", []):
        texts.append(line["t"])
    for key in ("question", "statement", "before", "after", "reference", "word", "text"):
        if item.get(key):
            texts.append(item[key])
    if item["type"] in ("short_mcq", "long_mcq", "passage_mcq", "word_match", "read_match", "word_fill", "read_mcq"):
        texts += item["options"]
    for q in item.get("items", []):
        texts += [line["t"] for line in q.get("audio", [])]
        if q.get("text"):
            texts.append(q["text"].replace("（ ）", item["options"][q["answer"]]) if item["type"] == "word_fill" else q["text"])
        if q.get("question"):
            texts += [q["question"], *q["options"]]

    if item["type"] == "reorder":
        texts += item["answers"]
    if item["type"] == "cloze":
        filled = item["text"]
        for i, q in enumerate(item["items"], start=1):
            filled = filled.replace("{" + str(i) + "}", q["options"][q["answer"]])
        texts = [t for t in texts if t != item["text"]] + [filled]
        for q in item["items"]:
            texts += q["options"]
    if item["type"] == "order":
        texts += item["segments"]
    if item["type"] == "essay":
        texts += item["words"]
    if item["type"] == "char_pinyin":
        texts = [t for t in texts if t not in (item["before"], item["after"])]
        texts.append(item["before"] + item["answer"] + item["after"])
    return texts


def _shuffle_question(q: dict[str, Any], rng: random.Random) -> None:
    order = list(range(len(q["options"])))
    rng.shuffle(order)
    q["options"] = [q["options"][i] for i in order]
    if q.get("options_fr"):
        q["options_fr"] = [q["options_fr"][i] for i in order]
    q["answer"] = order.index(q["answer"])


def shuffle_item(item: dict[str, Any], rng: random.Random) -> None:
    """Shuffle the options (the right answer is written first in the sources and often
    first in generated items) and the sentences to put in order."""
    kind = item["type"]
    if kind in ("pic_choice", "pic_answer", "short_mcq", "long_mcq", "passage_mcq", "read_mcq"):
        _shuffle_question(item, rng)
    elif kind in ("pic_match", "word_match", "read_pic_match", "read_match", "word_fill"):
        order = list(range(len(item["options"])))
        rng.shuffle(order)
        item["options"] = [item["options"][i] for i in order]
        if item.get("options_fr"):
            item["options_fr"] = [item["options_fr"][i] for i in order]
        for q in item["items"]:
            q["answer"] = order.index(q["answer"])
        rng.shuffle(item["items"])
    elif kind == "cloze" and item.get("kind") == "sentences":
        # The same list for every blank, in the same order.
        order = list(range(len(item["items"][0]["options"])))
        rng.shuffle(order)
        for q in item["items"]:
            q["options"] = [q["options"][i] for i in order]
            q["options_fr"] = [q["options_fr"][i] for i in order] if q.get("options_fr") else []
            q["answer"] = order.index(q["answer"])
    elif kind in ("read_passage", "passage_group", "cloze"):
        for q in item["items"]:
            _shuffle_question(q, rng)
    elif kind == "order":
        # Shown in a shuffled order (never the right one); answer = right order of the shown indices.
        n = len(item["segments"])
        right = [item["segments"][i] for i in item["answer"]]
        shown = list(range(n))
        while shown == list(range(n)):
            rng.shuffle(shown)
        item["segments"] = [right[i] for i in shown]
        item["answer"] = [shown.index(i) for i in range(n)]
