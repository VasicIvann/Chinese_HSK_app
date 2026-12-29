/** Cuts a spoken word into its syllables and describes the melody of each one. */

import type { PitchTrack } from "@/lib/pronunciation/pitch";

/** Points kept along each syllable. */
export const POINTS = 8;

export type SyllableTrace = {
  /** First and last frame (10 ms) of the syllable. */
  start: number;
  end: number;
  /** Pitch at POINTS places, in semitones above 55 Hz. */
  contour: number[];
  voicedFrames: number;
  /** Mean loudness, in dB relative to the loudest frame. */
  db: number;
};

const EDGE_DB = -26;

/** First and last frames that carry a voice, or null when nobody spoke. */
export function speechRange(track: PitchTrack): [number, number] | null {
  const { semitones, db } = track;
  const voiced = (f: number) => !Number.isNaN(semitones[f]) && db[f] > EDGE_DB;
  // A voiced run shorter than 40 ms is a click or a breath, not speech.
  let first = -1;
  let last = -1;
  for (let f = 0; f < semitones.length; ) {
    if (!voiced(f)) {
      f++;
      continue;
    }
    let g = f;
    while (g < semitones.length && voiced(g)) g++;
    if (g - f >= 4) {
      if (first < 0) first = f;
      last = g - 1;
    }
    f = g;
  }
  return first < 0 ? null : [first, last];
}

/** How much frame `f` looks like the limit between two syllables (0 to about 2.5). */
function boundaryScores(track: PitchTrack, from: number, to: number): Float32Array {
  const { semitones, db } = track;
  const scores = new Float32Array(to + 1);
  const REACH = 9;
  for (let f = from; f <= to; f++) {
    let left = -99;
    let right = -99;
    for (let k = 1; k <= REACH; k++) {
      if (f - k >= from) left = Math.max(left, db[f - k]);
      if (f + k <= to) right = Math.max(right, db[f + k]);
    }
    const dip = Math.max(0, Math.min(left, right) - db[f]); // dB below both sides
    let score = Math.min(1, dip / 12);
    if (Number.isNaN(semitones[f])) score += 0.8; // consonant or silence
    else {
      const before = semitones[Math.max(from, f - 3)];
      const after = semitones[Math.min(to, f + 3)];
      if (!Number.isNaN(before) && !Number.isNaN(after)) score += Math.min(0.5, Math.abs(after - before) / 10);
    }
    scores[f] = score;
  }
  return scores;
}

/** The n - 1 most likely limits, all syllables having a plausible length. */
function cut(track: PitchTrack, from: number, to: number, n: number): number[] {
  if (n === 1) return [];
  const length = to - from + 1;
  const mean = length / n;
  const scores = boundaryScores(track, from, to);
  const shape = (frames: number, last: boolean) => {
    const ratio = frames / (mean * (last ? 1.12 : 0.94));
    return -1.6 * Math.log(Math.max(ratio, 0.05)) ** 2;
  };
  let best = new Float32Array(length + 1).fill(-Infinity);
  best[0] = 0;
  const back: Int32Array[] = [];
  for (let s = 1; s <= n; s++) {
    const next = new Float32Array(length + 1).fill(-Infinity);
    const origin = new Int32Array(length + 1);
    const ends = s === n ? [length] : Array.from({ length: length - 1 }, (_, i) => i + 1);
    for (const end of ends) {
      for (let begin = 0; begin < end; begin++) {
        if (best[begin] === -Infinity || end - begin < 5) continue;
        const value = best[begin] + shape(end - begin, s === n) + (s === n ? 0 : scores[from + end]);
        if (value > next[end]) {
          next[end] = value;
          origin[end] = begin;
        }
      }
    }
    best = next;
    back.push(origin);
  }
  if (best[length] === -Infinity) return Array.from({ length: n - 1 }, (_, i) => from + Math.round(mean * (i + 1)));
  const cuts: number[] = [];
  let end = length;
  for (let s = n - 1; s > 0; s--) {
    end = back[s][end];
    cuts.unshift(from + end);
  }
  return cuts;
}

/** Pitch at POINTS places of [start, end], bridging the unvoiced frames. Null if hardly voiced. */
function contourOf(track: PitchTrack, start: number, end: number): Omit<SyllableTrace, "start" | "end"> | null {
  const xs: number[] = [];
  const ys: number[] = [];
  let db = 0;
  for (let f = start; f <= end; f++) {
    if (Number.isNaN(track.semitones[f]) || track.db[f] < EDGE_DB - 4) continue;
    xs.push(f);
    ys.push(track.semitones[f]);
    db += track.db[f];
  }
  if (xs.length < 4) return null;
  // Running median over five frames: removes lone wrong frames without blurring the shape.
  const smooth = ys.map((_, i) => {
    const near = ys.slice(Math.max(0, i - 2), i + 3).sort((a, b) => a - b);
    return near[near.length >> 1];
  });
  const a = xs[0] + (xs[xs.length - 1] - xs[0]) * 0.06;
  const b = xs[xs.length - 1] - (xs[xs.length - 1] - xs[0]) * 0.04;
  const contour: number[] = [];
  let k = 0;
  for (let i = 0; i < POINTS; i++) {
    const x = a + ((b - a) * i) / (POINTS - 1);
    while (k < xs.length - 2 && xs[k + 1] < x) k++;
    const span = xs[k + 1] - xs[k] || 1;
    const t = Math.max(0, Math.min(1, (x - xs[k]) / span));
    contour.push(smooth[k] * (1 - t) + smooth[k + 1] * t);
  }
  return { contour, voicedFrames: xs.length, db: db / xs.length };
}

/** One trace per syllable, or null when the recording has no usable voice. */
export function traceSyllables(track: PitchTrack, n: number): (SyllableTrace | null)[] | null {
  const range = speechRange(track);
  if (!range) return null;
  const [from, to] = range;
  if (to - from < 6 * n) return null;
  const limits = [from, ...cut(track, from, to, n), to + 1];
  return Array.from({ length: n }, (_, i) => {
    const start = limits[i];
    const end = limits[i + 1] - 1;
    const trace = contourOf(track, start, end);
    return trace && { start, end, ...trace };
  });
}
