/**
 * Were the tones right? Compares the melody of each syllable with the expected tone.
 *
 * The judgement comes from a very small neural network (15 inputs, 24 hidden units) trained on
 * 9,400 recordings of two native speakers (audio-cmn, CC BY-SA 4.0). See docs/PRONUNCIATION.md
 * for how it was measured. It runs on the device in well under a millisecond.
 */

import MODEL from "@/lib/pronunciation/tone-model.json";
import { trackPitch } from "@/lib/pronunciation/pitch";
import { POINTS, traceSyllables, type SyllableTrace } from "@/lib/pronunciation/syllables";
import type { Tone } from "@/lib/tones";

export type SpokenTone = 1 | 2 | 3 | 4;

/** What is known of the learner's voice: its middle pitch, learned from their recordings. */
export type VoiceProfile = { median: number; count: number };

export type Verdict = "good" | "close" | "wrong";

export type SyllableScore = {
  expected: Tone;
  /** What the melody sounds like most (null for a neutral tone, which has no melody of its own). */
  heard: SpokenTone | null;
  /** 0 to 100. */
  score: number;
  verdict: Verdict;
  trace: SyllableTrace;
};

export type WordScore = {
  syllables: SyllableScore[];
  /** Mean of the syllables, 0 to 100. */
  score: number;
  /** Middle pitch of this recording, to update the voice profile. */
  median: number;
};

export type AnalysisProblem = "silent" | "short" | "unclear";

/** Native melody of each tone, in semitones around the middle of the voice (isolated syllables). */
export const TONE_SHAPES: Record<SpokenTone, number[]> = {
  1: [2.9, 3.1, 3.2, 3.2, 3.2, 3.1, 3.2, 3.4],
  2: [-2.2, -2.7, -2.5, -2.1, -1.3, 0.3, 2.4, 4.3],
  3: [-3.1, -4.8, -6.7, -8.1, -8.7, -7.3, -4.6, -2.4],
  4: [4.1, 3.9, 3.3, 1.9, 0.1, -1.8, -2.9, -3.2],
};

const GOOD = 0.5;
const CLOSE = 0.2;
/** Natives are judged too harshly by raw probabilities: they are softened first. */
const TEMPERATURE = 1.6;

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[sorted.length >> 1];
};

/** The tones as they are really said: 3rd + 3rd → 2nd + 3rd, and 一 / 不 before another syllable. */
export function spokenTones(syllables: { hanzi: string; tone: Tone }[]): Tone[] {
  const listed = syllables.map((s) => s.tone);
  const spoken = [...listed];
  listed.forEach((tone, i) => {
    const next = listed[i + 1];
    if (!next || next === 5) return;
    const { hanzi } = syllables[i];
    if (hanzi === "一" && tone === 1) spoken[i] = next === 4 ? 2 : 4;
    else if (hanzi === "不" && next === 4) spoken[i] = 2;
    else if (tone === 3 && next === 3) spoken[i] = 2;
  });
  return spoken;
}

/** Probability of each of the four tones for syllable `i`. */
export function toneProbabilities(traces: SyllableTrace[], i: number, center: number): number[] {
  const n = traces.length;
  const level = (v: number) => (v - center) / 6;
  const { contour, voicedFrames, db } = traces[i];
  const meanFrames = traces.reduce((sum, t) => sum + t.voicedFrames, 0) / n;
  const input = [
    ...contour.map(level),
    i > 0 ? (traces[i - 1].contour[POINTS - 1] - contour[0]) / 6 : 0,
    i < n - 1 ? (traces[i + 1].contour[0] - contour[POINTS - 1]) / 6 : 0,
    i > 0 ? 1 : 0,
    i < n - 1 ? 1 : 0,
    n > 1 ? Math.log(voicedFrames / meanFrames) : 0,
    Math.log(voicedFrames / 25),
    db / 15,
  ];
  const hidden = MODEL.w1.map((row, h) => Math.max(0, row.reduce((sum, w, k) => sum + w * input[k], MODEL.b1[h])));
  const logits = MODEL.w2.map((row, o) => row.reduce((sum, w, k) => sum + w * hidden[k], MODEL.b2[o]) / TEMPERATURE);
  const top = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - top));
  const total = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / total);
}

/** Where the middle of the voice should be, given the tones that were asked. */
function expectedOffset(expected: Tone[]): number {
  const levels = expected.map((t) => (t === 5 ? 0 : median(TONE_SHAPES[t as SpokenTone])));
  return levels.reduce((a, b) => a + b, 0) / levels.length;
}

/** The learner's voice moves slowly in the profile, so one odd recording changes little. */
export function updateProfile(profile: VoiceProfile | null, word: WordScore, expected: Tone[]): VoiceProfile {
  const center = word.median - expectedOffset(expected);
  if (!profile) return { median: center, count: 1 };
  const weight = Math.max(0.08, 1 / (profile.count + 1));
  return { median: profile.median + (center - profile.median) * weight, count: profile.count + 1 };
}

export function scoreWord(
  samples: Float32Array,
  expected: Tone[],
  profile: VoiceProfile | null
): WordScore | { problem: AnalysisProblem } {
  const track = trackPitch(samples);
  const traces = traceSyllables(track, expected.length);
  if (!traces) return { problem: track.semitones.some((s) => !Number.isNaN(s)) ? "short" : "silent" };
  if (traces.some((t) => !t)) return { problem: "unclear" };
  const full = traces as SyllableTrace[];
  const own = median(full.flatMap((t) => t.contour));
  // Until a few words are known, the middle of the voice is guessed from the word itself.
  const guess = own - expectedOffset(expected);
  const known = profile ? Math.min(1, profile.count / 4) : 0;
  // A voice an octave away from the profile is somebody else's.
  const same = profile !== null && Math.abs(guess - profile.median) < 9;
  const center = same ? profile.median * known + guess * (1 - known) : guess;

  const syllables = expected.map((tone, i): SyllableScore => {
    const trace = full[i];
    if (tone === 5) {
      // A neutral tone is light: neither longer nor louder than its neighbour.
      const before = full[i - 1] ?? full[i + 1];
      const heavy = before ? Math.max(0, trace.voicedFrames / before.voicedFrames - 1.25) : 0;
      const score = Math.round(Math.max(55, 100 - heavy * 60));
      return { expected: tone, heard: null, score, verdict: score >= 75 ? "good" : "close", trace };
    }
    const p = toneProbabilities(full, i, center);
    const heard = (p.indexOf(Math.max(...p)) + 1) as SpokenTone;
    const mine = p[tone - 1];
    const verdict: Verdict = mine >= GOOD || heard === tone ? "good" : mine >= CLOSE ? "close" : "wrong";
    // 0.5 → 75, 1 → 100, 0.2 → 50, 0 → 15.
    const raw = mine >= GOOD ? 75 + (mine - GOOD) * 50 : mine >= CLOSE ? 50 + ((mine - CLOSE) / (GOOD - CLOSE)) * 25 : 15 + (mine / CLOSE) * 35;
    const score = Math.round(verdict === "good" ? Math.max(raw, 70) : raw);
    return { expected: tone, heard, score, verdict, trace };
  });
  return {
    syllables,
    score: Math.round(syllables.reduce((sum, s) => sum + s.score, 0) / syllables.length),
    median: own,
  };
}
