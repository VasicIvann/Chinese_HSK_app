/**
 * Native recordings of 4,362 HSK words (audio-cmn, Yue Tan, CC BY-SA 4.0) and the melody of each
 * of their syllables, measured once with the same code as the learner's voice.
 */

type Index = Record<string, number[][]>;

let index: Promise<Index> | null = null;

export function loadVoices(): Promise<Index> {
  index ??= fetch("/voice/index.json")
    .then((r) => (r.ok ? (r.json() as Promise<Index>) : Promise.reject(new Error(String(r.status)))))
    .catch((error) => {
      index = null; // tried again at the next word
      throw error;
    });
  return index;
}

/** Melody of each syllable, in semitones around the middle of the speaker's voice. */
export function nativeContours(voices: Index | undefined, hanzi: string): number[][] | null {
  const entry = voices?.[hanzi];
  return entry ? entry.map((s) => s.slice(2).map((v) => v / 10)) : null;
}

export const voiceUrl = (hanzi: string) =>
  `/voice/${[...hanzi].map((c) => c.codePointAt(0)!.toString(16)).join("-")}.mp3`;

// --- the list alone (28 KB), for every "listen" button of the site -------------------------

let recorded: Set<string> | null = null;
let loading: Promise<void> | null = null;

export function loadRecordedWords(): Promise<void> {
  if (recorded || typeof fetch !== "function") return Promise.resolve();
  loading ??= fetch("/voice/words.txt")
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
    .then((text) => {
      recorded = new Set(text.trim().split(" "));
    })
    .catch(() => {
      loading = null; // the device's voice reads the words meanwhile
    });
  return loading;
}

export const hasRecording = (text: string): boolean => recorded?.has(text) ?? false;
