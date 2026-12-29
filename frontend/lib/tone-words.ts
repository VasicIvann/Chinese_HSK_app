import { getQuizEntries, getQuizzes } from "@/lib/api/endpoints";
import type { ExerciseLevel } from "@/lib/api/exercises";
import type { HskVersion } from "@/lib/api/types";
import { toToneWord, type ToneWord } from "@/lib/tones";

/** Every word of levels 1..level of the version, split into syllables and tones. */
export async function loadToneWords(level: ExerciseLevel, version: HskVersion): Promise<ToneWord[]> {
  const quizzes = (await getQuizzes(version)).filter((q) => (q.level ?? 99) <= level);
  const lists = await Promise.all(quizzes.map((q) => getQuizEntries(q.key)));
  const seen = new Set<number>();
  const words: ToneWord[] = [];
  for (const entry of lists.flat()) {
    if (seen.has(entry.id)) continue;
    seen.add(entry.id);
    const word = toToneWord(entry);
    if (word) words.push(word);
  }
  return words;
}

export const toneWordsKey = (level: ExerciseLevel, version: HskVersion) => ["tone-words", level, version] as const;

export function sample<T>(items: readonly T[], n: number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}
