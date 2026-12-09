/**
 * Character-by-character correction of a dictation: which characters of the sentence
 * were written, which are missing, which typed ones are extra. Spaces and punctuation
 * are ignored (they are not heard).
 */

export type Mark = { char: string; ok: boolean };
export type DictationDiff = {
  /** The expected sentence, punctuation kept: `ok` false = missing or wrong. */
  expected: Mark[];
  /** What was typed (punctuation dropped): `ok` false = extra or wrong. */
  typed: Mark[];
  /** Expected characters found, out of the expected total. */
  found: number;
  total: number;
  /** Everything matches exactly. */
  correct: boolean;
};

const IGNORED = /[\s\p{P}\p{S}]/u;

export function dictationDiff(expectedText: string, typedText: string): DictationDiff {
  const expected = [...expectedText.normalize("NFKC")];
  const typed = [...typedText.normalize("NFKC")].filter((c) => !IGNORED.test(c));
  const exp = expected.map((c, i) => ({ c, i })).filter(({ c }) => !IGNORED.test(c));

  // Longest common subsequence between the expected characters and the typed ones.
  const n = exp.length;
  const m = typed.length;
  const table: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let a = n - 1; a >= 0; a--) {
    for (let b = m - 1; b >= 0; b--) {
      table[a][b] = exp[a].c === typed[b] ? table[a + 1][b + 1] + 1 : Math.max(table[a + 1][b], table[a][b + 1]);
    }
  }
  const matchedExp = new Set<number>();
  const matchedTyped = new Set<number>();
  for (let a = 0, b = 0; a < n && b < m; ) {
    if (exp[a].c === typed[b]) {
      matchedExp.add(exp[a].i);
      matchedTyped.add(b);
      a++;
      b++;
    } else if (table[a + 1][b] >= table[a][b + 1]) a++;
    else b++;
  }

  return {
    expected: expected.map((char, i) => ({ char, ok: IGNORED.test(char) || matchedExp.has(i) })),
    typed: typed.map((char, i) => ({ char, ok: matchedTyped.has(i) })),
    found: matchedExp.size,
    total: n,
    correct: n > 0 && matchedExp.size === n && m === n,
  };
}
