/**
 * The levels offered, by HSK version and by section. HSK 6 exists only in the new format (3.0).
 * Raise a section here once its content is written.
 */
import type { HskLevel, HskVersion } from "@/lib/api/types";

export type LevelTopic = "words" | "grammar" | "papers" | "classifiers" | "expression";

const NEW_FORMAT: Record<LevelTopic, HskLevel> = { words: 6, grammar: 6, papers: 6, classifiers: 6, expression: 6 };

export function topLevel(version: HskVersion, topic: LevelTopic = "words"): HskLevel {
  return version === "2.0" ? 5 : NEW_FORMAT[topic];
}

export function levelsOf(version: HskVersion, topic: LevelTopic = "words"): HskLevel[] {
  return ([1, 2, 3, 4, 5, 6] as HskLevel[]).filter((level) => level <= topLevel(version, topic));
}

/** The level itself, or the highest one the section has. */
export function withinLevels(level: HskLevel, version: HskVersion, topic: LevelTopic = "words"): HskLevel {
  return Math.min(level, topLevel(version, topic)) as HskLevel;
}
