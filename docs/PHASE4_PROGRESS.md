# Phase 4 — Ranks, streak and leaderboard ("HSK Learner")

Designs (Claude Design): https://claude.ai/artifact/RTPFtWYE4dEwMMYTVwcmXP — the 10 rank
badges, top bar with the streak, rank-up dialog, leaderboard (desktop + phone), profile block.

Decisions (2026-12-18, Ivann):
- Zodiac animals, 10 ranks: Rat 0, Rooster 600, Rabbit 2 000, Goat 5 000, Dog 10 000,
  Monkey 20 000, Horse 40 000, Ox 70 000, Tiger 120 000, Dragon 200 000 XP (doubled on
  2026-12-18 at Ivann's request: the first values were too low). Badge material by tier: clay (1–3), bronze (4–6), jade (7–8), gold (9),
  imperial red + gold (10).
- XP per question (+2, +3 more if right), +10 per finished set; free writing 20–40; drawing +5.
  Computed by the server from what it records. Daily cap 3 000 XP of activity.
- Streak: any training on a day (user's time zone). Every 10 days: +100 XP per ten days
  (max +500) and a joker (max 2), spent automatically on missed days.
- Leaderboard: all-time only, podium top 3 + top 10 + own place. Random nickname
  ("Panda 4821"), editable, option to hide.
- Past activity counted from history (migration 0016, UTC days).

## Steps

- [x] 1. Designs (badges as SVG medallions drawn by hand, mock-ups)
- [x] 2. Backend: `progress_service.py`, tables `user_daily_activity` + `user_progress`
  (migration 0016 with backfill), XP hooks (exercise results, SRS ratings, free writing,
  drawings), `GET /v1/progress/me`, `PUT /v1/progress/profile`, `GET /v1/leaderboard`
- [x] 3. Frontend: badges, streak + XP in the top bar, XP toast / rank-up dialog, leaderboard
  page, profile block in Account, time zone sent by the browser
- [x] 4. Verification, PR, deploy

## Log

- 2026-12-18: steps 1–2. Totals are always recomputed from the daily rows (`replay()`), so the
  rules can change and be replayed. Corrected SRS answers (`replaces_last`) earn nothing more.
- 2026-12-18: steps 3–4. Account page opens with the rank block (badge, XP bar, streak / record /
  jokers, the 10 ranks, nickname and leaderboard visibility). The old vocabulary-only streak tiles
  are relabelled "Vocabulary streak" so they no longer compete with the new streak. Header:
  full menu from `xl` (hamburger below), wider container, XP figure only when the menu is
  collapsed; no horizontal overflow from 390 to 1920 px. `tests/progress.test.tsx` (10 tests).
- 2026-12-19: 12 ranks (the 12 zodiac animals): Pig 猪 at 10 000 and Snake 蛇 at 200 000 added,
  Tiger 500 000, Dragon 1 000 000 (Ivann). Tiers: clay 1–3, bronze 4–6, jade 7–9, gold 10–11,
  imperial 12. Profile pictures: `user_avatars` (migration 0017), upload = raw body on
  `PUT /v1/progress/avatar`, re-encoded by Pillow (256 px WebP, centred square crop, metadata
  dropped), served publicly at `/v1/avatars/<random token>.webp` (new token per upload).
  `ProfileAvatar`: photo or rank badge in large, rank badge in the bottom-right corner.
- 2026-12-19: nickname. Sign-up form asks for a nickname (checked before the account is
  created: 409 taken / 422 invalid). Pop-up for accounts still on a generated nickname
  (`nickname_prompt` in /v1/progress/me): save, cross (asked again next visit, sessionStorage)
  or "Don't ask again" (`nickname_prompt_off`). Migration 0018 marks nicknames that do not look
  generated as already chosen.
- 2026-12-29: end of phase 4.
  - Welcome steps (`/welcome`): HSK level, daily goal (+ nickname when still generated), first
    10-word quiz (`/comprehension?quiz=HSK3&count=10`). New accounts only: `onboarding` in
    `/v1/account/settings` is true until finished or skipped, and never once XP was earned.
  - Settings page (`/settings`): HSK test and level, goal, pinyin, language, theme, photo,
    nickname, leaderboard visibility, password link, data export and account deletion (the last
    five moved from Account). `hsk_level` and `daily_goal` are rows of `user_settings`; the
    level is preselected in the vocabulary quiz and the exercise tabs.
  - Daily goal: 50 / 100 / 200 / 400 XP, shown in the streak panel and on Account. It does not
    change the streak rule (any practice counts).
  - Achievements: 12 seals x 3 tiers (`achievement_service.py`, table `user_achievements`,
    migration 0019), counted from history, never lost, no XP attached.
  - A new rank reached with vocabulary answers now opens the dialog too.
