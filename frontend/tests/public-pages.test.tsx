import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { existsSync } from "node:fs";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push, replace: vi.fn() }) }));
vi.mock("@/lib/auth/auth-context", () => ({ useAuth: () => ({ user: null, isAuthenticated: false, isHydrating: false, signOut: vi.fn() }) }));
vi.mock("@/lib/api/admin", () => ({ useIsAdmin: () => false }));

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { GrammarPointPage } from "@/components/public/grammar";
import { MeasureWordPage } from "@/components/public/measure-words";
import { NewHskPage } from "@/components/public/new-hsk";
import { rowsHtml, VocabularyList } from "@/components/public/vocabulary";
import { comparedWithOld, grammarPoints, LANGS, LEVELS, measureWords, slugify, wordCount } from "@/lib/public/content";
import { FREE_RESOURCES, worksWithoutServer } from "@/lib/public/links";
import { allPaths, findList, findMeasureWord, findPoint, grammarPointPaths, vocabularyPaths } from "@/lib/public/routes";
import { sentencePinyin } from "@/lib/public/pinyin";
import { pageMetadata, summary } from "@/lib/public/seo";

const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

describe("addresses", () => {
  it("are unique, readable, and exist in both languages", () => {
    const all = allPaths();
    for (const lang of LANGS) {
      const paths = all.map((p) => p[lang]);
      expect(new Set(paths).size).toBe(paths.length);
      for (const path of paths) expect(path).toMatch(/^\/(fr\/?)?[a-z0-9/-]*$/);
    }
    expect(all.length).toBeGreaterThan(440);
  });

  it("lead back to the same content", () => {
    for (const lang of LANGS) {
      for (const p of grammarPoints(lang)) expect(findPoint(grammarPointPaths(p.id)[lang].split("/").pop()!, lang)?.id).toBe(p.id);
      for (const m of measureWords(lang)) expect(findMeasureWord(m.slug, lang)?.hanzi).toBe(m.hanzi);
      expect(findList(vocabularyPaths("2.0", 4)[lang].split("/").pop()!, lang)).toEqual({ version: "2.0", level: 4 });
    }
    expect(slugify("Quantité approximative : 一点儿")).toBe("quantite-approximative");
  });

  it("the links of the home page and footers exist, with the right numbers", () => {
    for (const lang of LANGS) {
      const known = allPaths().map((p) => p[lang]);
      for (const link of FREE_RESOURCES[lang]) expect(known).toContain(link.href);
      expect(FREE_RESOURCES[lang][2].text).toContain(String(grammarPoints(lang).length));
      expect(FREE_RESOURCES[lang][3].text).toContain(String(measureWords(lang).length));
    }
  });
});

describe("when the API is asleep", () => {
  it("public pages show no server message, the app does", () => {
    for (const { en, fr } of allPaths()) expect([en, fr].every(worksWithoutServer)).toBe(true);
    for (const page of ["/signin", "/comprehension", "/grammar", null]) expect(worksWithoutServer(page)).toBe(false);
  });
});

describe("search engines", () => {
  it("sitemap lists both languages of every page and names the translation", () => {
    const entries = sitemap();
    expect(entries).toHaveLength(allPaths().length * 2);
    const hsk3 = entries.find((e) => e.url === "https://www.hsktrainer.com/fr/vocabulaire-hsk/hsk-3");
    expect(hsk3?.alternates?.languages?.en).toBe("https://www.hsktrainer.com/hsk-vocabulary/hsk-3");
    expect(robots().sitemap).toBe("https://www.hsktrainer.com/sitemap.xml");
  });

  it("each page names its own address, its translation and an existing share image", () => {
    for (const image of ["home", "vocabulary", "grammar", "measure-words"] as const)
      for (const lang of LANGS) {
        const meta = pageMetadata({ lang, paths: vocabularyPaths("3.0", 1), title: "T", description: "D", image });
        expect(meta.alternates?.canonical).toBe(vocabularyPaths("3.0", 1)[lang]);
        expect(existsSync(`public/share/${image}-${lang}.png`)).toBe(true);
      }
  });

  it("descriptions are cut at a word", () => {
    expect(summary("court")).toBe("court");
    const cut = summary("mot ".repeat(80));
    expect(cut.length).toBeLessThanOrEqual(156);
    expect(cut).toMatch(/mot…$/);
  });
});

describe("content", () => {
  it("counts the words and follows them from the old lists", () => {
    expect(LEVELS.map((l) => wordCount("3.0", l).total)).toEqual([300, 500, 1000, 2000, 3600, 5400]);
    const c = comparedWithOld(1);
    expect(c.earlier).toBe(0);
    expect(c.same + c.later + c.absent).toBeGreaterThan(280);
  });

  it("escapes the word rows and writes readable pinyin", () => {
    expect(rowsHtml([{ hanzi: "a", pinyin: "b", meaning: "<c> & d", kinds: ["noun"] }], { noun: "nom" })).toContain("&lt;c&gt; &amp; d");
  });

  it("writes the pinyin of sentences by words, with neutral tones", () => {
    expect(sentencePinyin("因为下雨，所以我没去。")).toBe("Yīnwèi xià yǔ, suǒyǐ wǒ méi qù.");
    expect(sentencePinyin("昨天睡得太晚了。")).toBe("Zuótiān shuì de tài wǎn le.");
    expect(sentencePinyin("这本书很有意思。")).toBe("Zhè běn shū hěn yǒu yìsi.");
    expect(sentencePinyin("我们还有时间。")).toBe("Wǒmen hái yǒu shíjiān.");
    expect(sentencePinyin("他高兴地说：“谢谢！”")).toBe("Tā gāoxìng de shuō: “Xièxie!”");
    expect(sentencePinyin("时间不早了，我得走了。")).toBe("Shíjiān bù zǎo le, wǒ děi zǒu le.");
    expect(sentencePinyin("他一只手拿着书，只看了一页。")).toBe("Tā yī zhī shǒu ná zhe shū, zhǐ kàn le yī yè.");
  });
});

describe("pages", () => {
  it("word list: every row, a column can be hidden", () => {
    const { container } = wrap(<VocabularyList lang="fr" version="3.0" level={1} />);
    expect(screen.getByRole("heading", { level: 1, name: "Liste de vocabulaire HSK 1" })).toBeInTheDocument();
    expect(container.querySelectorAll("tbody tr")).toHaveLength(300);
    fireEvent.click(screen.getByRole("button", { name: "Masquer le sens" }));
    expect(container.querySelector(".word-list")).toHaveAttribute("data-hide", "meaning");
  });

  it("grammar point: explanation, examples with sound, answer, neighbours; English whatever the browser", () => {
    const point = grammarPoints("en")[10];
    wrap(<GrammarPointPage lang="en" point={point} />);
    expect(screen.getByRole("heading", { level: 1, name: point.title })).toBeInTheDocument();
    expect(screen.getAllByText("Show the answer")).toHaveLength(point.quiz.length);
    expect(screen.getAllByRole("button", { name: /^Listen to/ })).toHaveLength(point.examples.length);
    expect(screen.getByRole("link", { name: "Practise for free" })).toHaveAttribute("href", "/signup");
    // Choosing French opens the French page.
    fireEvent.click(screen.getByTestId("language-toggle"));
    expect(push).toHaveBeenCalledWith(grammarPointPaths(point.id).fr);
  });

  it("measure word: nouns, examples and mistakes", () => {
    const item = measureWords("fr").find((m) => m.hanzi === "本")!;
    wrap(<MeasureWordPage lang="fr" item={item} />);
    expect(screen.getByRole("heading", { level: 1, name: "Le classificateur 本 (běn)" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Erreurs fréquentes" })).toBeInTheDocument();
  });

  it("new HSK guide: official totals", () => {
    wrap(<NewHskPage lang="en" />);
    const table = screen.getByRole("table", { name: "Words to know at each level" });
    expect(within(table).getByText("3,600")).toBeInTheDocument();
    expect(within(table).getByText("5,400")).toBeInTheDocument();
    expect(within(table).getByText("2,500")).toBeInTheDocument();
  });
});
