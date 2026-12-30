import { pinyin } from "pinyin-pro";

import { VERSION_LEVELS, words } from "@/lib/public/content";

/**
 * Pinyin of an example sentence, written by words: "Yīnwèi xià yǔ, suǒyǐ wǒ méi qù."
 * The words of the official lists give their own pinyin (neutral tones included: "yìsi");
 * pinyin-pro, which reads the context, gives the rest. The rules below cover what both miss.
 */
const LONGEST = 6;

/** Words missing from the lists, or whose listed reading is not the one of the examples. */
const EXTRA: Record<string, string> = {
  英语: "Yīngyǔ",
  法语: "Fǎyǔ",
  春节: "Chūnjié",
  长城: "Chángchéng",
  上海: "Shànghǎi",
  班长: "bānzhǎng",
  有空: "yǒu kòng",
  孩子们: "háizimen",
  同学们: "tóngxuémen",
  学生们: "xuéshengmen",
  朋友们: "péngyoumen",
  人们: "rénmen",
  睡着: "shuìzháo",
  长不大: "zhǎng bu dà",
  长大: "zhǎngdà",
  高高兴兴: "gāogāoxìngxìng",
  谢谢: "xièxie",
  看看: "kànkan",
  问问: "wènwen",
  哈哈: "hāhā",
  得走: "děi zǒu",
  得自己: "děi zìjǐ",
  得早点儿: "děi zǎodiǎnr",
  得去: "děi qù",
  也得: "yě děi",
  打不得: "dǎ bu dé",
  骂不得: "mà bu dé",
  还给: "huán gěi",
  地上: "dìshang",
  会议室: "huìyìshì",
  马上来: "mǎshàng lái",
  中国画: "zhōngguóhuà",
  山水画: "shānshuǐhuà",
  聊聊天儿: "liáoliao tiānr",
  试试: "shìshi",
  尝尝: "chángchang",
  偷偷: "tōutōu",
  慢慢: "mànmàn",
  天天: "tiāntiān",
  依旧: "yījiù",
  人家: "rénjia",
  早点儿: "zǎodiǎnr",
  一向: "yíxiàng",
  法国: "Fǎguó",
  老王: "Lǎo Wáng",
  依照: "yīzhào",
  自从来了: "zìcóng lái le",
  草地上: "cǎodì shàng",
  明天天晴: "míngtiān tiān qíng",
  谈谈: "tántan",
  静音: "jìngyīn",
  个个: "gègè",
  用不着: "yòngbuzháo",
  哭不得: "kū bu dé",
  笑不得: "xiào bu dé",
  吃不得: "chī bu dé",
  马虎不得: "mǎhu bu dé",
  怎么着: "zěnmezhe",
  蘑菇: "mógu",
  第一回来: "dìyī huí lái",
  一起事故: "yī qǐ shìgù",
  代表团: "dàibiǎotuán",
  改编: "gǎibiān",
  房价: "fángjià",
  其次要: "qícì yào",
  以便: "yǐbiàn",
  大都: "dàdōu",
  雨伞: "yǔsǎn",
  再说一遍: "zài shuō yī biàn",
  得了: "dé le",
  学生会: "xuéshēnghuì",
  学生证: "xuéshēngzhèng",
  小王: "Xiǎo Wáng",
  小李: "Xiǎo Lǐ",
  小张: "Xiǎo Zhāng",
  小明: "Xiǎomíng",
};
const SURNAMES = new Set("李王张刘陈杨赵黄周吴马");
const TITLES = new Set(["老师", "先生", "小姐", "经理", "医生", "教授", "校长"]);
const PUNCTUATION: Record<string, string> = { "，": ",", "。": ".", "？": "?", "！": "!", "、": ",", "：": ":", "；": ";", "…": "…" };
const HAN = /\p{Script=Han}/u;

let known: Map<string, string> | null = null;

function dictionary(): Map<string, string> {
  if (known) return known;
  known = new Map(Object.entries(EXTRA));
  for (const version of ["3.0", "2.0"] as const)
    for (const level of VERSION_LEVELS[version])
      for (const word of words(version, level, "en"))
        if (word.hanzi.length > 1 && /^\p{Script=Han}+$/u.test(word.hanzi) && !known.has(word.hanzi))
          known.set(word.hanzi, word.pinyin.split("/")[0]);
  return known;
}

/** Cut into the fewest words; between equals, the longer word comes last (有 + 时间, not 有时 + 间). */
function segment(zh: string, dict: Map<string, string>): string[] {
  const chars = [...zh];
  const best: { count: number; from: number }[] = [{ count: 0, from: 0 }];
  for (let end = 1; end <= chars.length; end++) {
    best[end] = { count: best[end - 1].count + 1, from: end - 1 };
    for (let from = Math.max(0, end - LONGEST); from < end - 1; from++) {
      const word = chars.slice(from, end).join("");
      if (!dict.has(word)) continue;
      // "One person" is 一个 + 人, not 一 + 个人 (individual).
      if (word === "个人" && /[一二两三四五六七八九十几百来这那]/.test(chars[from - 1] ?? "")) continue;
      const count = best[from].count + 1;
      if (count <= best[end].count && !(count === best[end].count && best[end].from < from)) best[end] = { count, from };
    }
  }
  const out: string[] = [];
  for (let end = chars.length; end > 0; end = best[end].from) out.unshift(chars.slice(best[end].from, end).join(""));
  return out;
}

export function sentencePinyin(zh: string): string {
  const dict = dictionary();
  const syllables = pinyin(zh, { type: "array", toneSandhi: false });
  const tokens = segment(zh, dict);
  const out: string[] = [];
  let at = 0;
  tokens.forEach((token, i) => {
    const previous = out.length - 1;
    const syllable = syllables[at];
    if (dict.has(token)) out.push(dict.get(token)!);
    else if (token === "儿" && previous >= 0) out[previous] += "r";
    else if (token === "们" && previous >= 0) out[previous] += "men";
    // Particles: 高兴地说, 说得好. 地 "ground" and 得 "must" are in the lists above.
    else if (token === "地" || token === "得" || token === "的") out.push("de");
    else if (token === "还") out.push("hái");
    else if (token === "谁") out.push("shéi");
    // 只 counts animals after a number or a demonstrative; elsewhere it means "only".
    else if (token === "只") out.push(/[一二两三四五六七八九十几百这那哪每]$/.test(tokens[i - 1] ?? "") ? "zhī" : "zhǐ");
    else if (SURNAMES.has(token) && TITLES.has(tokens[i + 1])) out.push(syllable[0].toUpperCase() + syllable.slice(1));
    else if (HAN.test(token)) out.push(syllable);
    // Digits and Latin letters stay together.
    else if (/[\w%]/.test(token) && /[\w%]/.test(tokens[i - 1] ?? "")) out[previous] += token;
    else out.push(PUNCTUATION[token] ?? token);
    at += [...token].length;
  });
  const text = out
    .join(" ")
    .replace(/— —/g, "—")
    .replace(/\s+([,.?!:;”）)…])/g, "$1")
    .replace(/([“（(])\s+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  // Sentences start with a capital letter, quoted ones too.
  return text.replace(/(^|[.?!:]”?\s+|— )([“(]?)(\p{Ll})/gu, (all, before, quote, letter) =>
    before.startsWith(":") && !quote ? all : before + quote + letter.toUpperCase(),
  );
}
