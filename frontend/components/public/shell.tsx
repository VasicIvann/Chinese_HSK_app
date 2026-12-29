import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/legal/site-footer";
import { PageLanguage, StartLink } from "@/components/public/client";
import { TopNav } from "@/components/top-nav";
import type { Lang } from "@/lib/public/content";
import { hubPaths, type Paths } from "@/lib/public/routes";
import { breadcrumbJsonLd, type Crumb } from "@/lib/public/seo";
import { cn } from "@/lib/utils";

export function JsonLd({ data }: { data: object }) {
  // "<" escaped: the text can never close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

const T = {
  en: { home: "Home", crumbs: "You are here", signedIn: "Open the app" },
  fr: { home: "Accueil", crumbs: "Fil d'Ariane", signedIn: "Ouvrir l'appli" },
};

/** Frame of the public pages: the site's header and footer, the breadcrumb and one column of content. */
export function PublicPage({
  lang,
  paths,
  crumbs,
  wide = false,
  children,
}: {
  lang: Lang;
  paths: Paths;
  /** From the section down to this page (the home page is added). */
  crumbs: Crumb[];
  wide?: boolean;
  children: ReactNode;
}) {
  const t = T[lang];
  const trail = [{ name: t.home, path: hubPaths("home")[lang] }, ...crumbs];
  return (
    <PageLanguage language={lang} other={paths[lang === "fr" ? "en" : "fr"]}>
      <JsonLd data={breadcrumbJsonLd(trail)} />
      <div lang={lang} className="flex min-h-full flex-1 flex-col">
        <TopNav />
        <main className={cn("mx-auto w-full flex-1 px-4 pb-20 pt-6 sm:px-6 sm:pt-8", wide ? "max-w-5xl" : "max-w-3xl")}>
          <nav aria-label={t.crumbs} className="mb-8 sm:mb-10">
            <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
              {trail.map((crumb, i) => (
                <li key={crumb.path} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden />}
                  {i === trail.length - 1 ? (
                    <span aria-current="page">{crumb.name}</span>
                  ) : (
                    <Link href={crumb.path} className="underline-offset-4 hover:text-foreground hover:underline">
                      {crumb.name}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>
          {children}
        </main>
        <SiteFooter />
      </div>
    </PageLanguage>
  );
}

/** Page title, with a character written in its practice square (田字格). */
export function PageTitle({ hanzi, title, children }: { hanzi?: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex flex-col-reverse gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-10">
      <div className="min-w-0 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-[2.6rem] sm:leading-[1.12]">{title}</h1>
        {children && <div className="mt-4 space-y-3 text-lg leading-relaxed text-muted-foreground">{children}</div>}
      </div>
      {hanzi && (
        <div aria-hidden className="flex shrink-0">
          {[...hanzi].map((char, i) => (
            <span
              key={i}
              className="tianzige hanzi-song -ml-[1.5px] flex h-20 w-20 items-center justify-center text-5xl text-primary first:ml-0 sm:h-28 sm:w-28 sm:text-7xl"
            >
              {char}
            </span>
          ))}
        </div>
      )}
    </header>
  );
}

export function Heading({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-24 text-2xl font-semibold tracking-tight">
      {children}
    </h2>
  );
}

/** What the app adds to the page just read. */
export function Practise({ lang, title, text, button }: { lang: Lang; title: string; text: string; button: string }) {
  return (
    <aside className="flex flex-col gap-5 rounded-3xl bg-foreground px-6 py-8 text-background sm:flex-row sm:items-center sm:justify-between sm:px-10">
      <div className="max-w-md">
        <p className="text-xl font-semibold tracking-tight">{title}</p>
        <p className="mt-1.5 opacity-80">{text}</p>
      </div>
      <StartLink signedOut={button} signedIn={T[lang].signedIn} />
    </aside>
  );
}

/** The levels as a row of links; the current one is marked. */
export function LevelLinks({ label, items }: { label: string; items: { name: string; href: string; current?: boolean }[] }) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={item.current ? "page" : undefined}
              className={cn(
                "flex h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                item.current ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:bg-accent"
              )}
            >
              {item.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
