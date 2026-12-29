"use client";

import { messages, useLanguage, useT } from "@/lib/i18n";
import { STORIES, type Story } from "@/lib/public/stories";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    title: "Made by a learner who sat the exam",
    titleMany: "They passed their HSK",
    passed: (level: string, date: string) => `HSK ${level} passed, ${date}`,
  },
  fr: {
    title: "Fait par un apprenant qui a passé l’examen",
    titleMany: "Ils ont eu leur HSK",
    passed: (level: string, date: string) => `HSK ${level} obtenu, ${date}`,
  },
});

const LEVEL_HANZI = ["一", "二", "三", "四", "五"];

/** Learners who passed the HSK after preparing with the site (lib/public/stories.ts). */
export function Stories({ stories = STORIES }: { stories?: Story[] }) {
  const t = useT(M);
  if (stories.length === 0) return null;
  const many = stories.length > 1;
  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <h2 className="max-w-2xl text-3xl font-semibold tracking-[-0.02em] text-balance sm:text-[2.25rem]">
          {many ? t.titleMany : t.title}
        </h2>
        <ul className={cn("mt-10 grid gap-x-12 gap-y-12", many && "md:grid-cols-2 lg:grid-cols-3")}>
          {stories.map((story) => (
            <StoryItem key={story.name} story={story} compact={many} />
          ))}
        </ul>
      </div>
    </section>
  );
}

function StoryItem({ story, compact }: { story: Story; compact: boolean }) {
  const t = useT(M);
  const { language } = useLanguage();
  const quote = story.quote?.[language];
  const words = cn("text-pretty leading-relaxed", compact ? "text-lg" : "text-xl sm:text-2xl sm:leading-snug");
  return (
    <li className={cn("flex flex-col gap-6", !compact && "sm:flex-row sm:items-center sm:gap-10")}>
      <div aria-hidden className="flex shrink-0">
        {[LEVEL_HANZI[story.level - 1], "级"].map((char) => (
          <span
            key={char}
            className={cn(
              "tianzige hanzi-song -ml-[1.5px] flex items-center justify-center text-primary first:ml-0",
              compact ? "h-16 w-16 text-4xl" : "h-20 w-20 text-5xl sm:h-24 sm:w-24 sm:text-6xl"
            )}
          >
            {char}
          </span>
        ))}
      </div>
      <figure className="max-w-2xl">
        {quote ? (
          <blockquote className={words}>
            <p>{language === "fr" ? `«\u00a0${quote}\u00a0»` : `“${quote}”`}</p>
          </blockquote>
        ) : (
          <p className={words}>{story.text?.[language]}</p>
        )}
        <figcaption className="mt-4 text-sm">
          <span className="font-semibold">{story.name}</span>
          <span className="block text-muted-foreground">{t.passed(String(story.level), story.date[language])}</span>
        </figcaption>
      </figure>
    </li>
  );
}
