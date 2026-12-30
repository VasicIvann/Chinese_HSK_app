import { BookOpen, Mic, Music2, PenLine, type LucideIcon } from "lucide-react";

import type { Skill } from "@/lib/api/weak";
import { messages } from "@/lib/i18n";

export const WEAK_M = messages({
  en: {
    title: "Weak points",
    intro: "The words you often miss, found in your own answers. Two right answers in a row and a word leaves the list.",
    skills: { vocab: "Meaning", tones: "Tones", speaking: "Pronunciation", handwriting: "Handwriting" },
    choose: "What do you want to work on?",
    start: (n: number) => `Start (${n})`,
    nothing: "Nothing to strengthen for now",
    nothingHow: "Do a few quizzes, tones or handwriting sets: the words you miss will be waiting here.",
    toQuiz: "Go to the vocabulary quiz",
    words: "Your words",
    all: (n: number) => `See all ${n}`,
    less: "Show fewer",
    papers: "Worth another look",
    paper: { listening: "Listening", reading: "Reading", writing: "Writing", classifiers: "Measure words" },
    rate: (n: number) => `${n}% right`,
    failed: "Could not load your weak points. Please try again.",
    noMic: "This browser cannot use the microphone.",
  },
  fr: {
    title: "Points faibles",
    intro: "Les mots que tu rates souvent, trouvés dans tes propres réponses. Deux bonnes réponses de suite, et un mot sort de la liste.",
    skills: { vocab: "Sens", tones: "Tons", speaking: "Prononciation", handwriting: "Écriture" },
    choose: "Que veux-tu travailler ?",
    start: (n: number) => `Commencer (${n})`,
    nothing: "Rien à renforcer pour l'instant",
    nothingHow: "Fais quelques quiz, séries de tons ou d'écriture : les mots que tu rates t'attendront ici.",
    toQuiz: "Aller au quiz de vocabulaire",
    words: "Tes mots",
    all: (n: number) => `Voir les ${n}`,
    less: "En voir moins",
    papers: "À revoir aussi",
    paper: { listening: "Écoute", reading: "Lecture", writing: "Écriture HSK", classifiers: "Classificateurs" },
    rate: (n: number) => `${n} % de réussite`,
    failed: "Impossible de charger tes points faibles. Réessaie.",
    noMic: "Ce navigateur ne peut pas utiliser le micro.",
  },
});

export const SKILL_ICONS: Record<Skill, LucideIcon> = { vocab: BookOpen, tones: Music2, speaking: Mic, handwriting: PenLine };
