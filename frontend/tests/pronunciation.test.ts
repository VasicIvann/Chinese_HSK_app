import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { cardArt, cardFrame } from "@/components/game/card-face";
import { adviceFor } from "@/lib/pronunciation/advice";
import { SAMPLE_RATE, trackPitch } from "@/lib/pronunciation/pitch";
import { checkWord } from "@/lib/pronunciation/recognition";
import { EndOfSpeech } from "@/lib/pronunciation/recorder";
import { scoreWord, spokenTones, TONE_SHAPES, updateProfile, type SpokenTone, type WordScore } from "@/lib/pronunciation/score";
import { toToneWord, type Tone } from "@/lib/tones";

/** A synthetic voice: harmonics following the native melody of each tone, short gaps in between. */
function voice(tones: SpokenTone[], middle = 26, noise = 0.002): Float32Array {
  const out: number[] = Array(SAMPLE_RATE * 0.2).fill(0);
  let phase = 0;
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (const tone of tones) {
    const length = SAMPLE_RATE * (tone === 4 ? 0.26 : 0.34);
    const shape = TONE_SHAPES[tone];
    for (let i = 0; i < length; i++) {
      const at = (i / length) * (shape.length - 1);
      const k = Math.min(shape.length - 2, Math.floor(at));
      const semitones = middle + shape[k] + (shape[k + 1] - shape[k]) * (at - k);
      phase += (2 * Math.PI * 55 * 2 ** (semitones / 12)) / SAMPLE_RATE;
      const envelope = Math.min(1, i / 500, (length - i) / 900);
      out.push(envelope * 0.3 * (Math.sin(phase) + 0.6 * Math.sin(2 * phase) + 0.35 * Math.sin(3 * phase)));
    }
    for (let i = 0; i < SAMPLE_RATE * 0.07; i++) out.push(0);
  }
  for (let i = 0; i < SAMPLE_RATE * 0.3; i++) out.push(0);
  return Float32Array.from(out, (v) => v + random() * noise);
}

const score = (said: SpokenTone[], expected: Tone[], middle = 26) => {
  const result = scoreWord(voice(said, middle), expected, { median: middle, count: 10 });
  if ("problem" in result) throw new Error(result.problem);
  return result;
};

describe("pitch", () => {
  it.each([90, 130, 220, 330])("follows a steady %i Hz voice", (hz) => {
    const samples = Float32Array.from({ length: SAMPLE_RATE / 2 }, (_, i) => 0.3 * Math.sin((2 * Math.PI * hz * i) / SAMPLE_RATE) + 0.15 * Math.sin((4 * Math.PI * hz * i) / SAMPLE_RATE));
    const voiced = [...trackPitch(samples).semitones].filter((v) => !Number.isNaN(v));
    expect(voiced.length).toBeGreaterThan(30);
    const expected = 12 * Math.log2(hz / 55);
    for (const v of voiced) expect(Math.abs(v - expected)).toBeLessThan(0.4);
  });

  it("hears no voice in noise or silence", () => {
    expect(scoreWord(new Float32Array(SAMPLE_RATE), [1], null)).toEqual({ problem: "silent" });
    let seed = 3;
    const hiss = Float32Array.from({ length: SAMPLE_RATE }, () => (((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5) * 0.2);
    expect(scoreWord(hiss, [1, 4], null)).toHaveProperty("problem");
  });
});

describe("tones", () => {
  it.each([1, 2, 3, 4] as const)("recognises tone %i, for high and low voices", (tone) => {
    for (const middle of [15, 26, 31]) {
      const { syllables } = score([tone], [tone], middle);
      expect(syllables[0]).toMatchObject({ heard: tone, verdict: "good" });
      expect(syllables[0].score).toBeGreaterThanOrEqual(75);
    }
  });

  it("refuses the wrong tone and says what to change", () => {
    const { syllables } = score([4], [2]);
    expect(syllables[0]).toMatchObject({ heard: 4, verdict: "wrong" });
    expect(syllables[0].score).toBeLessThan(50);
    expect(adviceFor(syllables[0], "fr")).toMatch(/On entend un 4e ton\. Pars du milieu/);
    expect(adviceFor(score([2], [2]).syllables[0], "en")).toBeNull();
  });

  it("judges each syllable of a word", () => {
    const { syllables, score: total } = score([1, 4], [1, 2]);
    expect(syllables.map((s) => s.verdict)).toEqual(["good", "wrong"]);
    expect(total).toBeLessThan(70);
  });

  it("learns the learner's voice little by little", () => {
    const word = { median: 20, score: 90, syllables: [] } as unknown as WordScore;
    const first = updateProfile(null, word, [1]);
    expect(first.count).toBe(1);
    const second = updateProfile(first, { ...word, median: 40 }, [1]);
    expect(second.median).toBeGreaterThan(first.median);
    let profile = second;
    for (let i = 0; i < 20; i++) profile = updateProfile(profile, word, [1]);
    expect(Math.abs(updateProfile(profile, { ...word, median: 40 }, [1]).median - profile.median)).toBeLessThan(2);
  });

  it("expects the tones as they are said", () => {
    const said = (hanzi: string, pinyin: string) => spokenTones(toToneWord({ id: 1, hanzi, pinyin, translation: "" })!.syllables);
    expect(said("你好", "nǐhǎo")).toEqual([2, 3]);
    expect(said("一起", "yīqǐ")).toEqual([4, 3]);
    expect(said("不是", "bùshì")).toEqual([2, 4]);
    expect(said("学习", "xuéxí")).toEqual([2, 2]);
  });
});

describe("end of speech", () => {
  it("waits for a voice, then for silence", () => {
    const end = new EndOfSpeech(700);
    for (let i = 0; i < 60; i++) expect(end.push(0.002, 50)).toBe(false); // nobody speaks yet
    expect(end.push(0.2, 50)).toBe(false); // a click
    for (let i = 0; i < 20; i++) expect(end.push(0.002, 50)).toBe(false);
    for (let i = 0; i < 8; i++) expect(end.push(0.15, 50)).toBe(false);
    const after = Array.from({ length: 20 }, () => end.push(0.002, 50));
    expect(after.indexOf(true)).toBe(13);
  });
});

describe("word understood by the browser", () => {
  const word = toToneWord({ id: 1, hanzi: "是", pinyin: "shì", translation: "" })!;
  it("accepts homophones and any of the alternatives", () => {
    expect(checkWord(word.syllables, ["四。", "事"])).toMatchObject({ match: true, text: "事" });
    expect(checkWord(word.syllables, ["四"])).toMatchObject({ match: false, text: "四", syllables: [false] });
    expect(checkWord(word.syllables, ["hello"])).toBeNull();
  });
});

describe("files of the site", () => {
  const root = path.join(__dirname, "..", "public");
  it("has a recording for each word of the index, and the strokes and picture of every card", () => {
    const index = JSON.parse(fs.readFileSync(path.join(root, "voice/index.json"), "utf8")) as Record<string, number[][]>;
    const words = Object.keys(index);
    expect(words.length).toBeGreaterThan(3000);
    expect(fs.readFileSync(path.join(root, "voice/words.txt"), "utf8").split(" ")).toEqual(words);
    const files = new Set(fs.readdirSync(path.join(root, "voice")));
    const missing = words.filter((w) => !files.has(`${[...w].map((c) => c.codePointAt(0)!.toString(16)).join("-")}.mp3`));
    expect(missing).toEqual([]);

    const { cards } = JSON.parse(fs.readFileSync(path.join(root, "../../backend/data/cards/cards.json"), "utf8")) as { cards: { key: string; hanzi: string; family: string }[] };
    for (const level of [2, 3, 4, 5]) expect(fs.statSync(path.join(root, cardFrame(level)!)).size).toBeGreaterThan(5_000);
    expect(cardFrame(1)).toBeNull();
    for (const card of cards) {
      // The picture behind the word: enough for a large card, light enough for a page of them.
      const picture = fs.statSync(path.join(root, cardArt(card.key)));
      expect(picture.size, card.key).toBeGreaterThan(5_000);
      expect(picture.size, card.key).toBeLessThan(110_000);
      const family = JSON.parse(fs.readFileSync(path.join(root, `strokes/cards/${card.family}.json`), "utf8")) as Record<string, string[]>;
      for (const char of card.hanzi) {
        expect(family[char]?.length, card.hanzi).toBeGreaterThan(0);
        expect(fs.existsSync(path.join(root, `strokes/${char.codePointAt(0)!.toString(16)}.json`)), char).toBe(true);
      }
    }
  });
});
