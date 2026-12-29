/**
 * Which word was understood, with the speech recognition built into some browsers.
 *
 * Unlike the tones (measured on the device), this sends the voice to the browser's maker
 * (Google for Chrome, Apple for Safari): it stays off until the learner turns it on.
 */

import { pinyin } from "pinyin-pro";

import { stripTone, type Syllable } from "@/lib/tones";

type Alternative = { transcript: string };
type RecognitionEvent = { results: ArrayLike<ArrayLike<Alternative>> };
type Recognition = {
  lang: string;
  maxAlternatives: number;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

const KEY = "hsk.speakRecognition";

function constructor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, new () => Recognition>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const recognitionSupported = () => constructor() !== null;

export function recognitionWanted(): boolean {
  try {
    return recognitionSupported() && localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setRecognitionWanted(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    // private mode: asked again next time
  }
}

/** Phones give the microphone to one listener at a time: the word is then checked in its own take. */
export function canListenTwice(): boolean {
  return typeof navigator !== "undefined" && !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && navigator.maxTouchPoints < 2;
}

export type Heard = { status: "heard"; texts: string[] } | { status: "nothing" } | { status: "unavailable" };

export function listenForWord(timeoutMs = 7000): { result: Promise<Heard>; stop: () => void } {
  const Constructor = constructor();
  if (!Constructor) return { result: Promise.resolve({ status: "unavailable" }), stop: () => undefined };
  const recognition = new Constructor();
  recognition.lang = "zh-CN";
  recognition.maxAlternatives = 5;
  recognition.interimResults = false;
  recognition.continuous = false;
  const result = new Promise<Heard>((resolve) => {
    const timer = window.setTimeout(() => {
      resolve({ status: "nothing" });
      recognition.abort();
    }, timeoutMs);
    const finish = (heard: Heard) => {
      window.clearTimeout(timer);
      resolve(heard);
    };
    recognition.onresult = (event) => {
      const texts = Array.from(event.results).flatMap((r) => Array.from(r).map((a) => a.transcript));
      finish(texts.length ? { status: "heard", texts } : { status: "nothing" });
    };
    recognition.onerror = (event) =>
      finish({ status: event.error === "no-speech" || event.error === "aborted" ? "nothing" : "unavailable" });
    recognition.onend = () => finish({ status: "nothing" });
    try {
      recognition.start();
    } catch {
      finish({ status: "unavailable" });
    }
  });
  return { result, stop: () => recognition.stop() };
}

export type WordCheck = {
  /** Every syllable (without its tone) was understood. */
  match: boolean;
  /** What was understood, in characters and pinyin. */
  text: string;
  pinyin: string;
  /** For each expected syllable: understood or not. */
  syllables: boolean[];
};

/** Homophones count: the recogniser hears 四 or 是, not which word was meant. */
export function checkWord(expected: Syllable[], texts: string[]): WordCheck | null {
  let best: WordCheck | null = null;
  let bestCount = -1;
  for (const raw of texts) {
    const text = raw.replace(/[^㐀-鿿]/g, "");
    if (!text) continue;
    const marked = pinyin(text, { type: "array", toneSandhi: false }) as string[];
    const plain = marked.map((p) => stripTone(p));
    const wanted = expected.map((s) => s.plain);
    const syllables =
      plain.length === wanted.length ? wanted.map((w, i) => w === plain[i]) : wanted.map((w) => plain.includes(w));
    const match = plain.join("") === wanted.join("");
    const count = match ? 99 : syllables.filter(Boolean).length;
    if (count > bestCount) {
      bestCount = count;
      best = { match, text, pinyin: marked.join(" "), syllables: match ? wanted.map(() => true) : syllables };
    }
  }
  return best;
}
