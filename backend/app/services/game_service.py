"""Coins, chests and cards.

Coins come from studying only: 1 XP = 1 coin. Nothing here can be bought with money, and
nothing gives XP or a place on the leaderboard, so the chests never replace the practice.

- Chests are bought with coins, or won (welcome gift, ranks, quests of the day, families).
- A chest holds cards of four rarities. The odds are public (sent to the app) and so are the
  guarantees: each kind of chest promises a rarity, an epic card comes at the latest every
  EPIC_WITHIN cards and a legendary one every LEGENDARY_WITHIN.
- Spare copies and coins raise a card's level; copies of a card at the top level become coins.

Everything that spends is one conditional UPDATE ("… WHERE coins >= price"), so two tabs or a
double tap can never spend the same coins twice; the wallet row stays locked until the commit.
"""

from __future__ import annotations

import hashlib
import json
import random
from collections import Counter
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.language import current_language
from app.models import (
    ExerciseResult,
    ExpressionAttempt,
    ReviewLog,
    UserCard,
    UserChest,
    UserClaim,
    UserDailyActivity,
    UserWallet,
)
from app.models.progress import UserProgress
from app.services import progress_service
from app.services.exercise_service import WORDS_PER_SET, is_word_practice
from app.services.version_service import get_daily_goal

CARDS_FILE = Path(__file__).resolve().parents[2] / "data" / "cards" / "cards.json"
RARITIES = ("common", "rare", "epic", "legendary")


@dataclass(frozen=True)
class Chest:
    kind: str
    price: int
    cards: int
    odds: tuple[float, float, float, float]  # % per card, in the order of RARITIES
    promise: str  # at least one card of this rarity, or better


CHESTS: dict[str, Chest] = {
    c.kind: c
    for c in (
        Chest("bamboo", 150, 3, (79.0, 18.0, 2.6, 0.4), "common"),
        Chest("lacquer", 400, 6, (66.0, 26.0, 7.0, 1.0), "rare"),
        Chest("jade", 1_000, 10, (48.0, 36.0, 13.5, 2.5), "epic"),
        Chest("dragon", 2_500, 12, (28.0, 42.0, 25.0, 5.0), "legendary"),
    )
}
EPIC_WITHIN = 25
LEGENDARY_WITHIN = 120
# A card the learner does not have yet is this much likelier than one already found.
NEW_CARD_WEIGHT = 2

MAX_LEVEL = 5
# (copies, coins) to go from level n to n + 1.
UPGRADES: dict[str, tuple[tuple[int, int], ...]] = {
    "common": ((2, 50), (4, 100), (8, 200), (12, 400)),
    "rare": ((2, 100), (3, 200), (5, 400), (8, 800)),
    "epic": ((1, 200), (2, 400), (3, 800), (5, 1_500)),
    "legendary": ((1, 400), (1, 800), (2, 1_500), (3, 3_000)),
}
SPARE_COINS = {"common": 10, "rare": 30, "epic": 100, "legendary": 300}
SHOP_PRICES = {"common": 60, "rare": 250, "epic": 900, "legendary": 3_000}

WELCOME_COINS = 150
WELCOME_CHEST = "lacquer"
# XP earned before the chests existed also counts, up to this many coins.
PAST_XP_COINS = 3_000
RANK_CHESTS = {2: "lacquer", 3: "lacquer", 4: "lacquer", 5: "jade", 6: "jade", 7: "jade", 8: "jade"}
TOP_RANK_CHEST = "dragon"  # ranks 9 to 12
FAMILY_COINS = 1_000
FAMILY_CHEST = "jade"

# --- quests of the day ----------------------------------------------------------------------
# key: (target, coins). The first quest is always the daily goal; the two others change.
QUESTS: dict[str, tuple[int, int]] = {
    "goal": (0, 50),  # target = the learner's own daily goal, in XP
    "words": (20, 40),
    "handwriting": (1, 50),
    "speaking": (1, 50),
    "tones": (1, 40),
    "listening": (1, 40),
    "reading": (1, 40),
    "grammar": (1, 40),
    "classifiers": (1, 40),
    "perfect": (1, 60),
    "variety": (3, 60),
}
QUEST_SLOTS = (
    ("words", "handwriting", "speaking", "tones"),
    ("listening", "variety", "reading", "grammar", "perfect", "classifiers"),
)
QUEST_CHEST = "bamboo"


class GameError(ValueError):
    """`code`: coins | chest | card | copies | max_level | quest | claimed | shop."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


@lru_cache(maxsize=1)
def catalogue() -> dict[str, Any]:
    with open(CARDS_FILE, encoding="utf-8") as f:
        data = json.load(f)
    data["by_key"] = {c["key"]: c for c in data["cards"]}
    data["by_rarity"] = {r: [c["key"] for c in data["cards"] if c["rarity"] == r] for r in RARITIES}
    return data


# --- pure rules -----------------------------------------------------------------------------


@dataclass
class Drawn:
    key: str
    rarity: str


def draw(
    chest: Chest, owned: set[str], since_epic: int, since_legendary: int, rng: random.Random
) -> tuple[list[Drawn], int, int]:
    """The cards of one chest, and the two counters afterwards."""
    cards = catalogue()
    rank = {r: i for i, r in enumerate(RARITIES)}
    owned = set(owned)
    drawn: list[Drawn] = []
    for position in range(chest.cards):
        rarity = rng.choices(RARITIES, weights=chest.odds)[0]
        if since_legendary + 1 >= LEGENDARY_WITHIN:
            rarity = "legendary"
        elif since_epic + 1 >= EPIC_WITHIN and rank[rarity] < rank["epic"]:
            rarity = "epic"
        last = position == chest.cards - 1
        if last and all(rank[d.rarity] < rank[chest.promise] for d in drawn) and rank[rarity] < rank[chest.promise]:
            rarity = chest.promise
        keys = cards["by_rarity"][rarity]
        key = rng.choices(keys, weights=[1 if k in owned else NEW_CARD_WEIGHT for k in keys])[0]
        owned.add(key)
        drawn.append(Drawn(key, rarity))
        since_epic = 0 if rank[rarity] >= rank["epic"] else since_epic + 1
        since_legendary = 0 if rarity == "legendary" else since_legendary + 1
    # The best card comes last: it is the one worth waiting for.
    drawn.sort(key=lambda d: rank[d.rarity])
    return drawn, since_epic, since_legendary


def upgrade_cost(rarity: str, level: int) -> tuple[int, int] | None:
    return UPGRADES[rarity][level - 1] if level < MAX_LEVEL else None


def _copies_still_useful(rarity: str, level: int) -> int:
    return sum(copies for copies, _ in UPGRADES[rarity][level - 1 :])


def _daily_random(user_id: int, day: date, salt: str) -> random.Random:
    digest = hashlib.sha256(f"{user_id}:{day.isoformat()}:{salt}".encode()).digest()
    return random.Random(int.from_bytes(digest[:8], "big"))


def quests_of(user_id: int, day: date, swapped: set[str] = frozenset()) -> list[str]:
    """The three quests of a day. A slot moves on by one each day; a swapped quest gives the next one."""
    keys = ["goal"]
    for slot, options in enumerate(QUEST_SLOTS):
        at = (day.toordinal() + user_id * (slot + 3)) % len(options)
        while options[at] in swapped:
            at = (at + 1) % len(options)
        keys.append(options[at])
    return keys


def shop_of(user_id: int, day: date) -> list[str]:
    """Three cards sold today: a common, a rare, and an epic one (a legendary one on Sundays)."""
    rng = _daily_random(user_id, day, "shop")
    top = "legendary" if day.weekday() == 6 else "epic"
    return [rng.choice(catalogue()["by_rarity"][rarity]) for rarity in ("common", "rare", top)]


# --- wallet ---------------------------------------------------------------------------------


def _wallet(db: Session, progress: UserProgress) -> UserWallet:
    """The wallet with the coins of every XP earned so far. Created with the welcome gift."""
    user_id = progress.user_id
    wallet = db.get(UserWallet, user_id)
    if wallet is None:
        try:
            with db.begin_nested():
                wallet = UserWallet(
                    user_id=user_id,
                    coins=WELCOME_COINS + min(progress.xp, PAST_XP_COINS),
                    xp_counted=progress.xp,
                    since_epic=0,
                    since_legendary=0,
                    chests_opened=0,
                    waiting=1,
                )
                db.add(wallet)
                db.flush()
                db.add(UserChest(user_id=user_id, kind=WELCOME_CHEST, count=1))
            return wallet
        except IntegrityError:  # another tab created it at the same moment
            wallet = db.get(UserWallet, user_id)
            if wallet is None:
                raise
    if progress.xp > wallet.xp_counted:
        db.execute(
            update(UserWallet)
            .where(UserWallet.user_id == user_id, UserWallet.xp_counted < progress.xp)
            .values(coins=UserWallet.coins + progress.xp - UserWallet.xp_counted, xp_counted=progress.xp)
            .execution_options(synchronize_session=False)
        )
        db.refresh(wallet)
    return wallet


def badge(db: Session, progress: UserProgress) -> dict[str, int]:
    """What the top bar shows."""
    wallet = _wallet(db, progress)
    return {"coins": wallet.coins, "chests": wallet.waiting}


def pay(db: Session, progress: UserProgress, coins: int) -> None:
    """Takes coins from a learner (a gift). GameError("coins") when there are not enough."""
    _wallet(db, progress)
    _spend(db, progress.user_id, coins)


def receive_coins(db: Session, progress: UserProgress, coins: int) -> None:
    _wallet(db, progress)
    _earn(db, progress.user_id, coins)


def _spend(db: Session, user_id: int, coins: int) -> None:
    done = db.execute(
        update(UserWallet)
        .where(UserWallet.user_id == user_id, UserWallet.coins >= coins)
        .values(coins=UserWallet.coins - coins)
        .execution_options(synchronize_session=False)
    )
    if done.rowcount != 1:
        raise GameError("coins")


def _earn(db: Session, user_id: int, coins: int = 0, chest: str | None = None) -> None:
    if chest:
        row = db.get(UserChest, (user_id, chest))
        if row is None:
            try:
                with db.begin_nested():
                    db.add(UserChest(user_id=user_id, kind=chest, count=0))
            except IntegrityError:
                pass
        db.execute(
            update(UserChest)
            .where(UserChest.user_id == user_id, UserChest.kind == chest)
            .values(count=UserChest.count + 1)
            .execution_options(synchronize_session=False)
        )
    db.execute(
        update(UserWallet)
        .where(UserWallet.user_id == user_id)
        .values(coins=UserWallet.coins + coins, waiting=UserWallet.waiting + (1 if chest else 0))
        .execution_options(synchronize_session=False)
    )


def _claim(db: Session, user_id: int, key: str) -> bool:
    """Records a reward. False when it was already collected."""
    try:
        with db.begin_nested():
            db.add(UserClaim(user_id=user_id, key=key))
        return True
    except IntegrityError:
        return False


# --- actions --------------------------------------------------------------------------------


def open_chest(db: Session, user_id: int, kind: str, *, buy: bool, rng: random.Random | None = None) -> dict[str, Any]:
    chest = CHESTS.get(kind)
    if chest is None:
        raise GameError("chest")
    _wallet(db, progress_service.get_progress(db, user_id))
    if buy:
        _spend(db, user_id, chest.price)
    else:
        taken = db.execute(
            update(UserChest)
            .where(UserChest.user_id == user_id, UserChest.kind == kind, UserChest.count > 0)
            .values(count=UserChest.count - 1)
            .execution_options(synchronize_session=False)
        )
        if taken.rowcount != 1:
            raise GameError("chest")
        db.execute(
            update(UserWallet)
            .where(UserWallet.user_id == user_id)
            .values(waiting=UserWallet.waiting - 1)
            .execution_options(synchronize_session=False)
        )
    # The UPDATE above holds the wallet row: chests of one learner open one after the other.
    db.expire_all()
    wallet = db.get(UserWallet, user_id)
    cards = {row.card_key: row for row in db.scalars(select(UserCard).where(UserCard.user_id == user_id))}
    drawn, wallet.since_epic, wallet.since_legendary = draw(
        chest, set(cards), wallet.since_epic, wallet.since_legendary, rng or random.SystemRandom()
    )
    wallet.chests_opened += 1
    out = []
    for d in drawn:
        out.append(_receive(db, user_id, wallet, cards, d.key))
    db.flush()
    return {"kind": kind, "cards": out, "coins": wallet.coins}


def _receive(db: Session, user_id: int, wallet: UserWallet, cards: dict[str, UserCard], key: str) -> dict[str, Any]:
    """Adds one copy of a card. Copies that can no longer serve become coins."""
    card = catalogue()["by_key"][key]
    row = cards.get(key)
    new = row is None
    refund = 0
    if row is None:
        row = UserCard(user_id=user_id, card_key=key, level=1, copies=0)
        db.add(row)
        cards[key] = row
    elif row.copies >= _copies_still_useful(card["rarity"], row.level):
        refund = SPARE_COINS[card["rarity"]]
        wallet.coins += refund
    else:
        row.copies += 1
    return {**_public(card, row), "new": new, "refund": refund}


def upgrade(db: Session, user_id: int, key: str) -> dict[str, Any]:
    card = catalogue()["by_key"].get(key)
    row = db.get(UserCard, (user_id, key)) if card else None
    if card is None or row is None:
        raise GameError("card")
    cost = upgrade_cost(card["rarity"], row.level)
    if cost is None:
        raise GameError("max_level")
    copies, coins = cost
    if row.copies < copies:
        raise GameError("copies")
    _wallet(db, progress_service.get_progress(db, user_id))
    _spend(db, user_id, coins)
    done = db.execute(
        update(UserCard)
        .where(
            UserCard.user_id == user_id,
            UserCard.card_key == key,
            UserCard.level == row.level,
            UserCard.copies >= copies,
        )
        .values(level=UserCard.level + 1, copies=UserCard.copies - copies)
        .execution_options(synchronize_session=False)
    )
    if done.rowcount != 1:  # another tab was faster: the coins come back with the rollback
        raise GameError("copies")
    db.expire_all()
    return _public(card, db.get(UserCard, (user_id, key)))


def buy_card(db: Session, user_id: int, key: str, now: datetime | None = None) -> dict[str, Any]:
    progress = progress_service.get_progress(db, user_id)
    day = progress_service.local_today(progress.timezone, now)
    if key not in shop_of(user_id, day):
        raise GameError("shop")
    _wallet(db, progress)
    # Paid first: a purchase refused for lack of coins must leave the offer open.
    _spend(db, user_id, SHOP_PRICES[catalogue()["by_key"][key]["rarity"]])
    if not _claim(db, user_id, f"shop:{day.isoformat()}:{key}"):
        raise GameError("claimed")
    db.expire_all()
    wallet = db.get(UserWallet, user_id)
    row = db.get(UserCard, (user_id, key))
    out = _receive(db, user_id, wallet, {key: row} if row else {}, key)
    db.flush()
    return out


def set_showcase(db: Session, user_id: int, key: str | None) -> None:
    if key is not None and db.get(UserCard, (user_id, key)) is None:
        raise GameError("card")
    _wallet(db, progress_service.get_progress(db, user_id)).showcase = key


# --- quests ---------------------------------------------------------------------------------


def _day_start_utc(day: date, tz: str) -> datetime:
    start = datetime(day.year, day.month, day.day, tzinfo=ZoneInfo(tz))
    return start.astimezone(timezone.utc).replace(tzinfo=None)


def _quest_values(db: Session, progress: UserProgress, day: date) -> dict[str, int]:
    """What was done today, behind each quest."""
    user_id = progress.user_id
    since = _day_start_utc(day, progress.timezone)
    sets: Counter[str] = Counter()
    singles: Counter[str] = Counter()  # words practised from the vocabulary quiz
    perfect = 0
    for section, part, score, total in db.execute(
        select(ExerciseResult.section, ExerciseResult.part_key, ExerciseResult.score, ExerciseResult.total).where(
            ExerciseResult.user_id == user_id, ExerciseResult.created_at >= since
        )
    ):
        if is_word_practice(part):
            singles[section] += 1
            continue
        sets[section] += 1
        perfect += total >= 5 and score >= total
    for section, count in singles.items():
        if count >= WORDS_PER_SET:
            sets[section] += count // WORDS_PER_SET
    # The other counts in one round trip.
    words, texts, xp = db.execute(
        select(
            select(func.count())
            .select_from(ReviewLog)
            .where(ReviewLog.user_id == user_id, ReviewLog.reviewed_at >= since)
            .scalar_subquery(),
            select(func.count())
            .select_from(ExpressionAttempt)
            .where(ExpressionAttempt.user_id == user_id, ExpressionAttempt.created_at >= since)
            .scalar_subquery(),
            select(func.max(UserDailyActivity.xp))
            .where(UserDailyActivity.user_id == user_id, UserDailyActivity.day == day)
            .scalar_subquery(),
        )
    ).one()
    return {
        **{key: sets[key] for key in QUESTS if key in sets},
        "goal": min(int(xp or 0), progress_service.DAILY_CAP),
        "words": int(words or 0),
        "perfect": perfect,
        "variety": len(sets) + bool(words) + bool(texts),
    }


def _quests(db: Session, progress: UserProgress, day: date, claims: set[str]) -> dict[str, Any]:
    prefix = f"quest:{day.isoformat()}:"
    swap_prefix = f"swap:{day.isoformat()}:"
    swapped = {c.removeprefix(swap_prefix) for c in claims if c.startswith(swap_prefix)}
    values = _quest_values(db, progress, day)
    items = []
    for key in quests_of(progress.user_id, day, swapped):
        target, coins = QUESTS[key]
        if key == "goal":
            target = get_daily_goal(db, progress.user_id)
        value = min(values.get(key, 0), target)
        items.append(
            {
                "key": key,
                "value": value,
                "target": target,
                "coins": coins,
                "done": value >= target,
                "claimed": prefix + key in claims,
            }
        )
    tomorrow = _day_start_utc(day + timedelta(days=1), progress.timezone)
    return {
        "items": items,
        "chest": {"kind": QUEST_CHEST, "claimed": prefix + "all" in claims},
        "can_swap": not swapped,
        "next_at": tomorrow.isoformat() + "Z",
    }


def _claims(db: Session, user_id: int) -> set[str]:
    return set(db.scalars(select(UserClaim.key).where(UserClaim.user_id == user_id)))


def claim_quest(db: Session, user_id: int, key: str, now: datetime | None = None) -> dict[str, Any]:
    """Collects the coins of a finished quest; the third one also gives the chest of the day."""
    progress = progress_service.get_progress(db, user_id)
    day = progress_service.local_today(progress.timezone, now)
    claims = _claims(db, user_id)
    items = _quests(db, progress, day, claims)["items"]
    quest = next((q for q in items if q["key"] == key), None)
    if quest is None or not quest["done"]:
        raise GameError("quest")
    _wallet(db, progress)
    if not _claim(db, user_id, f"quest:{day.isoformat()}:{key}"):
        raise GameError("claimed")
    everything = all(q["claimed"] or q["key"] == key for q in items)
    chest = QUEST_CHEST if everything and _claim(db, user_id, f"quest:{day.isoformat()}:all") else None
    _earn(db, user_id, quest["coins"], chest)
    return {"coins": quest["coins"], "chest": chest}


def swap_quest(db: Session, user_id: int, key: str, now: datetime | None = None) -> None:
    """Another quest instead of this one, once a day (no microphone at hand, for example)."""
    progress = progress_service.get_progress(db, user_id)
    day = progress_service.local_today(progress.timezone, now)
    quests = _quests(db, progress, day, _claims(db, user_id))
    quest = next((q for q in quests["items"] if q["key"] == key), None)
    if quest is None or key == "goal" or quest["claimed"] or not quests["can_swap"]:
        raise GameError("quest")
    _claim(db, user_id, f"swap:{day.isoformat()}:{key}")


def claim_family(db: Session, user_id: int, family: str) -> dict[str, Any]:
    keys = {c["key"] for c in catalogue()["cards"] if c["family"] == family}
    owned = set(db.scalars(select(UserCard.card_key).where(UserCard.user_id == user_id)))
    if not keys or not keys <= owned:
        raise GameError("quest")
    _wallet(db, progress_service.get_progress(db, user_id))
    if not _claim(db, user_id, f"family:{family}"):
        raise GameError("claimed")
    _earn(db, user_id, FAMILY_COINS, FAMILY_CHEST)
    return {"coins": FAMILY_COINS, "chest": FAMILY_CHEST}


def _rank_chests(db: Session, progress: UserProgress, claims: set[str]) -> list[dict[str, Any]]:
    """One chest for each rank reached, given at the next visit of the page."""
    given = []
    for index in range(2, progress_service.rank_index(progress.xp) + 2):
        key = f"rank:{index}"
        if key in claims or not _claim(db, progress.user_id, key):
            continue
        kind = RANK_CHESTS.get(index, TOP_RANK_CHEST)
        _earn(db, progress.user_id, 0, kind)
        given.append({"rank": progress_service.RANKS[index - 1][0], "kind": kind})
    return given


# --- read model -----------------------------------------------------------------------------


def _public(card: dict[str, Any], row: UserCard | None) -> dict[str, Any]:
    lang = current_language()
    level = row.level if row else 0
    cost = upgrade_cost(card["rarity"], level) if level else None
    return {
        "key": card["key"],
        "family": card["family"],
        "hanzi": card["hanzi"],
        "pinyin": card["pinyin"],
        "rarity": card["rarity"],
        "meaning": card["meaning"][lang],
        "note": card["note"][lang],
        "level": level,
        "copies": row.copies if row else 0,
        "need": cost[0] if cost else None,
        "cost": cost[1] if cost else None,
    }


def showcases(db: Session, user_ids: list[int]) -> dict[int, dict[str, Any]]:
    """The card each learner shows on the leaderboard."""
    rows = db.execute(
        select(UserWallet.user_id, UserCard)
        .join(UserCard, (UserCard.user_id == UserWallet.user_id) & (UserCard.card_key == UserWallet.showcase))
        .where(UserWallet.user_id.in_(user_ids))
    ).all()
    out = {}
    for user_id, row in rows:
        card = catalogue()["by_key"].get(row.card_key)
        if card:
            public = _public(card, row)
            out[user_id] = {k: public[k] for k in ("key", "hanzi", "pinyin", "rarity", "meaning", "level")}
    return out


def state(db: Session, user_id: int, now: datetime | None = None) -> dict[str, Any]:
    progress = progress_service.get_progress(db, user_id)
    day = progress_service.local_today(progress.timezone, now)
    _wallet(db, progress)
    claims = _claims(db, user_id)
    gifts = _rank_chests(db, progress, claims)
    quests = _quests(db, progress, day, claims)
    db.flush()
    db.expire_all()
    wallet = db.get(UserWallet, user_id)
    owned = {row.card_key: row for row in db.scalars(select(UserCard).where(UserCard.user_id == user_id))}
    chests = dict(db.execute(select(UserChest.kind, UserChest.count).where(UserChest.user_id == user_id)).all())
    data = catalogue()
    lang = current_language()
    cards = [_public(card, owned.get(card["key"])) for card in data["cards"]]
    found = Counter(c["family"] for c in cards if c["level"])
    size = Counter(c["family"] for c in cards)
    return {
        "coins": wallet.coins,
        "chests": [
            {
                "kind": c.kind,
                "price": c.price,
                "cards": c.cards,
                "odds": dict(zip(RARITIES, c.odds)),
                "promise": c.promise,
                "owned": chests.get(c.kind, 0),
            }
            for c in CHESTS.values()
        ],
        "guarantees": {
            "epic": EPIC_WITHIN - wallet.since_epic,
            "legendary": LEGENDARY_WITHIN - wallet.since_legendary,
        },
        "chests_opened": wallet.chests_opened,
        "gifts": gifts,
        "quests": quests,
        "shop": [
            {
                "key": key,
                "price": SHOP_PRICES[data["by_key"][key]["rarity"]],
                "bought": f"shop:{day.isoformat()}:{key}" in claims,
            }
            for key in shop_of(user_id, day)
        ],
        "families": [
            {
                "key": f["key"],
                "hanzi": f["hanzi"],
                "pinyin": f["pinyin"],
                "name": f["name"][lang],
                "found": found[f["key"]],
                "total": size[f["key"]],
                "claimed": f"family:{f['key']}" in claims,
            }
            for f in data["families"]
        ],
        "family_reward": {"coins": FAMILY_COINS, "chest": FAMILY_CHEST},
        "cards": cards,
        "max_level": MAX_LEVEL,
        "showcase": wallet.showcase,
    }


__all__ = [
    "CHESTS",
    "GameError",
    "badge",
    "buy_card",
    "catalogue",
    "claim_family",
    "claim_quest",
    "draw",
    "open_chest",
    "quests_of",
    "set_showcase",
    "shop_of",
    "showcases",
    "state",
    "swap_quest",
    "upgrade",
]
