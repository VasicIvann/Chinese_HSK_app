# Coins, chests and cards

Rules: `backend/app/services/game_service.py` (tests: `backend/tests/test_game.py`). Cards: `backend/data/cards/cards.json`
(174 cards: the 12 animals of the zodiac and 9 families of 18, texts in English and French). Interface: `frontend/components/game/`, styles in `frontend/app/game.css`.

- **Coins** come from practice only: 1 XP = 1 coin, paid when the account is next read (`xp_counted`). Nothing can be bought
  with money, and nothing gives XP or a better place on the leaderboard. Keep it that way: chance-based rewards sold for money
  are regulated or banned in several countries, and learners can be minors.
- **Chests**: price, number of cards, odds and promise are in `CHESTS`; the app shows them as they are. An epic card comes
  within 25 cards at the latest, a legendary one within 120. The best card of a chest is always shown last.
- **Economy**, checked by simulation: with 440 coins a day (about 300 XP and the quests), half the collection in twelve days,
  130 cards in a month, 160 in three months, all 174 in about a year; the first silver frames within a month, the first gold
  ones in the third, imperial ones from the fifth or sixth. Change prices, odds and copies together, and simulate again.
- **Levels**: spare copies and coins raise a card; its character is written by hand first (from memory from level 3).
  Each level gives the card a richer frame, around the same picture: none, bronze, silver, gold, then the imperial one with
  its two dragons (`frontend/public/card-art/frame-<level>.webp`, drawn by `docs/card-art/frames.py`). A frame stands out of
  the card by 7 % of its width: leave that much room around a card.
- **Quests**: the daily goal and two others that change every day; one can be swapped a day (no microphone at hand).
- Chests are also given at sign-up, for each rank, for the three quests of a day and for a complete family (`user_claims`
  makes sure of once only).
- **Pictures**: each card has its own picture behind the word, `frontend/public/card-art/<family>-<name>.webp` (552 × 773).
  They are 3D scenes made for this site with Blender, from the scripts of `docs/card-art/`, so nothing is borrowed from
  another work. The word keeps the shape and colour of its rarity; a thin edge of paper and a veil keep it readable. For
  that to hold: light scenes for common and rare cards, night scenes for epic ones, gold for legendary ones, and nothing
  important under the text (bottom quarter). Without the picture, the motif of the family shows.
- Adding a card: add it to `cards.json`, then its strokes to `frontend/public/strokes/<code point>.json` and
  `frontend/public/strokes/cards/<family>.json` (from hanzi-writer-data). `tests/pronunciation.test.ts` checks the files. Draw its
  picture too: a function named after the card in the file of its family, then `docs/card-art/README.md`.

## Words practised during a quiz

Under each card of the vocabulary quiz, the word can be written by hand or said, with the exercises of
"Écrire à la main" and "Parler" (`frontend/components/quiz/word-practice.tsx`). `POST /v1/exercises/word`
saves it as a set of one word, with a part that starts with `quiz-`:

- it earns the XP of one answer (5, or 2 when it is missed), without the 10 XP of a finished set;
- 5 such words count as one set for the quests of the day and the badges;
- a written word also counts for the "Calligraphie" badge, which counted the former free drawings.

## Gifts of coins

`gift_service.py`. On the leaderboard, a learner picks another one and sends 5 to 500 coins with up to 140
characters. The coins leave the wallet at once and are paid when the red envelope is opened.

- From 200 XP on; 10 gifts and 1,000 coins over 24 hours; no links in the message.
- "Signaler" sends the message to the Admin page and blocks its sender for that learner.
- Settings, Profile: gifts can be refused. Learners hidden from the leaderboard cannot receive any.
- Admin page, on an account: coins from the site's bank, without limit, signed HSK Trainer.

## Bring a friend

`referral_service.py`. A code created on the account page (nickname + 5 characters) or its link
(`/signup?code=…`). It is entered at sign-up, or in the welcome steps for accounts made with Google, within 7 days
and once. 1,000 coins each, in an envelope of the site: at once for the newcomer, and for the one who invited when
the newcomer has 50 XP (empty accounts are worth nothing), 30 times at most.

## The wheel of the day

`wheel_service.py`, `components/game/wheel*.tsx`, `app/wheel.css`. Thirteen places on the quiz home, one free spin a
day (learner's time zone). The server draws; the page only turns the wheel to the place it was given.

- The wheel is earned: each day, a quiz of twenty words opens it. `POST /game/wheel/quiz` picks them once a day: the words
  due for review (most overdue first), then the ones coming back soonest, then new words from the learner's level up. They
  are kept in the setting `wheel_quiz`; a word counts once it has been rated, so a quiz left half-way goes on where it
  stopped. The server refuses a spin until all are rated; paid spins come after the free one.

- One place is Double (15 %, the most frequent one): the wheel starts again by itself, without that place, and
  everything counts twice. Nothing is ever lost on the wheel.
- A spin is worth about 254 coins (chests at their price). Another one costs 300: the free one is a real gift, the others
  cost a little more than they bring. `tests/test_wheel.py` checks it.
- Five paid spins a day at most, and the odds are shown under the wheel.
- Coins cannot be bought with money. If that ever changes, the stores' rules on paid random items apply.
