import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ExerciseRunner } from "@/components/exercises/runner";
import type { ExerciseSet } from "@/lib/api/exercises";

const postExerciseResult = vi.fn();

vi.mock("@/lib/api/exercises", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/exercises")>()),
  postExerciseResult: (...a: unknown[]) => postExerciseResult(...a),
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

function wrap(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  postExerciseResult.mockReset();
  postExerciseResult.mockResolvedValue({ id: 1, score: 0, total: 0 });
});

describe("HSK 4-5 reading", () => {
  it("cloze: one blank per question, four options", async () => {
    const set: ExerciseSet = {
      version: "3.0",
      level: 5,
      section: "reading",
      part: "R1",
      parts: [
        {
          ...part("R1", "36-37", "cloze", 2),
          items: [
            {
              id: "c1",
              type: "cloze",
              level: 5,
              text: "我们家楼下新开了一家超市，{1}。很多人都去那儿买东西，{2}。",
              fr: "Un supermarché a ouvert en bas de chez nous.",
              items: [
                { options: ["东西又新鲜又便宜", "我很少出门", "天气很冷", "他是医生"], options_fr: [], answer: 0 },
                { options: ["每天晚上人都很多", "我不喜欢", "他是老师", "明天下雨"], options_fr: [], answer: 0 },
              ],
            },
          ],
        },
      ],
    };
    wrap(<ExerciseRunner set={set} onExit={() => {}} />);
    expect(screen.getByText("Trou 1 / 2 de ce texte")).toBeInTheDocument();
    expect(screen.getByText("D")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /东西又新鲜又便宜/ }));
    expect(screen.getByTestId("blank")).toHaveTextContent("东西又新鲜又便宜");
    fireEvent.click(screen.getByRole("button", { name: /Question suivante/ }));
    expect(screen.getByText("Trou 2 / 2 de ce texte")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /我不喜欢/ }));
    // The text's translation only after the last blank.
    expect(screen.getByText("Un supermarché a ouvert en bas de chez nous.")).toBeInTheDocument();
  });

  it("order of five paragraphs: one answer, five questions scored by position", async () => {
    const set: ExerciseSet = {
      version: "3.0",
      level: 5,
      section: "reading",
      part: "R2",
      parts: [
        {
          ...part("R2", "46-50", "order", 5),
          items: [
            {
              id: "o1",
              type: "order",
              level: 5,
              // Shown order: C A B E D is right → answer = [2, 0, 1, 4, 3]
              segments: ["第二段。", "第三段。", "第一段。", "第五段。", "第四段。"],
              answer: [2, 0, 1, 4, 3],
              fr: "Cinq paragraphes.",
            },
          ],
        },
      ],
    };
    wrap(<ExerciseRunner set={set} onExit={() => {}} />);
    // Tap C, A, B, E, D: positions 1-3 right, 4-5 wrong.
    for (const text of ["第一段。", "第二段。", "第三段。", "第五段。", "第四段。"]) {
      fireEvent.click(screen.getByRole("button", { name: new RegExp(text) }));
    }
    fireEvent.click(screen.getByRole("button", { name: "Valider" }));
    // All five questions answered at once: the next step is the score.
    fireEvent.click(screen.getByRole("button", { name: /Voir mon score/ }));
    await waitFor(() => expect(postExerciseResult).toHaveBeenCalled());
    const answers = postExerciseResult.mock.calls[0]![0].answers as { id: string; correct: boolean }[];
    expect(answers.map((a) => a.correct)).toEqual([true, true, true, false, false]);
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("order of three sentences: one question", () => {
    const set: ExerciseSet = {
      version: "2.0",
      level: 4,
      section: "reading",
      part: "R2",
      parts: [
        {
          ...part("R2", "56-56", "order", 1),
          items: [{ id: "o2", type: "order", level: 4, segments: ["乙。", "甲。", "丙。"], answer: [1, 0, 2], fr: "Trois phrases." }],
        },
      ],
    };
    wrap(<ExerciseRunner set={set} onExit={() => {}} />);
    for (const text of ["甲。", "乙。", "丙。"]) fireEvent.click(screen.getByRole("button", { name: new RegExp(text) }));
    fireEvent.click(screen.getByRole("button", { name: "Valider" }));
    expect(screen.getByText("Bonne réponse")).toBeInTheDocument();
    expect(screen.getByText("1 / 1")).toBeInTheDocument();
  });
});

describe("HSK 4-5 listening and writing", () => {
  it("passage group: several questions on one recording", () => {
    const set: ExerciseSet = {
      version: "3.0",
      level: 4,
      section: "listening",
      part: "L2",
      parts: [
        {
          ...part("L2", "20-21", "passage_group", 2),
          items: [
            {
              id: "g1",
              type: "passage_group",
              level: 4,
              audio: [{ s: "n", t: "我每天坐地铁上班，路上看看新闻。" }],
              fr: "Je prends le métro…",
              items: [
                { question: "他怎么上班？", question_fr: "Comment ?", options: ["坐地铁", "开车", "走路", "骑车"], options_fr: [], answer: 0 },
                { question: "他在路上做什么？", question_fr: "Quoi ?", options: ["看新闻", "听音乐", "睡觉", "打电话"], options_fr: [], answer: 0 },
              ],
            },
          ],
        },
      ],
    };
    wrap(<ExerciseRunner set={set} onExit={() => {}} />);
    expect(screen.getByText("Question 1 / 2 sur cet enregistrement")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /坐地铁/ }));
    // No full transcript before the last question.
    expect(screen.queryByText("Je prends le métro…")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Question suivante/ }));
    fireEvent.click(screen.getByRole("button", { name: /看新闻/ }));
    expect(screen.getByText("Je prends le métro…")).toBeInTheDocument();
  });

  it("picture + word and essay show their task", () => {
    const set: ExerciseSet = {
      version: "3.0",
      level: 4,
      section: "writing",
      part: "all",
      parts: [
        {
          ...part("W1", "65-65", "pic_sentence", 1),
          items: [{ id: "p1", type: "pic_sentence", level: 4, picture: "Une femme paie à la caisse.", word: "结账", reference: "她在超市结账。", fr: "Elle paie." }],
        },
        {
          ...part("W2", "70", "essay", 1),
          items: [{ id: "e1", type: "essay", level: 4, kind: "words", prompt: "Écris un texte avec ces mots.", words: ["元旦", "放松", "礼物"], scenes: [], min_chars: 80 }],
        },
      ],
    };
    wrap(<ExerciseRunner set={set} onExit={() => {}} />);
    expect(screen.getByText(/Une femme paie à la caisse/)).toBeInTheDocument();
    expect(screen.getByText("结账")).toBeInTheDocument();
  });
});
