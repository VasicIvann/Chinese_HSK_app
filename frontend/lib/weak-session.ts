import { SKILLS, type Skill, type WeakWord } from "@/lib/api/weak";
import { toToneWord, type ToneWord } from "@/lib/tones";

export type WeakTurn = { word: WeakWord; tones: ToneWord | null; skill: Skill };

/**
 * The turns of a session: as many different words as possible, each on its weakest skill among those
 * asked for (leaning towards the skills not seen yet), then their other weak skills when there is room.
 */
export function weakTurns(words: WeakWord[], skills: readonly Skill[], count: number, random = Math.random): WeakTurn[] {
  const rounds: WeakTurn[][] = SKILLS.map(() => []);
  const used: Partial<Record<Skill, number>> = {};
  for (const word of words) {
    const tones = toToneWord(word);
    const weak = SKILLS.filter((s) => skills.includes(s) && word.skills[s] !== undefined)
      // Tones and voice need syllables that can be told apart.
      .filter((s) => (s !== "tones" && s !== "speaking") || (tones !== null && tones.syllables.length <= 4))
      .map((s) => ({ s, need: word.skills[s]! - 0.15 * (used[s] ?? 0) }))
      .sort((a, b) => b.need - a.need)
      .map(({ s }) => s);
    if (weak[0]) used[weak[0]] = (used[weak[0]] ?? 0) + 1;
    weak.forEach((skill, i) => rounds[i].push({ word, tones, skill }));
  }
  const turns = rounds.flat().slice(0, count);
  for (let i = turns.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [turns[i], turns[j]] = [turns[j], turns[i]];
  }
  return turns;
}
