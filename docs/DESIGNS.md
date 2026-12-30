# Designs

Settings → Display → Design. Four looks, each in light and dark, kept on the device like the theme.

| Design | Idea | Where |
| --- | --- | --- |
| `simple` | rice paper, ink, seal red (the original) | `frontend/app/globals.css` |
| `porcelain` | 青花: cobalt on white glaze, 回纹 rim, 海水纹 sea; white on blue at night | `frontend/app/designs.css` |
| `pixel` | an 8-bit console along the Great Wall | `frontend/app/designs.css` |
| `lanterns` | 天灯: animated festival on the water, dawn or night | `designs.css` + `components/design/lantern-scene.tsx` |

New accounts choose in the third welcome step. Learners who already had an account are asked once per
device after signing in (`components/design/design-prompt.tsx`); the nickname question then waits for
the next visit.

Rules (checked by `tests/design.test.tsx`):

- A design only dresses the page. No rule may hide, move or resize what a learner uses.
- Each design gives every colour of the simple one, in light and dark. Text contrast: 4.5 at least.
- Nothing may pass behind Chinese text as a mark that reads like a stroke: scenery is paler behind the
  column of text, and answers sit on solid paper.
- Moving scenery stops with "Moving scenery" off, with reduced motion on the device, and in a hidden tab.

`data-design` on `<html>` turns a design on (`lib/design.ts`), before the first paint
(`lib/design-script.ts`). Add one: colours and rules in `designs.css`, its name in `DESIGNS`, in the
script and in `design-picker.tsx`. Fonts come from the `@fontsource` packages; check that they have
the pinyin letters (ǎ ǐ ǒ ǔ ǚ) if they are used for body text.

## The end of a session

Every results screen starts with a seal (满分, 很棒, 不错 or 加油: `lib/session-result.ts`, `app/session.css`).
From 60 %, the words answered right take off in the manner of the design (`components/progress/celebration.tsx`):
red papers, painted plates, blocks and coins, or lanterns. Nothing moves with "reduce motion" or the scenery switched off.
"Partager" draws a 1080 × 1350 picture on the device (`lib/share-card.ts`): nickname and photo, rank, streak, score.
