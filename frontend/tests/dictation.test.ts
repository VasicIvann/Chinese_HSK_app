import { describe, expect, it } from "vitest";

import { dictationDiff } from "@/lib/dictation";

const marks = (ms: { char: string; ok: boolean }[]) => ms.map((m) => (m.ok ? m.char : `[${m.char}]`)).join("");

describe("dictationDiff", () => {
  it("an exact copy is correct, punctuation and spaces ignored", () => {
    const d = dictationDiff("我喝茶，你呢？", "我 喝茶 你呢");
    expect(d.correct).toBe(true);
    expect(d.found).toBe(5);
    expect(d.total).toBe(5);
  });

  it("marks a wrong character in both lines", () => {
    const d = dictationDiff("我喝茶。", "我喝查");
    expect(d.correct).toBe(false);
    expect(marks(d.expected)).toBe("我喝[茶]。");
    expect(marks(d.typed)).toBe("我喝[查]");
    expect(d.found).toBe(2);
  });

  it("marks missing and extra characters", () => {
    const d = dictationDiff("今天很冷", "今天天冷");
    expect(marks(d.expected)).toBe("今天[很]冷");
    expect(marks(d.typed)).toBe("今天[天]冷");
    const extra = dictationDiff("你好", "你很好");
    expect(extra.correct).toBe(false);
    expect(marks(extra.typed)).toBe("你[很]好");
    expect(extra.found).toBe(2);
  });

  it("nothing typed finds nothing", () => {
    const d = dictationDiff("你好。", "");
    expect(d.correct).toBe(false);
    expect(d.found).toBe(0);
    expect(marks(d.expected)).toBe("[你][好]。");
  });
});
