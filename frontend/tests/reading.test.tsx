import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PracticePage } from "@/components/exercises/practice-page";
import { ExerciseRunner } from "@/components/exercises/runner";
import type { ExerciseSet } from "@/lib/api/exercises";

const postExerciseResult = vi.fn();
const getCatalog = vi.fn();

vi.mock("@/lib/api/exercises", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/exercises")>()),
  postExerciseResult: (...a: unknown[]) => postExerciseResult(...a),
  getCatalog: (...a: unknown[]) => getCatalog(...a),
}));
vi.mock("@/lib/api/endpoints", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/endpoints")>()),
  getAccountSettings: async () => ({ hsk_version: "3.0", pinyin_locked: false }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

const part = (key: string, numbers: string, type: string, count: number) => ({
  part: key,
  numbers,
  type,
  count,
  pinyin: false,
  title: `Titre ${key}`,
  how: "…",
});

const PAPER: ExerciseSet = {
  version: "3.0",
  level: 3,
  section: "reading",
  part: "all",
  parts: [
    {
      ...part("R1", "31-32", "read_match", 2),
      items: [
        {
          id: "m1",
          type: "read_match",
          level: 3,
          options: ["经理怎么不在办公室？", "你吃饭了吗？", "a", "b", "c", "d"],
          options_fr: ["Pourquoi le directeur n'est-il pas au bureau ?", "Tu as mangé ?", "", "", "", ""],
          items: [
            { text: "他休假了。", fr: "Il est en congé.", answer: 0 },
            { text: "吃了。", fr: "Oui.", answer: 1 },
          ],
        },
      ],
    },
    {
      ...part("R2", "41-41", "word_fill", 1),
      items: [
        {
          id: "f1",
          type: "word_fill",
          level: 3,
          options: ["地方", "终于", "被", "一共", "而且", "极"],
          items: [{ text: "A：这个（ ）好吗？\nB：很好。", fr: "— Cet endroit est bien ? — Très bien.", answer: 0 }],
        },
      ],
    },
    {
      ...part("R3", "51-53", "mix", 3),
      items: [
        {
          id: "q1",
          type: "read_mcq",
          level: 3,
          text: "我今天生病了。",
          fr: "Je suis malade aujourd'hui.",
          question: "他今天：",
          question_fr: "Aujourd'hui, il :",
          options: ["生病了", "很忙", "去上班"],
          options_fr: ["est malade", "est occupé", "va au travail"],
          answer: 0,
        },
        {
          id: "p1",
          type: "read_passage",
          level: 3,
          text: "我叫马丽。\n我是留学生。",
          fr: "Je m'appelle Ma Li. Je suis étudiante étrangère.",
          items: [
            { question: "她叫什么？", question_fr: "Comment s'appelle-t-elle ?", options: ["马丽", "小王", "小李"], options_fr: ["", "", ""], answer: 0 },
            { question: "她是：", question_fr: "Elle est :", options: ["老师", "留学生", "医生"], options_fr: ["", "", ""], answer: 1 },
          ],
        },
      ],
    },
  ],
};

function wrap(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const next = () => fireEvent.click(screen.getByRole("button", { name: /question suivante|voir mon score/i }));

beforeEach(() => {
  postExerciseResult.mockReset().mockResolvedValue({});
});

describe("reading paper", () => {
  it("runs every reading question type and saves one result per part", async () => {
    wrap(<ExerciseRunner set={PAPER} onExit={() => undefined} />);

    // R1 · read_match: the sentence, six whole-sentence options, translation afterwards.
    expect(screen.getByText(/Lecture · partie 1 · question 31/)).toBeInTheDocument();
    expect(screen.getByText("他休假了。")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /经理怎么不在办公室/ }));
    expect(screen.getByText("Bonne réponse")).toBeInTheDocument();
    expect(screen.getByText("Il est en congé.")).toBeInTheDocument();
    next();
    fireEvent.click(screen.getByRole("button", { name: /a$/ }));
    expect(screen.getByText("Mauvaise réponse")).toBeInTheDocument();
    next();

    // R2 · word_fill (dialogue): blank empty, then the chosen word in it.
    expect(screen.getByText(/Lecture · partie 2 · question 41/)).toBeInTheDocument();
    expect(screen.getByTestId("blank")).toHaveTextContent("");
    expect(screen.getByText("A：这个")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /终于/ }));
    expect(screen.getByTestId("blank")).toHaveTextContent("终于");
    expect(screen.getByText(/il fallait/)).toHaveTextContent("地方");
    next();

    // R3 · read_mcq then read_passage (two questions on one text).
    expect(screen.getByText("我今天生病了。")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /生病了/ }));
    expect(screen.getByText("★ Aujourd'hui, il :")).toBeInTheDocument();
    next();
    expect(screen.getByText("Question 1 / 2 sur ce texte")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /小王/ }));
    // A wrong first answer must not reveal the text's translation (it answers question 2).
    expect(screen.queryByText("Je m'appelle Ma Li. Je suis étudiante étrangère.")).not.toBeInTheDocument();
    next();
    expect(screen.getByText("Question 2 / 2 sur ce texte")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /留学生/ }));
    expect(screen.getByText("Je m'appelle Ma Li. Je suis étudiante étrangère.")).toBeInTheDocument();
    next();

    expect(screen.getByText("Ton score")).toBeInTheDocument();
    await waitFor(() => expect(postExerciseResult).toHaveBeenCalledTimes(3));
    const calls = postExerciseResult.mock.calls.map((c) => c[0]);
    expect(calls.find((c) => c.part === "R1")).toMatchObject({
      section: "reading",
      answers: [
        { id: "m1#0", correct: true },
        { id: "m1#1", correct: false },
      ],
    });
    expect(calls.find((c) => c.part === "R3").answers).toEqual([
      { id: "q1", correct: true },
      { id: "p1#0", correct: false },
      { id: "p1#1", correct: true },
    ]);
  });

  it("the Lecture page explains that HSK 2.0 has no reading here", async () => {
    getCatalog.mockResolvedValue({ version: "2.0", level: 3, section: "reading", parts: [] });
    wrap(<PracticePage section="reading" />);
    expect(await screen.findByText(/qu'au format HSK 3\.0/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Lecture" })).toBeInTheDocument();
  });

  it("the Lecture page lists the parts of the paper", async () => {
    getCatalog.mockResolvedValue({
      version: "3.0",
      level: 3,
      section: "reading",
      parts: [
        { ...part("R1", "31-40", "read_match", 10), available: 30, attempts: 0, last: null, best: null },
        { ...part("R2", "41-50", "word_fill", 10), available: 30, attempts: 0, last: null, best: null },
      ],
    });
    wrap(<PracticePage section="reading" />);
    expect(await screen.findByText("Faire toute l'épreuve de lecture")).toBeInTheDocument();
    expect(screen.getByText("Titre R2")).toBeInTheDocument();
    expect(screen.getAllByText(/30 questions dans la banque/)).toHaveLength(2);
  });
});
