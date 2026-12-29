/**
 * Pitch of a recorded voice, measured on the device (nothing is sent anywhere).
 *
 * Each 10 ms frame proposes a few pitch candidates (peaks of the normalised cross-correlation);
 * the best continuous path through them is then chosen, which avoids the octave jumps a
 * frame-by-frame choice makes. Unvoiced frames (silence, consonants, breath) have no pitch.
 */

export const SAMPLE_RATE = 16_000;
export const HOP = 160; // 10 ms
const WINDOW = 480; // 30 ms
const MIN_HZ = 65;
const MAX_HZ = 520;
const MIN_LAG = Math.floor(SAMPLE_RATE / MAX_HZ);
const MAX_LAG = Math.ceil(SAMPLE_RATE / MIN_HZ);
const CANDIDATES = 4;

export type PitchTrack = {
  /** Pitch of each 10 ms frame in semitones above 55 Hz; NaN when there is no voice. */
  semitones: Float32Array;
  /** Loudness of each frame, in dB relative to the loudest one (0 = loudest). */
  db: Float32Array;
};

/** Linear-interpolation resampling after a small box filter (enough for pitch). */
export function resample(input: Float32Array, from: number, to = SAMPLE_RATE): Float32Array {
  if (from === to) return input;
  const ratio = from / to;
  const out = new Float32Array(Math.floor(input.length / ratio));
  const half = Math.max(1, Math.floor(ratio / 2));
  for (let i = 0; i < out.length; i++) {
    const center = i * ratio;
    if (ratio <= 1) {
      const a = Math.floor(center);
      const f = center - a;
      out[i] = input[a] * (1 - f) + (input[a + 1] ?? input[a]) * f;
      continue;
    }
    const lo = Math.max(0, Math.round(center) - half);
    const hi = Math.min(input.length - 1, Math.round(center) + half);
    let sum = 0;
    for (let k = lo; k <= hi; k++) sum += input[k];
    out[i] = sum / (hi - lo + 1);
  }
  return out;
}

export function trackPitch(samples: Float32Array): PitchTrack {
  const frames = Math.max(0, Math.floor((samples.length - WINDOW - MAX_LAG) / HOP) + 1);
  const semitones = new Float32Array(frames).fill(NaN);
  const db = new Float32Array(frames);
  if (frames === 0) return { semitones, db };

  let loudest = 1e-9;
  const power = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    let sum = 0;
    for (let i = f * HOP, end = i + WINDOW; i < end; i++) sum += samples[i] * samples[i];
    power[f] = sum / WINDOW;
    if (power[f] > loudest) loudest = power[f];
  }
  for (let f = 0; f < frames; f++) db[f] = 10 * Math.log10(Math.max(power[f], 1e-12) / loudest);

  // Candidates of each frame: [semitones, strength].
  const pitches: number[][] = [];
  const strengths: number[][] = [];
  const corr = new Float32Array(MAX_LAG + 2);
  for (let f = 0; f < frames; f++) {
    const p: number[] = [];
    const s: number[] = [];
    if (db[f] > -32) {
      const start = f * HOP;
      let e0 = 0;
      let e1 = 0;
      for (let i = 0; i < WINDOW; i++) e0 += samples[start + i] ** 2;
      for (let i = 0; i < WINDOW; i++) e1 += samples[start + MIN_LAG - 1 + i] ** 2;
      for (let lag = MIN_LAG - 1; lag <= MAX_LAG + 1; lag++) {
        let sum = 0;
        for (let i = 0; i < WINDOW; i += 2) sum += samples[start + i] * samples[start + lag + i];
        corr[lag] = (2 * sum) / Math.sqrt(e0 * e1 + 1e-9);
        e1 += (samples[start + lag + WINDOW] ?? 0) ** 2 - samples[start + lag] ** 2;
      }
      const peaks: [number, number][] = [];
      for (let lag = MIN_LAG; lag <= MAX_LAG; lag++) {
        const c = corr[lag];
        if (c > 0.35 && c >= corr[lag - 1] && c > corr[lag + 1]) {
          const denominator = corr[lag - 1] - 2 * c + corr[lag + 1];
          const shift = denominator === 0 ? 0 : (0.5 * (corr[lag - 1] - corr[lag + 1])) / denominator;
          // A slight preference for the shortest period: multiples of it correlate as well.
          peaks.push([lag + shift, c * (1 - (0.12 * lag) / MAX_LAG)]);
        }
      }
      peaks.sort((a, b) => b[1] - a[1]);
      for (const [lag, strength] of peaks.slice(0, CANDIDATES)) {
        p.push(12 * Math.log2(SAMPLE_RATE / lag / 55));
        s.push(strength);
      }
    }
    pitches.push(p);
    strengths.push(s);
  }

  // Best path (Viterbi). State 0 of each frame = no voice.
  const UNVOICED = 0.45;
  const SWITCH = 0.14;
  const JUMP = 0.055; // per semitone between two frames
  let scores = [0];
  const back: number[][] = [];
  for (let f = 0; f < frames; f++) {
    const previous = f === 0 ? [] : pitches[f - 1];
    const next: number[] = [];
    const from: number[] = [];
    for (let c = -1; c < pitches[f].length; c++) {
      let best = -Infinity;
      let origin = 0;
      for (let q = 0; q < scores.length; q++) {
        let cost = 0;
        if (q === 0 !== (c === -1)) cost = SWITCH;
        else if (c >= 0) cost = Math.min(1.2, JUMP * Math.abs(pitches[f][c] - previous[q - 1]));
        if (scores[q] - cost > best) {
          best = scores[q] - cost;
          origin = q;
        }
      }
      next.push(best + (c === -1 ? UNVOICED : strengths[f][c]));
      from.push(origin);
    }
    scores = next;
    back.push(from);
  }
  let state = scores.indexOf(Math.max(...scores));
  for (let f = frames - 1; f >= 0; f--) {
    if (state > 0) semitones[f] = pitches[f][state - 1];
    state = back[f][state];
  }
  return { semitones, db };
}
