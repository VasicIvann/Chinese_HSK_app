"""Item types added for HSK 4-5: validation, shuffling, question counting, formats."""

from __future__ import annotations

import random

import pytest

from app.services import exercise_service
from app.services.exercise_schema import ITEM_TYPES, InvalidItem, chinese_texts, normalize, shuffle_item


def test_every_part_of_every_paper_uses_known_types() -> None:
    for version, levels in exercise_service.formats().items():
        # HSK 6 is offered in the new format only.
        assert set(levels) == {"1", "2", "3", "4", "5"} | ({"6"} if version == "3.0" else set()), version
        for level in sorted(set(levels) - {"1", "2", "3"}):
            for section in ("listening", "reading", "writing"):
                parts = levels[level][section]
                assert parts, (version, level, section)
                for part in parts:
                    for item_type, count in exercise_service.part_slots(part):
                        assert item_type in ITEM_TYPES and count > 0


def test_four_choices_from_level_4() -> None:
    raw = {"audio": "男：你去哪儿？\n女：我去图书馆还书。", "q": "女的去哪儿？", "fr": "x", "qfr": "y",
           "options": ["图书馆", "医院", "银行", "机场"], "answer": "A"}
    assert len(normalize(raw, "short_mcq", 4)["options"]) == 4
    with pytest.raises(InvalidItem):
        normalize(raw, "short_mcq", 3)


def test_hsk6_item_kinds() -> None:
    talk = {"audio": "竹子长得很快。", "fr": "x", "items": [{"q": "谁？", "qfr": "y", "options": ["一", "二", "三", "四"], "answer": "A"}] * 4}
    assert normalize(talk, "passage_group", 6)["kind"] == "talk" and "kind" not in normalize(talk, "passage_group", 5)
    assert normalize({**talk, "audio": "女：您好。\n男：你好。"}, "passage_group", 6)["kind"] == "interview"
    gaps = {"text": "他（1），所以（2）。", "fr": "x", "options": ["累了", "睡了", "走了"], "ofr": ["a", "b", "c"]}
    item = normalize(gaps, "cloze", 6)
    assert item["kind"] == "sentences" and [q["answer"] for q in item["items"]] == [0, 1]
    shuffle_item(item, random.Random(4))
    assert [q["options"][q["answer"]] for q in item["items"]] == ["累了", "睡了"]
    assert [q["options_fr"][q["answer"]] for q in item["items"]] == ["a", "b"]


def test_passage_group() -> None:
    raw = {
        "audio": "我叫小王，在一家公司工作。每天早上我坐地铁上班，路上看看新闻。",
        "fr": "Je m'appelle Xiao Wang…",
        "items": [
            {"q": "小王怎么上班？", "qfr": "Comment va-t-il au travail ?", "options": ["坐地铁", "开车", "走路", "骑车"], "answer": "A"},
            {"q": "他在路上做什么？", "qfr": "Que fait-il en route ?", "options": ["看新闻", "听音乐", "睡觉", "打电话"], "answer": "A"},
        ],
    }
    item = normalize(raw, "passage_group", 4)
    assert len(item["items"]) == 2 and exercise_service.questions_in(item) == 2
    raw["items"] = raw["items"][:1]
    with pytest.raises(InvalidItem):
        normalize(raw, "passage_group", 4)


def test_cloze_blanks_are_numbered_and_filled_for_the_vocabulary_check() -> None:
    raw = {
        "text": "我们家楼下新开了一家超市，（1）。很多人都去那儿买东西，（2）。",
        "fr": "Un supermarché a ouvert…",
        "items": [
            {"options": ["卖的东西又新鲜又便宜", "我很少出门", "天气很冷"], "answer": "A"},
            {"options": ["每天晚上人都很多", "我不喜欢", "他是医生"], "answer": "A"},
        ],
    }
    item = normalize(raw, "cloze", 4)
    assert item["text"].count("{") == 2 and exercise_service.questions_in(item) == 2
    assert any("卖的东西又新鲜又便宜" in t and "{" not in t for t in chinese_texts(item))
    raw["text"] = raw["text"].replace("（2）", "")
    with pytest.raises(InvalidItem):
        normalize(raw, "cloze", 4)


def test_order_shuffled_and_scored() -> None:
    three = {"segments": ["我昨天去了书店。", "在那儿买了两本书。", "晚上我就开始看了。"], "fr": "x"}
    item = normalize(three, "order", 4)
    right = item["segments"][:]
    shuffle_item(item, random.Random(1))
    assert item["segments"] != right
    assert [item["segments"][i] for i in item["answer"]] == right
    assert exercise_service.questions_in(item) == 1
    five = {"segments": [f"第{n}段话。" for n in "一二三四五"], "fr": "x"}
    assert exercise_service.questions_in(normalize(five, "order", 5)) == 5


def test_written_types() -> None:
    item = normalize({"picture": "Une femme paie à la caisse.", "word": "结账", "reference": "她在超市结账。", "fr": "Elle paie."}, "pic_sentence", 4)
    assert item["word"] == "结账"
    essay = normalize({"kind": "words", "prompt": "Écris un texte avec ces mots.", "words": ["元旦", "放松", "礼物", "表演", "善良"], "min_chars": 80}, "essay", 5)
    assert essay["min_chars"] == 80 and len(essay["words"]) == 5
    with pytest.raises(InvalidItem):
        normalize({"kind": "pictures", "prompt": "Raconte.", "min_chars": 100}, "essay", 5)


def test_level_5_catalog_and_set(client, seed_quizzes) -> None:
    res = client.post("/v1/auth/register", json={"email": "l5@example.com", "password": "supersecret"})
    headers = {"Authorization": f"Bearer {res.json()['access_token']}"}
    catalog = client.get("/v1/exercises/catalog?section=reading&level=5&version=3.0", headers=headers)
    assert catalog.status_code == 200, catalog.text
    assert [p["part"] for p in catalog.json()["parts"]] == ["R1", "R2", "R3"]


def test_every_level_4_5_paper_can_be_built_from_the_bank(client, seed_quizzes) -> None:
    """A full paper of each section, both versions: the right number of questions per part."""
    res = client.post("/v1/auth/register", json={"email": "papers45@example.com", "password": "supersecret"})
    headers = {"Authorization": f"Bearer {res.json()['access_token']}"}
    for version, levels in (("3.0", (4, 5, 6)), ("2.0", (4, 5))):
        for level in levels:
            for section in ("listening", "reading", "writing"):
                url = f"/v1/exercises/set?section={section}&level={level}&part=all&version={version}"
                paper = client.get(url, headers=headers)
                assert paper.status_code == 200, (version, level, section, paper.text)
                for part in paper.json()["parts"]:
                    got = sum(exercise_service.questions_in(i) for i in part["items"])
                    assert got >= part["count"], (version, level, section, part["part"], got)
                    if part["type"] == "essay" or any(m["type"] == "essay" for m in part.get("mix", [])):
                        kinds = [m.get("kind") for m in part.get("mix", [])] or [part.get("kind")]
                        assert [i["kind"] for i in part["items"]] == kinds


def test_bank_answers_are_shuffled_at_levels_4_5() -> None:
    items = [i for i in exercise_service.bank() if i["level"] >= 4]
    assert {i["answer"] for i in items if i["type"] in ("short_mcq", "long_mcq")} == {0, 1, 2, 3}
    assert {q["answer"] for i in items if i["type"] in ("passage_group", "cloze") and i.get("kind") != "sentences" for q in i["items"]} == {0, 1, 2, 3}
    # HSK 6, sentences to put back: one shared list of six, in the same order for every blank.
    shared = [i for i in items if i.get("kind") == "sentences"]
    assert shared and all(q["options"] == i["items"][0]["options"] and len(q["options"]) == 6 for i in shared for q in i["items"])
    assert all(len({q["answer"] for q in i["items"]}) == 5 for i in shared)
    orders = [i for i in items if i["type"] == "order"]
    assert orders and all(i["answer"] != list(range(len(i["segments"]))) for i in orders)


@pytest.fixture()
def fake_claude(monkeypatch):
    from app.core import config
    from app.services import llm_service
    from tests.fake_anthropic import FakeAnthropic

    monkeypatch.setenv("ANTHROPIC_API_KEY", "sk-fake-test-key")
    config.get_settings.cache_clear()
    fake = FakeAnthropic()
    monkeypatch.setattr(llm_service, "_get_client", lambda: fake)
    yield fake
    config.get_settings.cache_clear()


def _token(client, email: str) -> dict[str, str]:
    res = client.post("/v1/auth/register", json={"email": email, "password": "supersecret"})
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_generate_a_new_order_series_at_level_5(client, seed_quizzes, fake_claude) -> None:
    fake_claude.messages.exercise_response = {
        "items": [
            {"segments": [f"第{n}段。" for n in "一二三四五"], "fr": "Cinq paragraphes."},
            {"segments": [f"第{n}部分。" for n in "一二三四五"], "fr": "Cinq parties."},
        ]
    }
    headers = _token(client, "gen-order@example.com")
    res = client.post(
        "/v1/exercises/generate", headers=headers, json={"section": "reading", "level": 5, "part": "R2", "version": "3.0"}
    )
    assert res.status_code == 200, res.text
    items = res.json()["parts"][0]["items"]
    # Two texts of five paragraphs = ten questions, shown shuffled.
    assert len(items) == 2 and all(i["answer"] != [0, 1, 2, 3, 4] for i in items)
    user_msg = str(fake_claude.messages.create_calls[0]["messages"][0]["content"])
    assert "Five paragraphs" in user_msg


def test_generated_essay_must_be_of_the_kind_the_part_asks(client, seed_quizzes, fake_claude) -> None:
    fake_claude.messages.exercise_response = {
        "items": [
            {"kind": "topic", "prompt": "Write about your hometown.", "words": [], "scenes": [], "min_chars": 200},
        ]
    }
    headers = _token(client, "gen-essay@example.com")
    body = {"section": "writing", "level": 5, "part": "W1", "version": "3.0"}  # W1 = picture story
    res = client.post("/v1/exercises/generate", headers=headers, json=body)
    assert res.status_code == 502  # a topic essay is not a picture story: dropped
    assert "kind = pictures, min_chars = 100" in str(fake_claude.messages.create_calls[0]["messages"][0]["content"])


def test_level_4_generation_asks_for_four_answers(client, seed_quizzes, fake_claude) -> None:
    fake_claude.messages.exercise_response = {
        "items": [
            {
                "audio": "我每天早上坐地铁上班，路上看看新闻。",
                "fr": "I take the metro…",
                "items": [
                    {"q": "他怎么上班？", "qfr": "How?", "options": ["坐地铁", "开车", "走路", "骑车"], "answer": "A"},
                    {"q": "他在路上做什么？", "qfr": "What?", "options": ["看新闻", "听音乐", "睡觉", "打电话"], "answer": "A"},
                ],
            }
        ]
    }
    headers = _token(client, "gen-group@example.com")
    body = {"section": "listening", "level": 4, "part": "L2", "version": "3.0"}
    res = client.post("/v1/exercises/generate", headers=headers, json=body)
    assert res.status_code == 200, res.text
    assert any("four answers A, B, C, D" in str(c["messages"][0]["content"]) for c in fake_claude.messages.create_calls)


def test_grammar_levels_4_to_6_in_both_languages(client, seed_quizzes) -> None:
    headers = _token(client, "grammar45@example.com")
    for level, count, first in ((4, 76, "四01"), (5, 71, "五01"), (6, 67, "六01")):
        en = client.get(f"/v1/grammar?level={level}", headers={**headers, "X-Language": "en"}).json()["points"]
        fr = client.get(f"/v1/grammar?level={level}", headers={**headers, "X-Language": "fr"}).json()["points"]
        assert len(en) == len(fr) == count and en[0]["code"] == first
        assert all(p["quiz"] and len(p["examples"]) >= 2 for p in en)
        assert en[0]["title"] != fr[0]["title"]


def test_structures_follow_the_level_and_the_practice_part_stays_out_of_papers(client, seed_quizzes) -> None:
    headers = _token(client, "structures45@example.com")
    l3 = client.get("/v1/exercises/set?section=writing&level=3&part=W2&version=3.0&words=structures", headers=headers).json()
    assert all(i["level"] <= 3 for p in l3["parts"] for i in p["items"])
    l5 = client.get("/v1/exercises/set?section=writing&level=5&part=W3&version=3.0&words=structures", headers=headers).json()
    items = l5["parts"][0]["items"]
    # Never-practised structures of the set's own level come first.
    assert len(items) == 5 and all(i["level"] == 5 for i in items)
    paper = client.get("/v1/exercises/set?section=writing&level=5&part=all&version=3.0", headers=headers).json()
    assert [p["part"] for p in paper["parts"]] == ["W1", "W2"]
    catalog = client.get("/v1/exercises/catalog?section=writing&level=4&version=2.0", headers=headers).json()
    w3 = next(p for p in catalog["parts"] if p["part"] == "W3")
    assert w3["extra"] is True and w3["word_counts"]["structures"] == 105 - 20


def test_measure_words_of_levels_4_and_5_in_both_languages(client, seed_quizzes) -> None:
    headers = _token(client, "classifiers45@example.com")
    for level, new in ((4, {"部", "篇", "座", "棵", "趟"}), (5, {"朵", "匹", "副", "所", "套"})):
        fr = client.get(f"/v1/classifiers?level={level}", headers={**headers, "X-Language": "fr"}).json()
        en = client.get(f"/v1/classifiers?level={level}", headers={**headers, "X-Language": "en"}).json()
        fr_by = {c["hanzi"]: c for c in fr["classifiers"]}
        en_by = {c["hanzi"]: c for c in en["classifiers"]}
        assert new <= set(fr_by) and new <= {c["hanzi"] for c in fr["classifiers"] if c["level"] == level}
        assert all(en_by[h]["usage"] != fr_by[h]["usage"] for h in new)
        quiz = client.get(f"/v1/classifiers/quiz?mode=fill&level={level}", headers={**headers, "X-Language": "en"}).json()
        assert len(quiz["questions"]) >= 10
    # HSK 2.0 has measure words at levels 4 and 5 too.
    assert len(client.get("/v1/classifiers?level=5&version=2.0", headers=headers).json()["classifiers"]) > 47


def test_writing_topics_for_levels_4_and_5(client, seed_quizzes) -> None:
    headers = _token(client, "topics45@example.com")
    for level in (4, 5):
        fr = client.get(f"/v1/expression/subjects?level={level}", headers={**headers, "X-Language": "fr"}).json()
        en = client.get(f"/v1/expression/subjects?level={level}", headers={**headers, "X-Language": "en"}).json()
        assert len(fr) == len(en) == 12
        assert fr[0]["subject"] != en[0]["subject"] and fr[0]["keywords"] == en[0]["keywords"]
