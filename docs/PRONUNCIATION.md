# Speaking and handwriting

## Tones
`frontend/lib/pronunciation/`: the recording is analysed in the browser and never sent.

1. `recorder.ts`: one take, stopped by silence. 2. `pitch.ts`: pitch every 10 ms (cross-correlation, best path).
3. `syllables.ts`: cut into the expected number of syllables. 4. `score.ts`: a small neural network (`tone-model.json`,
15 inputs, 24 hidden units) gives the probability of each tone; tone changes (3rd + 3rd, 一, 不) are expected as spoken.

Trained on 9,398 recordings of two native speakers (audio-cmn). Measured on 1,452 recordings kept out of the training,
judged through this same code:

| | accepted | close | refused |
|---|---|---|---|
| right tones | 96 % | 2 % | 2 % |
| right tones, first word of an unknown voice | 95 % | 3 % | 2 % |
| right tones, noise at 10 dB | 91 % | 5 % | 4 % |
| voice lowered by 9 semitones | 91 % | 4 % | 6 % |
| wrong tones on purpose | 3 % | 4 % | 93 % |

Trained on one speaker and tested on the other: 94.5 % of tones recognised. Limits: both speakers are women, native, and
recorded in quiet; learners' voices were not measured. Consonants and vowels are not judged: only the browser's own
speech recognition (optional, off by default, sends the voice to Google or Apple) says which word was understood.

## Recordings
`frontend/public/voice/`: 3,264 HSK words read by Yue Tan (audio-cmn, CC BY-SA 4.0), kept only when their usual reading is
the one of the list and their tones were confirmed by the analysis. Used by every "listen" button; other texts use the
device's voice.

## Handwriting
`frontend/components/handwriting/hanzi-board.tsx` (Hanzi Writer, MIT) with the strokes of `frontend/public/strokes/`
(Make Me a Hanzi, Arphic Public License).
