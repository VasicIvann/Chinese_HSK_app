"""Anthropic Claude integration (free writing, examples, exercises, sentence grading).

Every prompt exists in French (here) and English (llm_prompts_en): the language of the
current request (X-Language) picks one, so Claude answers in the learner's language.

Three operations:
- `generate_subject`: one-shot, returns parsed JSON {subject, keywords}
- `stream_correction`: yields incremental text deltas + a final parsed JSON
- `is_configured`: liveness check used by the route

System prompts are wrapped in `cache_control={"type": "ephemeral"}` so repeated
calls within ~5 minutes pay only the cheap cache-read price.
"""

from __future__ import annotations

import json
import re
from collections.abc import Iterator
from dataclasses import dataclass
from typing import Any

from anthropic import Anthropic, APIError

from app.core.config import get_settings
from app.core.language import current_language, tr
from app.services import ai_budget
from app.services import llm_prompts_en as EN

LEVEL_LENGTH_GUIDANCE: dict[int, str] = {
    1: "1 à 2 phrases courtes (10 à 30 caractères chinois au total).",
    2: "2 à 4 phrases (30 à 70 caractères chinois au total).",
    3: "4 à 7 phrases formant un petit paragraphe (70 à 150 caractères chinois).",
    4: "Un paragraphe structuré (80 à 200 caractères chinois), avec des mots de liaison.",
    5: "Un ou deux paragraphes (100 à 300 caractères chinois), bien organisés et argumentés.",
    6: "Deux à quatre paragraphes (300 à 600 caractères chinois), une opinion ou un récit construit, dans un registre soigné.",
}

LEVEL_MAX_CHARS: dict[int, int] = {1: 200, 2: 400, 3: 700, 4: 900, 5: 1200, 6: 2000}


SUBJECT_SYSTEM_PROMPT = """Tu es un professeur de chinois mandarin expérimenté qui crée des sujets de production écrite pour des apprenants francophones préparant les examens HSK officiels.

Pour chaque demande, tu génères UN SEUL sujet d'expression écrite court, motivant, qui respecte ces règles :
- Le sujet est adapté au niveau HSK demandé (vocabulaire et grammaire de ce niveau uniquement).
- Le sujet est concret, ancré dans la vie quotidienne, pas abstrait. À partir du HSK 4, il peut demander un avis, une comparaison ou un choix argumenté sur un sujet de société, comme à l'examen.
- Le sujet est rédigé en français, suivi entre parenthèses d'une suggestion de mots-clés HSK utiles (3 à 5 mots).
- Tu ne donnes JAMAIS d'exemple de réponse — juste l'énoncé.
- Tu réponds uniquement en JSON valide au format strict : {"subject": "<énoncé>", "keywords": ["<mot1>", "<mot2>", ...]}
- N'ajoute AUCUN texte avant ou après le JSON."""


CORRECTION_SYSTEM_PROMPT = """Tu es un correcteur expert qui évalue des productions écrites en chinois mandarin pour des apprenants francophones préparant les examens HSK officiels.

Pour chaque copie, tu renvoies une analyse rigoureuse et bienveillante au format JSON STRICT (aucun texte hors JSON) :

{
  "score": <entier 0-100>,
  "corrected_version": "<la production réécrite en chinois correct, en gardant l'intention de l'apprenant>",
  "pinyin": "<pinyin de la version corrigée, avec tons en diacritiques>",
  "french_translation": "<traduction française fidèle de la version corrigée>",
  "errors": [
    {
      "type": "<grammaire | vocabulaire | tons | orthographe | structure>",
      "segment": "<segment exact problématique extrait du texte de l'apprenant>",
      "correction": "<segment corrigé>",
      "explanation": "<explication concise en français>"
    }
  ],
  "vocabulary_mistakes": ["<hanzi mal utilisé 1>", "<hanzi mal utilisé 2>"],
  "strengths": ["<point fort 1 en français>", "<point fort 2 en français>"],
  "next_step_advice": "<un conseil concret en français pour progresser>"
}

Règles essentielles :
- Adapte la sévérité au niveau HSK indiqué : ne pénalise PAS l'absence de vocabulaire hors-niveau.
- `vocabulary_mistakes` ne contient QUE des hanzi du niveau HSK indiqué que l'apprenant a clairement mal utilisés (sens, contexte, ou collocation incorrecte). Si aucun mot HSK n'est mal utilisé, retourne une liste vide.
- Si la production ne contient pas de chinois ou est hors sujet, donne un score bas et explique-le dans `next_step_advice`.
- Si la production est parfaite, errors est une liste vide et le score est proche de 100.
- Réponds UNIQUEMENT avec le JSON. Aucun commentaire, aucun balisage Markdown, aucun préfixe."""


EXAMPLE_SYSTEM_PROMPT = """Tu es un professeur de chinois mandarin qui aide des apprenants francophones à préparer les examens HSK officiels.

On te donne un mot de vocabulaire et le niveau HSK de l'apprenant. Tu écris UNE phrase d'exemple courte et naturelle qui utilise ce mot, puis tu expliques le mot. Règles :
- La phrase est simple, courante, du type qu'on trouve dans les manuels et examens HSK de ce niveau : vocabulaire et grammaire du niveau indiqué (ou inférieur) uniquement.
- La phrase fait au plus 20 caractères chinois et contient le mot exact demandé.
- Le pinyin est écrit avec les tons en diacritiques.
- `meaning_in_sentence` : en une phrase courte en français, le sens et le rôle du mot dans CETTE phrase.
- `general_meaning` : en une ou deux phrases courtes en français, le sens général du mot et son usage typique au niveau HSK indiqué.
- `decomposition` : un mini paragraphe en français (3 phrases maximum) qui décompose le mot :
  - pour chaque caractère, ses composants utiles (clé/radical 部首 et autres parties) avec leur rôle : sens ou son. Ignore les composants qui n'aident pas à comprendre ou retenir le caractère.
  - si le mot a deux caractères ou plus : le sens de chaque caractère pris seul, puis pourquoi leur combinaison donne le sens du mot.
  - si le mot n'a qu'un caractère : uniquement ses composants.
  Écris chaque caractère ou composant en hanzi suivi de son sens entre parenthèses, par exemple « 女 (femme) ». N'invente pas d'étymologie : si l'origine d'un composant est incertaine, n'en parle pas.
- Si on te donne des phrases déjà utilisées, écris une phrase différente.
- Tu réponds uniquement en JSON valide au format strict :
{"sentence": "<phrase en hanzi>", "pinyin": "<pinyin de la phrase>", "translation": "<traduction française>", "meaning_in_sentence": "<...>", "general_meaning": "<...>", "decomposition": "<...>"}
- N'ajoute AUCUN texte avant ou après le JSON."""


_HANZI_RE = re.compile(r"[一-鿿]")


class LLMNotConfiguredError(RuntimeError):
    """Raised when no Anthropic API key is available."""


@dataclass
class LLMUsage:
    input_tokens: int
    output_tokens: int


@dataclass
class StreamEvent:
    """One event emitted by stream_correction(). Mirrors the SSE event types."""

    type: str  # "start" | "partial" | "complete" | "error"
    data: dict[str, Any]


def is_configured() -> bool:
    return bool(get_settings().ANTHROPIC_API_KEY.strip())


def get_model_id() -> str:
    return get_settings().HSK_CLAUDE_MODEL


def contains_chinese(text: str) -> bool:
    return bool(_HANZI_RE.search(text or ""))


def enforce_length(text: str, level: int) -> str:
    limit = LEVEL_MAX_CHARS.get(level, 700)
    if len(text) <= limit:
        return text
    return text[:limit]


def _get_client() -> Anthropic:
    api_key = get_settings().ANTHROPIC_API_KEY.strip()
    if not api_key:
        raise LLMNotConfiguredError(
            tr(
                "No Anthropic API key configured. Add ANTHROPIC_API_KEY to the environment.",
                "Aucune clé API Anthropic configurée. Ajoutez ANTHROPIC_API_KEY dans l'environnement.",
            )
        )
    # Default: 10 minutes and 2 retries. A learner does not wait that long.
    return Anthropic(api_key=api_key, timeout=90.0, max_retries=1)


def _create(client: Anthropic, **kwargs: Any) -> Any:
    """`messages.create`, counted in the day's budget even when the answer is not usable."""
    message = client.messages.create(**kwargs)
    ai_budget.spend(
        int(getattr(message.usage, "input_tokens", 0) or 0), int(getattr(message.usage, "output_tokens", 0) or 0)
    )
    return message


def _english() -> bool:
    return current_language() == "en"


def _extract_json(raw: str) -> dict[str, Any]:
    cleaned = raw.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", cleaned)
        if match:
            return json.loads(match.group(0))
        raise


def generate_subject(level: int, theme: str | None = None) -> tuple[dict[str, Any], LLMUsage]:
    """Ask Claude for one fresh writing subject. Sync, single-message."""
    client = _get_client()
    if _english():
        user_msg = EN.subject_user(level, theme)
    else:
        user_msg = f"Niveau HSK : {level}."
        if theme:
            user_msg += f" Thème souhaité : {theme.strip()}."
        user_msg += " Génère un sujet adapté."

    try:
        message = _create(
            client,
            model=get_model_id(),
            max_tokens=300,
            system=[
                {
                    "type": "text",
                    "text": EN.SUBJECT_SYSTEM_PROMPT if _english() else SUBJECT_SYSTEM_PROMPT,
                    "cache_control": {"type": "ephemeral"},
                }
            ],
            messages=[{"role": "user", "content": user_msg}],
        )
    except APIError as exc:
        raise RuntimeError(f"Anthropic API error: {exc}") from exc

    raw_text = "".join(
        block.text for block in message.content if getattr(block, "type", None) == "text"
    )
    try:
        payload = _extract_json(raw_text)
    except json.JSONDecodeError:
        payload = {"subject": raw_text.strip(), "keywords": []}

    usage = LLMUsage(
        input_tokens=int(getattr(message.usage, "input_tokens", 0) or 0),
        output_tokens=int(getattr(message.usage, "output_tokens", 0) or 0),
    )
    return payload, usage


EXAMPLE_FIELDS = (
    "sentence",
    "pinyin",
    "translation",
    "meaning_in_sentence",
    "general_meaning",
    "decomposition",
)


def generate_example(
    *,
    hanzi: str,
    pinyin: str,
    translation: str,
    level: int | None,
    avoid_sentences: list[str] | None = None,
) -> tuple[dict[str, str], LLMUsage]:
    """Ask Claude for one short example sentence using `hanzi`, with explanations.

    Returns a dict with exactly the keys in EXAMPLE_FIELDS (missing ones are "").
    Raises RuntimeError on API failure or when no usable sentence comes back.
    """
    client = _get_client()
    previous = [s for s in (avoid_sentences or []) if s.strip()][:10]
    if _english():
        user_msg = EN.example_user(hanzi, pinyin, translation, level, previous)
    else:
        level_text = f"HSK {level}" if level else "débutant"
        user_msg = (
            f"Mot : {hanzi} ({pinyin}) — traduction : {translation}\n"
            f"Niveau de l'apprenant : {level_text}\n"
        )
        if previous:
            user_msg += "Phrases déjà utilisées (à ne pas répéter) :\n"
            user_msg += "\n".join(f"- {s}" for s in previous) + "\n"
        user_msg += "Génère un exemple."

    try:
        message = _create(
            client,
            model=get_model_id(),
            max_tokens=700,
            system=[
                {
                    "type": "text",
                    "text": EN.EXAMPLE_SYSTEM_PROMPT if _english() else EXAMPLE_SYSTEM_PROMPT,
                    "cache_control": {"type": "ephemeral"},
                }
            ],
            messages=[{"role": "user", "content": user_msg}],
        )
    except APIError as exc:
        raise RuntimeError(f"Anthropic API error: {exc}") from exc

    raw_text = "".join(
        block.text for block in message.content if getattr(block, "type", None) == "text"
    )
    try:
        payload = _extract_json(raw_text)
    except json.JSONDecodeError as exc:
        raise RuntimeError(tr("The model did not return a usable example.", "Le modèle n'a pas renvoyé d'exemple exploitable.")) from exc

    example = {key: str(payload.get(key, "") or "").strip() for key in EXAMPLE_FIELDS}
    if not example["sentence"]:
        raise RuntimeError(tr("The model did not return a usable example.", "Le modèle n'a pas renvoyé d'exemple exploitable."))

    usage = LLMUsage(
        input_tokens=int(getattr(message.usage, "input_tokens", 0) or 0),
        output_tokens=int(getattr(message.usage, "output_tokens", 0) or 0),
    )
    return example, usage


def stream_correction(
    user_text: str, *, level: int, subject: str
) -> Iterator[StreamEvent]:
    """Stream Claude's correction. Yields StreamEvent in order: start, partial*, complete | error.

    The caller is responsible for SSE serialization. This service is transport-agnostic.
    """
    client = _get_client()
    trimmed = enforce_length(user_text, level)
    english = _english()
    if english:
        user_payload = EN.correction_user(
            level, EN.LEVEL_LENGTH_GUIDANCE.get(level, EN.LEVEL_LENGTH_GUIDANCE[3]), subject, trimmed
        )
    else:
        length_hint = LEVEL_LENGTH_GUIDANCE.get(level, LEVEL_LENGTH_GUIDANCE[3])
        user_payload = (
            f"Niveau HSK : {level}\n"
            f"Longueur attendue : {length_hint}\n"
            f"Sujet imposé : {subject}\n\n"
            f"Production de l'apprenant :\n{trimmed}\n"
        )

    yield StreamEvent(type="start", data={"model": get_model_id()})

    accumulated_text = ""
    input_tokens = 0
    output_tokens = 0

    try:
        with client.messages.stream(
            model=get_model_id(),
            max_tokens=1200,
            system=[
                {
                    "type": "text",
                    "text": EN.CORRECTION_SYSTEM_PROMPT if english else CORRECTION_SYSTEM_PROMPT,
                    "cache_control": {"type": "ephemeral"},
                }
            ],
            messages=[{"role": "user", "content": user_payload}],
        ) as stream:
            for delta in stream.text_stream:
                accumulated_text += delta
                yield StreamEvent(type="partial", data={"delta": delta})

            final = stream.get_final_message()
            input_tokens = int(getattr(final.usage, "input_tokens", 0) or 0)
            output_tokens = int(getattr(final.usage, "output_tokens", 0) or 0)
            ai_budget.spend(input_tokens, output_tokens)
    except GeneratorExit:
        # The page was closed before the end: what was written so far is still paid for.
        ai_budget.spend(len(user_payload) + 1500, len(accumulated_text))
        raise
    except APIError as exc:
        yield StreamEvent(type="error", data={"message": str(exc)})
        return
    except Exception as exc:  # pragma: no cover
        yield StreamEvent(type="error", data={"message": tr(f"Unexpected error: {exc}", f"Erreur inattendue : {exc}")})
        return

    try:
        correction = _extract_json(accumulated_text)
    except json.JSONDecodeError:
        correction = {
            "score": 0,
            "corrected_version": "",
            "pinyin": "",
            "french_translation": "",
            "errors": [],
            "vocabulary_mistakes": [],
            "strengths": [],
            "next_step_advice": EN.CORRECTION_PARSE_FAILED
            if english
            else "La correction renvoyée par le modèle n'a pas pu être analysée. Réessayez la soumission.",
            "_raw": accumulated_text,
        }

    correction.setdefault("errors", [])
    correction.setdefault("vocabulary_mistakes", [])
    correction.setdefault("strengths", [])

    yield StreamEvent(
        type="complete",
        data={
            "correction": correction,
            "usage": {
                "input_tokens": input_tokens,
                "output_tokens": output_tokens,
            },
        },
    )


__all__ = [
    "CORRECTION_SYSTEM_PROMPT",
    "EXAMPLE_FIELDS",
    "EXAMPLE_SYSTEM_PROMPT",
    "LEVEL_LENGTH_GUIDANCE",
    "LEVEL_MAX_CHARS",
    "LLMNotConfiguredError",
    "LLMUsage",
    "StreamEvent",
    "SUBJECT_SYSTEM_PROMPT",
    "contains_chinese",
    "enforce_length",
    "generate_example",
    "generate_subject",
    "get_model_id",
    "is_configured",
    "stream_correction",
]


# --------------------------------------------------------------------------- HSK exercises

EXERCISE_FORMAT_GUIDE: dict[str, str] = {
    "pic_choice": (
        'Écoute une phrase, choisis l\'image. JSON par item : {"audio": "<phrase courte>", "fr": "<traduction>", '
        '"options": ["<image A>", "<image B>", "<image C>"], "answer": "A|B|C"}. Les images sont décrites en '
        "français (scène concrète, 4 à 10 mots) ; une seule correspond, les deux autres diffèrent sur un détail entendu."
    ),
    "pic_answer": (
        'Écoute une question, choisis l\'image qui y répond. JSON : {"audio": "<question>", "fr": "<traduction>", '
        '"options": ["<image>", "<image>", "<image>"], "answer": "A|B|C"} (images décrites en français).'
    ),
    "pic_judge": (
        'Écoute un mot ou une phrase et regarde une image : correspondent-ils ? JSON : {"audio": "<texte>", '
        '"fr": "<traduction>", "picture": "<image décrite en français>", "answer": true|false}. '
        "Environ la moitié des items sont faux (image proche mais différente)."
    ),
    "pic_match": (
        'Série de 5 dialogues et 6 images. JSON : {"options": ["<image A>", ..., "<image F>"], "items": '
        '[{"audio": "男：…\\n女：…", "fr": "<traduction>", "answer": "A-F"} × 5]}. Chaque image sert au plus une fois ; '
        "une image ne sert pas. Images décrites en français."
    ),
    "word_match": (
        'Série de 5 petits dialogues et 6 mots. JSON : {"options": ["<mot A>", ..., "<mot F>"], "items": '
        '[{"audio": "男：…\\n女：…", "fr": "<traduction>", "answer": "A-F"} × 5]}. Le bon mot apparaît tel quel dans '
        "le dialogue ; chaque mot sert au plus une fois ; un mot ne sert pas."
    ),
    "short_mcq": (
        'Dialogue court (1 ou 2 répliques) puis une question. JSON : {"audio": "男：…\\n女：…", "q": "<question>", '
        '"fr": "<traduction du dialogue>", "qfr": "<traduction de la question>", "options": ["<A>", "<B>", "<C>"], '
        '"ofr": ["<trad A>", "<trad B>", "<trad C>"], "answer": "A|B|C"}. Options courtes en chinois.'
    ),
    "long_mcq": (
        'Dialogue de 4 ou 5 répliques (男/女 alternés) puis une question. Même JSON que short_mcq : '
        '{"audio", "q", "fr", "qfr", "options", "ofr", "answer"}.'
    ),
    "passage_mcq": (
        'Une seule personne parle (2 à 4 phrases), puis une question. JSON : {"audio": "<texte sans 男/女>", '
        '"q", "fr", "qfr", "options", "ofr", "answer"}.'
    ),
    "passage_judge": (
        'Une personne dit 1 ou 2 phrases ; une phrase ★ à juger vraie ou fausse. JSON : {"audio": "<texte>", '
        '"fr": "<traduction>", "statement": "<phrase ★>", "sfr": "<traduction>", "answer": true|false}. '
        "La phrase ★ reformule (ne recopie pas) ; environ la moitié sont fausses."
    ),
    "char_pinyin": (
        'Phrase avec un caractère manquant donné en pinyin. JSON : {"sentence": "<phrase avec （pīnyīn） à la place '
        'du caractère>", "answer": "<le caractère>", "fr": "<traduction>"}. Un seul caractère manquant, fréquent au niveau.'
    ),
    "reorder": (
        'Mots en désordre à remettre en phrase. JSON : {"words": "<4 à 6 morceaux séparés par des espaces, mélangés>", '
        '"answer": "<la phrase avec ponctuation>", "alt": ["<autre ordre correct éventuel>"], "fr": "<traduction>"}. '
        "Les morceaux recomposent exactement la phrase."
    ),
    "read_pic_match": (
        'Lecture (pas d\'audio). Série de 5 phrases et 6 images. JSON : {"options": ["<image A>", ..., "<image F>"], '
        '"items": [{"text": "<phrase en chinois>", "fr": "<traduction>", "answer": "A-F"} × 5]}. Chaque image sert '
        "au plus une fois ; une image ne sert pas. Images décrites en français, chacune correspond clairement à une seule phrase."
    ),
    "read_match": (
        'Lecture. Série de 5 phrases et 6 phrases A–F : chaque phrase va avec une seule autre (une question et sa '
        'réponse, ou deux répliques qui se suivent). JSON : {"options": ["<phrase A>", ..., "<phrase F>"], '
        '"ofr": ["<trad A>", ..., "<trad F>"], "items": [{"text": "<phrase>", "fr": "<traduction>", "answer": "A-F"} × 5]}. '
        "Une option ne sert pas et ne va avec aucune phrase."
    ),
    "word_fill": (
        'Lecture. Série de 5 phrases à trou et 6 mots. JSON : {"options": ["<mot A>", ..., "<mot F>"], "items": '
        '[{"text": "<phrase avec （ ） à la place du mot>", "fr": "<traduction de la phrase complète>", "answer": "A-F"} × 5]}. '
        "Un seul mot convient à chaque trou ; un mot ne sert pas. Au niveau 3, les phrases peuvent être des dialogues "
        '"A：…\\nB：…" (le trou dans une des deux répliques).'
    ),
    "read_mcq": (
        'Lecture. Un petit texte (1 à 3 phrases) puis une question ★. JSON : {"text": "<texte>", "q": "<question, '
        'ou début de phrase à compléter terminé par ：>", "fr": "<traduction du texte>", "qfr": "<traduction de la '
        'question>", "options": ["<A>", "<B>", "<C>"], "ofr": ["<trad A>", "<trad B>", "<trad C>"], "answer": "A|B|C"}. '
        "La bonne réponse reformule le texte, les autres sont plausibles mais fausses."
    ),
    "read_passage": (
        'Lecture. Un texte de 4 à 6 phrases puis 2 questions ★. JSON : {"text": "<texte>", "fr": "<traduction>", '
        '"items": [{"q": "<question>", "qfr": "<traduction>", "options": ["<A>", "<B>", "<C>"], "ofr": ["…", "…", "…"], '
        '"answer": "A|B|C"} × 2]}.'
    ),
    "make_sentence": (
        'Mot imposé pour écrire une phrase. JSON : {"word": "<mot du niveau>", "reference": "<phrase modèle qui le '
        'contient>", "fr": "<traduction de la phrase modèle>"}.'
    ),
    # HSK 4-5
    "passage_group": (
        'Un enregistrement (un texte dit par une personne, ou un dialogue "男：…\\n女：…" de 5 à 8 répliques) puis 2 ou 3 '
        'questions. JSON : {"audio": "<texte ou dialogue>", "fr": "<traduction>", "items": [{"q": "<question en chinois>", '
        '"qfr": "<traduction>", "options": ["<A>", "<B>", "<C>", "<D>"], "answer": "A-D"} × 2 ou 3]}. Les questions '
        "portent sur des passages différents ; la bonne réponse reformule l'enregistrement."
    ),
    "cloze": (
        'Lecture. Un texte de 5 à 8 phrases avec 3 ou 4 trous numérotés （1）（2）（3）… dans l\'ordre. JSON : '
        '{"text": "<texte avec （1）, （2）…>", "fr": "<traduction du texte complet>", "items": [{"options": ["<A>", '
        '"<B>", "<C>", "<D>"], "answer": "A-D"} pour chaque trou, dans l\'ordre]}. Les options sont des mots ou des '
        "morceaux de phrase (au HSK 4 : trois morceaux de phrase A, B, C) ; une seule convient au sens et à la grammaire."
    ),
    "order": (
        'Lecture. Un petit texte cohérent coupé en morceaux à remettre dans l\'ordre. JSON : {"segments": ["<morceau 1>", '
        '"<morceau 2>", …] DANS LE BON ORDRE, "fr": "<traduction du texte>"}. L\'ordre doit être le seul possible '
        "(mots de liaison, pronoms, chronologie) ; aucun morceau ne doit pouvoir commencer le texte à part le premier."
    ),
    "pic_sentence": (
        'Écriture. Une image (décrite en français) et un mot du niveau : l\'apprenant écrit une phrase avec le mot sur '
        'l\'image. JSON : {"picture": "<scène concrète décrite en français, 8 à 15 mots>", "word": "<mot>", "reference": '
        '"<phrase modèle qui contient le mot et décrit l\'image>", "fr": "<traduction de la phrase modèle>"}.'
    ),
    "essay": (
        'Écriture. Sujet de rédaction. JSON : {"kind": "topic|words|pictures", "prompt": "<consigne en français, une '
        'phrase>", "words": ["<mot>", …] (5 mots du niveau si kind = words, sinon []), "scenes": ["<image décrite en '
        'français>", …] (si kind = pictures : 4 images qui racontent une histoire, ou 1 image ; sinon []), "min_chars": '
        "<nombre minimum de caractères>}. Sujets de la vie courante ou d'opinion, adaptés au niveau."
    ),
}

# HSK 6 (new format): what each part asks for, by item type and kind.
L6_NOTES: dict[str, dict[str, str]] = {
    "passage_mcq": {"": "HSK 6 : une information de 80 à 120 caractères, comme à la radio ; la question est toujours "
                        "« 下列哪项与原文内容相符？ » et une seule des quatre phrases dit la même chose que le texte."},
    "passage_group": {
        "talk": "HSK 6 : un texte de 200 à 300 caractères dit par une seule personne (science, histoire, société), sans 男： ni 女：, et QUATRE questions.",
        "interview": "HSK 6 : une interview de 8 à 12 répliques entre une journaliste (女：) et son invité (男：), et QUATRE questions.",
    },
    "cloze": {
        "words": "HSK 6 : un texte de 350 à 450 caractères avec DIX trous （1） à （10） ; quatre mots par trou.",
        "sentences": 'HSK 6 : un texte de 300 à 400 caractères avec CINQ trous. Pas de "items" : donne "options", six phrases '
                     'dans une seule liste (les cinq premières dans l\'ordre des trous, la sixième en trop), et "ofr", leurs traductions.',
    },
    "read_passage": {"": "HSK 6 : un texte de 350 à 450 caractères et QUATRE questions."},
    "essay": {
        "practical": 'kind = practical : un écrit utile (annonce, lettre, message, avis) avec ce qu\'il doit contenir ; "words" et "scenes" vides.',
        "argument": 'kind = argument : une question de société sur laquelle donner et défendre son avis ; "words" et "scenes" vides.',
    },
}

# Added to the request for levels 4-5 (and for parts whose shape depends on the paper).
LEVEL45_NOTE = "À partir du HSK 4 : quatre réponses A, B, C, D (au lieu de trois) ; textes plus longs et plus riches qu'au HSK 3."


def part_note(item_type: str, version: str, level: int, kind: str | None, english: bool) -> str:
    """What the official paper expects for this part, beyond the item's general format."""
    notes = []
    if level >= 4 and item_type not in ("order", "pic_sentence", "essay", "reorder"):
        notes.append(EN.LEVEL45_NOTE if english else LEVEL45_NOTE)
    if item_type == "order":
        five = level >= 5 and version == "3.0"
        notes.append(
            (EN.ORDER_FIVE if five else EN.ORDER_THREE) if english else (
                "Cinq paragraphes de 2 à 3 phrases (une petite histoire ou un article)." if five
                else "Trois phrases (ou morceaux de phrase) qui forment un petit texte."
            )
        )
    if item_type == "cloze" and level == 4:
        notes.append(EN.CLOZE_L4 if english else "HSK 4 : trois morceaux de phrase A, B, C par trou (pas de D).")
    if level >= 6 and item_type in L6_NOTES:
        notes.append((EN.L6_NOTES if english else L6_NOTES)[item_type].get(kind or "", ""))
    if item_type == "essay":
        target = {
            ("3.0", 4, "topic"): 80,
            ("3.0", 5, "pictures"): 100,
            ("3.0", 5, "topic"): 200,
            ("3.0", 6, "practical"): 150,
            ("3.0", 6, "argument"): 300,
        }.get((version, level, kind or "topic"), 80)
        notes.append(EN.essay_note(kind or "topic", target) if english else f"kind = {kind or 'topic'}, min_chars = {target}.")
    return " ".join(n for n in notes if n)

EXERCISE_SYSTEM_PROMPT = """Tu es un concepteur d'épreuves du HSK (汉语水平考试) qui écrit des questions d'entraînement pour des apprenants francophones.

Règles :
- Respecte exactement le format de la partie demandée, comme dans les vrais sujets officiels.
- N'utilise QUE le vocabulaire de la liste du niveau fournie (et des mots plus simples) ; prénoms courants autorisés (王, 李, 小明…).
- Phrases naturelles et courtes, situations de la vie quotidienne, comme dans les sujets HSK.
- Les mauvaises réponses sont plausibles mais clairement fausses d'après l'audio.
- Varie les sujets, les structures et la position de la bonne réponse.
- Traductions françaises exactes et naturelles.
- Réponds UNIQUEMENT avec du JSON valide : {"items": [ ... ]}, sans texte autour."""


def generate_exercises(
    *,
    item_type: str,
    version: str,
    level: int,
    count: int,
    vocabulary: list[str],
    avoid: list[str],
    kind: str | None = None,
) -> tuple[list[dict[str, Any]], LLMUsage]:
    """Ask Claude for `count` new items of `item_type` (authoring JSON, not validated yet)."""
    client = _get_client()
    english = _english()
    note = part_note(item_type, version, level, kind, english)
    if english:
        guide = EN.EXERCISE_FORMAT_GUIDE[item_type] + (f" {note}" if note else "")
        user_msg = EN.exercises_user(version, level, guide, count, avoid)
        vocab_block = EN.vocabulary_block(version, level, vocabulary)
    else:
        user_msg = (
            f"Examen : HSK {version}, niveau {level}.\n"
            f"Partie : {EXERCISE_FORMAT_GUIDE[item_type]}{' ' + note if note else ''}\n"
            f"Écris {count} item(s) différents.\n"
        )
        if avoid:
            user_msg += "Déjà utilisés (ne pas répéter) :\n" + "\n".join(f"- {a}" for a in avoid[:30]) + "\n"
        vocab_block = f"Vocabulaire autorisé (HSK {version}, niveaux 1 à {level}) :\n" + "、".join(vocabulary)
    try:
        message = _create(
            client,
            model=get_model_id(),
            max_tokens=6000,
            system=[
                {"type": "text", "text": EN.EXERCISE_SYSTEM_PROMPT if english else EXERCISE_SYSTEM_PROMPT},
                {"type": "text", "text": vocab_block, "cache_control": {"type": "ephemeral"}},
            ],
            messages=[{"role": "user", "content": user_msg}],
        )
    except APIError as exc:
        raise RuntimeError(f"Anthropic API error: {exc}") from exc
    raw_text = "".join(block.text for block in message.content if getattr(block, "type", None) == "text")
    try:
        payload = _extract_json(raw_text)
    except json.JSONDecodeError as exc:
        raise RuntimeError(tr("The model did not return usable questions.", "Le modèle n'a pas renvoyé de questions exploitables.")) from exc
    items = payload.get("items") if isinstance(payload, dict) else None
    if not isinstance(items, list):
        raise RuntimeError(tr("The model did not return usable questions.", "Le modèle n'a pas renvoyé de questions exploitables."))
    usage = LLMUsage(
        input_tokens=int(getattr(message.usage, "input_tokens", 0) or 0),
        output_tokens=int(getattr(message.usage, "output_tokens", 0) or 0),
    )
    return [i for i in items if isinstance(i, dict)], usage


SENTENCE_CHECK_PROMPT = """Tu corriges la partie « 用词造句 » (écrire une phrase avec le mot donné) du HSK pour un apprenant francophone.

On te donne le niveau, le mot imposé et la phrase de l'apprenant. Réponds UNIQUEMENT en JSON :
{"correct": true|false, "uses_word": true|false, "corrected": "<la phrase corrigée (identique si correcte)>", "pinyin": "<pinyin de la phrase corrigée, tons en diacritiques>", "translation": "<traduction française de la phrase corrigée>", "explanation": "<en français, 1 à 3 phrases : ce qui va, ce qui ne va pas>", "model": "<si correct = false : une phrase modèle, sinon chaîne vide>", "model_pinyin": "<pinyin de la phrase modèle, ou vide>", "model_translation": "<traduction française de la phrase modèle, ou vide>"}

- "correct" = phrase grammaticale, naturelle, complète, qui utilise le mot imposé avec un sens correct.
- Sois exigeant sur la grammaire, indulgent sur la richesse : une phrase simple et juste est correcte.
- Si la phrase n'est pas en chinois ou n'utilise pas le mot : correct = false.
- "model" (seulement si correct = false) : une phrase courte et naturelle, du niveau HSK indiqué, qui utilise le mot imposé dans son sens donné ; une autre phrase que la correction si celle-ci s'éloigne trop de ce qu'il fallait faire."""


def check_sentence(*, word: str, sentence: str, level: int, meaning: str | None = None) -> tuple[dict[str, Any], LLMUsage]:
    client = _get_client()
    if _english():
        prompt, content = EN.SENTENCE_CHECK_PROMPT, EN.sentence_user(level, word, meaning, sentence)
    else:
        word_line = f"Mot imposé : {word}" + (f" (sens : {meaning})" if meaning else "")
        prompt, content = SENTENCE_CHECK_PROMPT, f"Niveau : HSK {level}\n{word_line}\nPhrase : {sentence}"
    try:
        message = _create(
            client,
            model=get_model_id(),
            max_tokens=700,
            system=[{"type": "text", "text": prompt, "cache_control": {"type": "ephemeral"}}],
            messages=[{"role": "user", "content": content}],
        )
    except APIError as exc:
        raise RuntimeError(f"Anthropic API error: {exc}") from exc
    raw_text = "".join(block.text for block in message.content if getattr(block, "type", None) == "text")
    try:
        payload = _extract_json(raw_text)
    except json.JSONDecodeError as exc:
        raise RuntimeError(tr("The correction failed.", "La correction a échoué.")) from exc
    result = {
        "correct": bool(payload.get("correct")),
        "uses_word": bool(payload.get("uses_word", word in sentence)),
        "corrected": str(payload.get("corrected") or sentence).strip(),
        "pinyin": str(payload.get("pinyin") or "").strip(),
        "translation": str(payload.get("translation") or "").strip(),
        "explanation": str(payload.get("explanation") or "").strip(),
    }
    # The model sentence is only wanted when the learner's sentence is wrong.
    model = str(payload.get("model") or "").strip() if not result["correct"] else ""
    result["model"] = model
    result["model_pinyin"] = str(payload.get("model_pinyin") or "").strip() if model else ""
    result["model_translation"] = str(payload.get("model_translation") or "").strip() if model else ""
    usage = LLMUsage(
        input_tokens=int(getattr(message.usage, "input_tokens", 0) or 0),
        output_tokens=int(getattr(message.usage, "output_tokens", 0) or 0),
    )
    return result, usage


STRUCTURE_CHECK_PROMPT = """Tu corriges un entraînement à l'épreuve d'écriture du HSK (nouveau format HSK 3.0) pour un apprenant francophone qui prépare l'examen.

On lui a donné une structure grammaticale du programme officiel HSK (ex. « 虽然……，但是…… », « 把…… », « 只有……，才…… ») et il a écrit une phrase avec. Juge surtout l'EMPLOI DE LA STRUCTURE : bonne place des éléments, bon sens (ce que la structure exprime), phrase complète, grammaticale et naturelle, du niveau HSK indiqué.

Réponds UNIQUEMENT en JSON :
{"correct": true|false, "uses_structure": true|false, "corrected": "<la phrase corrigée (identique si correcte)>", "pinyin": "<pinyin de la phrase corrigée, tons en diacritiques>", "translation": "<traduction française de la phrase corrigée>", "explanation": "<en français, 2 à 4 phrases : si la structure est bien employée ou non et pourquoi (place des mots, sens, élément manquant) ; un conseil utile pour l'examen>", "model": "<si correct = false : une phrase modèle courte du niveau HSK indiqué qui emploie la structure, sinon chaîne vide>", "model_pinyin": "<pinyin de la phrase modèle, ou vide>", "model_translation": "<traduction française de la phrase modèle, ou vide>"}

- "correct" = la structure est présente, complète (toutes ses parties, ex. 虽然 ET 但是/可是), bien placée, employée avec son vrai sens, et la phrase est correcte.
- Les variantes prévues par la structure sont acceptées (但是/可是, 才/就…), ainsi que l'omission d'une partie quand elle est vraiment facultative.
- Sois exigeant sur la grammaire et l'emploi de la structure, indulgent sur la richesse : une phrase simple et juste est correcte.
- Si la phrase n'est pas en chinois ou n'utilise pas la structure : correct = false, uses_structure = false."""


def check_structure(*, structure: str, sentence: str, level: int, meaning: str | None = None) -> tuple[dict[str, Any], LLMUsage]:
    client = _get_client()
    if _english():
        prompt, content = EN.STRUCTURE_CHECK_PROMPT, EN.structure_user(level, structure, meaning, sentence)
    else:
        line = f"Structure imposée : {structure}" + (f" (sens : {meaning})" if meaning else "")
        prompt, content = STRUCTURE_CHECK_PROMPT, f"Examen visé : HSK {level}\n{line}\nPhrase : {sentence}"
    try:
        message = _create(
            client,
            model=get_model_id(),
            max_tokens=800,
            system=[{"type": "text", "text": prompt, "cache_control": {"type": "ephemeral"}}],
            messages=[{"role": "user", "content": content}],
        )
    except APIError as exc:
        raise RuntimeError(f"Anthropic API error: {exc}") from exc
    raw_text = "".join(block.text for block in message.content if getattr(block, "type", None) == "text")
    try:
        payload = _extract_json(raw_text)
    except json.JSONDecodeError as exc:
        raise RuntimeError(tr("The correction failed.", "La correction a échoué.")) from exc
    correct = bool(payload.get("correct"))
    model = str(payload.get("model") or "").strip() if not correct else ""
    result = {
        "correct": correct,
        "uses_word": bool(payload.get("uses_structure", True)),
        "corrected": str(payload.get("corrected") or sentence).strip(),
        "pinyin": str(payload.get("pinyin") or "").strip(),
        "translation": str(payload.get("translation") or "").strip(),
        "explanation": str(payload.get("explanation") or "").strip(),
        "model": model,
        "model_pinyin": str(payload.get("model_pinyin") or "").strip() if model else "",
        "model_translation": str(payload.get("model_translation") or "").strip() if model else "",
    }
    usage = LLMUsage(
        input_tokens=int(getattr(message.usage, "input_tokens", 0) or 0),
        output_tokens=int(getattr(message.usage, "output_tokens", 0) or 0),
    )
    return result, usage


CLASSIFIER_SYSTEM_PROMPT = """Tu écris des phrases d'entraînement aux classificateurs (量词) pour des apprenants francophones du HSK.

Chaque phrase est courte (6 à 20 caractères), naturelle, de la vie quotidienne, et contient UN trou : le classificateur, écrit entre accolades, par ex. « 我买了三{本}书。 ».
Pour chaque phrase, donne 3 distracteurs : d'autres classificateurs de la liste fournie, CLAIREMENT FAUX dans cette phrase.
- Jamais un distracteur qui serait aussi acceptable (ex. 个 pour des personnes ou à l'oral, 只/条 pour un chien, 次/回/遍/下 entre eux, 张/把 pour une chaise, un classificateur avec un nom sous-entendu comme « 看了一张 »).
- Le classificateur à trouver et les distracteurs viennent UNIQUEMENT de la liste fournie.
- N'utilise que le vocabulaire autorisé (des noms propres simples sont permis).
- "fr" = traduction française naturelle de la phrase complète : elle est montrée AVANT la réponse pour fixer le sens visé (« une pomme » ≠ « une sorte de pomme »), elle doit donc rendre ce sens sans ambiguïté.
- "ok" = les autres classificateurs tout aussi corrects ici AVEC LE MÊME SENS (ex. 回 pour 次, 条 pour un chien, 个 pour des personnes) ; liste vide s'il n'y en a pas. Ils ne sont jamais dans "wrong".

Réponds UNIQUEMENT en JSON : {"items": [{"zh": "…{量词}…", "wrong": ["…", "…", "…"], "fr": "…", "ok": []}]}"""


def generate_classifier_sentences(
    *,
    version: str,
    level: int,
    classifiers: list[tuple[str, str]],
    focus: str | None,
    count: int,
    vocabulary: list[str],
    avoid: list[str],
) -> tuple[list[dict[str, Any]], LLMUsage]:
    """Ask Claude for `count` fill-in sentences (authoring JSON, validated by the caller)."""
    client = _get_client()
    listing = "\n".join(f"- {hz} : {usage}" for hz, usage in classifiers)
    english = _english()
    if english:
        user_msg = EN.classifier_user(version, level, listing, focus, count, avoid)
        vocab_block = EN.vocabulary_block(version, level, vocabulary)
    else:
        user_msg = f"Examen : HSK {version}, niveau {level}.\nClassificateurs autorisés :\n{listing}\n"
        if focus:
            user_msg += f"Toutes les phrases doivent avoir {focus} comme réponse.\n"
        else:
            user_msg += "Varie les classificateurs à trouver (au moins 6 différents).\n"
        user_msg += f"Écris {count} phrases différentes.\n"
        if avoid:
            user_msg += "Déjà utilisées (ne pas répéter) :\n" + "\n".join(f"- {a}" for a in avoid[:40]) + "\n"
        vocab_block = f"Vocabulaire autorisé (HSK {version}, niveaux 1 à {level}) :\n" + "、".join(vocabulary)
    try:
        message = _create(
            client,
            model=get_model_id(),
            max_tokens=3000,
            system=[
                {"type": "text", "text": EN.CLASSIFIER_SYSTEM_PROMPT if english else CLASSIFIER_SYSTEM_PROMPT},
                {"type": "text", "text": vocab_block, "cache_control": {"type": "ephemeral"}},
            ],
            messages=[{"role": "user", "content": user_msg}],
        )
    except APIError as exc:
        raise RuntimeError(f"Anthropic API error: {exc}") from exc
    raw_text = "".join(block.text for block in message.content if getattr(block, "type", None) == "text")
    try:
        payload = _extract_json(raw_text)
    except json.JSONDecodeError as exc:
        raise RuntimeError(tr("The model did not return usable sentences.", "Le modèle n'a pas renvoyé de phrases exploitables.")) from exc
    items = payload.get("items") if isinstance(payload, dict) else None
    if not isinstance(items, list):
        raise RuntimeError(tr("The model did not return usable sentences.", "Le modèle n'a pas renvoyé de phrases exploitables."))
    usage = LLMUsage(
        input_tokens=int(getattr(message.usage, "input_tokens", 0) or 0),
        output_tokens=int(getattr(message.usage, "output_tokens", 0) or 0),
    )
    return [i for i in items if isinstance(i, dict)], usage
