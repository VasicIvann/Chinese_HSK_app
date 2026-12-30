/** The word stamped on a finished session: real praise, worth learning too. */
export type Grade = { key: "perfect" | "great" | "good" | "keep"; hanzi: string; pinyin: string };

const GRADES: Record<Grade["key"], Grade> = {
  perfect: { key: "perfect", hanzi: "满分", pinyin: "mǎnfēn" },
  great: { key: "great", hanzi: "很棒", pinyin: "hěn bàng" },
  good: { key: "good", hanzi: "不错", pinyin: "búcuò" },
  keep: { key: "keep", hanzi: "加油", pinyin: "jiāyóu" },
};

export function gradeOf(right: number, total: number): Grade {
  const share = total > 0 ? right / total : 0;
  if (share >= 1) return GRADES.perfect;
  if (share >= 0.8) return GRADES.great;
  return share >= 0.6 ? GRADES.good : GRADES.keep;
}
