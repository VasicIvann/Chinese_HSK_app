/**
 * The sounds of the chests, made on the spot (no audio file): plucked strings in the pentatonic
 * scale, a wooden knock and a gong. Off with the button of the page, remembered on the device.
 */

import type { Rarity } from "@/lib/api/game";

const KEY = "hsk.gameSound";
let context: AudioContext | null = null;

export function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    // private mode: on again at the next visit
  }
}

function audio(): AudioContext | null {
  if (typeof window === "undefined" || typeof window.AudioContext !== "function" || !soundOn()) return null;
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
}

/** A plucked string (Karplus-Strong): a burst of noise going round a short, damped loop. */
function pluck(hz: number, at: number, seconds = 1.4, volume = 0.3) {
  const ctx = audio();
  if (!ctx) return;
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.floor(rate * seconds), rate);
  const out = buffer.getChannelData(0);
  const period = Math.max(2, Math.round(rate / hz));
  let last = 0;
  for (let i = 0; i < period; i++) {
    last = last * 0.4 + (Math.random() * 2 - 1) * 0.6; // softened: a finger, not a pick
    out[i] = last;
  }
  for (let i = period; i < out.length; i++) out[i] = 0.4975 * (out[i - period] + out[i - period + 1]);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime + at);
  gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + at + seconds);
  source.connect(gain).connect(ctx.destination);
  source.start(ctx.currentTime + at);
}

function tone(from: number, to: number, seconds: number, volume: number, type: OscillatorType = "sine", at = 0) {
  const ctx = audio();
  if (!ctx) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + at;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0008, start + seconds);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.05);
}

function noise(seconds: number, volume: number, hz: number, at = 0) {
  const ctx = audio();
  if (!ctx) return;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = hz;
  filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(ctx.currentTime + at);
}

// D pentatonic, the usual tuning of a guzheng.
const SCALE = [293.7, 329.6, 370, 440, 493.9, 587.3, 659.3, 740, 880, 987.8, 1174.7];

function gong(at = 0) {
  for (const [ratio, volume] of [[1, 0.28], [1.48, 0.14], [2.09, 0.1], [2.77, 0.06]] as const) {
    tone(98 * ratio, 92 * ratio, 3.2, volume, "sine", at);
  }
  noise(1.2, 0.12, 900, at);
}

export const sounds = {
  /** Chest landing. */
  land() {
    tone(120, 45, 0.28, 0.5);
    noise(0.12, 0.35, 300);
  },
  /** Knock on the chest, higher each time. */
  knock(step: number) {
    tone(190 + step * 60, 90, 0.12, 0.4, "triangle");
    noise(0.07, 0.4, 1200 + step * 500);
    pluck(SCALE[step * 2], 0, 0.5, 0.16);
  },
  burst() {
    noise(0.5, 0.4, 1800);
    tone(160, 700, 0.35, 0.16, "triangle");
  },
  /** A card turning over: the rarer, the longer the phrase. */
  reveal(rarity: Rarity) {
    noise(0.09, 0.2, 2600);
    if (rarity === "common") pluck(SCALE[3], 0, 0.9, 0.24);
    else if (rarity === "rare") [3, 5].forEach((n, i) => pluck(SCALE[n], i * 0.09, 1.2, 0.26));
    else if (rarity === "epic") [2, 4, 5, 7].forEach((n, i) => pluck(SCALE[n], i * 0.09, 1.6, 0.28));
    else {
      gong();
      SCALE.forEach((hz, i) => pluck(hz, 0.12 + i * 0.055, 1.9, 0.24));
    }
  },
  coin() {
    pluck(SCALE[8], 0, 0.4, 0.2);
    pluck(SCALE[10], 0.07, 0.6, 0.2);
  },
  /** A place of the wheel going by; `speed` 0 (slow) to 1. */
  tick(speed: number) {
    tone(1500 - speed * 500, 700, 0.03, 0.1 + 0.08 * (1 - speed), "triangle");
  },
  /** The wheel stops: on something, on nothing, on a loss. */
  lucky(big: boolean) {
    if (big) gong();
    (big ? [0, 3, 5, 7, 8, 10] : [3, 5, 8]).forEach((n, i) => pluck(SCALE[n], 0.05 + i * 0.09, 1.4, 0.26));
  },
  unlucky() {
    [4, 2, 0].forEach((n, i) => pluck(SCALE[n] / 2, i * 0.16, 1, 0.24));
  },
  upgrade() {
    [0, 3, 5, 8].forEach((n, i) => pluck(SCALE[n], i * 0.1, 1.5, 0.28));
    tone(220, 880, 0.5, 0.08, "triangle");
  },
};
