import { ListenButton } from "@/components/listen-button";
import type { Example } from "@/lib/public/content";
import { sentencePinyin } from "@/lib/public/pinyin";

/** Example sentences: characters, pinyin, meaning, and the sound. */
export function Examples({ items }: { items: Example[] }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {items.map((example) => (
        <li key={example.zh} className="flex items-start gap-2 py-4">
          <div className="min-w-0 flex-1">
            <p lang="zh-CN" className="hanzi text-xl leading-snug">
              {example.zh}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{sentencePinyin(example.zh)}</p>
            <p className="mt-1">{example.text}</p>
          </div>
          <ListenButton text={example.zh} className="shrink-0" />
        </li>
      ))}
    </ul>
  );
}

/** Explanations keep their line breaks as paragraphs. */
export function Paragraphs({ text }: { text: string }) {
  return (
    <div className="space-y-3 leading-relaxed">
      {text.split("\n").map((line, i) => (
        <p key={i}>{line}</p>
      ))}
    </div>
  );
}
