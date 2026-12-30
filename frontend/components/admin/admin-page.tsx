"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Lock, Search, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { GiftsSection, GiveFromSite } from "@/components/admin/gifts-section";
import { FeedbackSection } from "@/components/admin/feedback-section";
import { ReportsSection } from "@/components/admin/reports-section";
import { TrafficSection } from "@/components/admin/traffic-section";
import { StudyStatsSection, useTabInfo } from "@/components/dashboard/study-stats";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ADMIN_SECTIONS, getAdminUsers, getAdminUserStats, type AdminUser } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";
import { messages, useT } from "@/lib/i18n";
import { currentLocale, tr } from "@/lib/i18n/language";
import { cn } from "@/lib/utils";

type SortKey = "last_active_at" | "created_at" | "words_seen" | "reviews_7d" | "claude_tokens";

const SORTS: SortKey[] = ["last_active_at", "created_at", "words_seen", "reviews_7d", "claude_tokens"];

const M = messages({
  en: {
    sorts: {
      last_active_at: "Last activity",
      created_at: "Sign-up",
      words_seen: "Words seen",
      reviews_7d: "Reviews 7 d",
      claude_tokens: "Claude tokens",
    },
    forbidden: "This page is for the administrator only.",
    loadFailed: "Could not load the accounts.",
    intro: "Registered accounts and their activity, read-only: counters and dates only (no password, texts or drawings).",
    users: "registered accounts",
    usersSub: (w: number, m: number) => `+${w} in 7 d · +${m} in 30 d`,
    activeToday: "active today",
    activeSub: (w: number, m: number) => `${w} in 7 d · ${m} in 30 d`,
    reviews7: "cards reviewed in 7 d",
    tokens: "Claude tokens (total)",
    signups: "Sign-ups per week",
    signupsHow: "New accounts over the last 12 weeks (weeks starting on Monday).",
    weekOf: (d: string) => `Week of ${d}`,
    nAccounts: (n: number) => `${n} account${n === 1 ? "" : "s"}`,
    signupsLabel: "Sign-ups",
    accounts: (n: number) => `Accounts (${n})`,
    search: "Search an email",
    sortBy: "Sort by",
    account: "Account",
    lastActivity: "Last activity",
    activeDays: "Active days (30 d)",
    words: "Words seen · mastered",
    reviews: "Reviews · 7 d",
    questions: "Exercise questions",
    texts: "Texts · drawings",
    joined: (d: string, v: string) => `joined ${d} · HSK ${v}`,
    calls: (n: string) => `${n} calls`,
    noMatch: "No account matches.",
    allAccounts: "All accounts",
    joinedLong: (d: string, v: string, ago: string) => `Joined ${d} · HSK ${v} · last activity ${ago}`,
    wordsSeen: "words seen",
    mastered: (n: string) => `${n} mastered`,
    cardsReviewed: "cards reviewed",
    last7: (n: string) => `${n} in the last 7 days`,
    exerciseQuestions: "exercise questions",
    claudeCalls: "calls to Claude",
  },
  fr: {
    sorts: {
      last_active_at: "Dernière activité",
      created_at: "Inscription",
      words_seen: "Mots vus",
      reviews_7d: "Révisions 7 j",
      claude_tokens: "Tokens Claude",
    },
    forbidden: "Cette page est réservée à l'administrateur.",
    loadFailed: "Impossible de charger les comptes.",
    intro: "Les comptes inscrits et leur activité, en lecture seule : uniquement des compteurs et des dates (ni mot de passe, ni textes, ni dessins).",
    users: "comptes inscrits",
    usersSub: (w: number, m: number) => `+${w} en 7 j · +${m} en 30 j`,
    activeToday: "actifs aujourd'hui",
    activeSub: (w: number, m: number) => `${w} en 7 j · ${m} en 30 j`,
    reviews7: "cartes révisées en 7 j",
    tokens: "tokens Claude (total)",
    signups: "Inscriptions par semaine",
    signupsHow: "Nouveaux comptes sur les 12 dernières semaines (semaines commençant le lundi).",
    weekOf: (d: string) => `Semaine du ${d}`,
    nAccounts: (n: number) => `${n} compte${n > 1 ? "s" : ""}`,
    signupsLabel: "Inscriptions",
    accounts: (n: number) => `Comptes (${n})`,
    search: "Chercher un e-mail",
    sortBy: "Trier par",
    account: "Compte",
    lastActivity: "Dernière activité",
    activeDays: "Jours actifs (30 j)",
    words: "Mots vus · maîtrisés",
    reviews: "Révisions · 7 j",
    questions: "Questions d'exercices",
    texts: "Textes · dessins",
    joined: (d: string, v: string) => `inscrit le ${d} · HSK ${v}`,
    calls: (n: string) => `${n} appels`,
    noMatch: "Aucun compte ne correspond.",
    allAccounts: "Tous les comptes",
    joinedLong: (d: string, v: string, ago: string) => `Inscrit le ${d} · HSK ${v} · dernière activité ${ago}`,
    wordsSeen: "mots vus",
    mastered: (n: string) => `${n} maîtrisés`,
    cardsReviewed: "cartes révisées",
    last7: (n: string) => `${n} ces 7 derniers jours`,
    exerciseQuestions: "questions d'exercices",
    claudeCalls: "appels à Claude",
  },
});

const nf = (n: number) => n.toLocaleString(currentLocale());
const dateFr = (iso: string) => new Date(iso).toLocaleDateString(currentLocale(), { day: "numeric", month: "short", year: "numeric" });

/** "3 h ago" / "il y a 3 h", "yesterday" / "hier". */
export function ago(iso: string | null, now = Date.now()): string {
  if (!iso) return tr("never", "jamais");
  const ms = now - new Date(iso.endsWith("Z") ? iso : `${iso}Z`).getTime();
  const min = Math.max(0, Math.round(ms / 60_000));
  if (min < 1) return tr("just now", "à l'instant");
  if (min < 60) return tr(`${min} min ago`, `il y a ${min} min`);
  const h = Math.round(min / 60);
  if (h < 24) return tr(`${h} h ago`, `il y a ${h} h`);
  const d = Math.round(h / 24);
  if (d === 1) return tr("yesterday", "hier");
  if (d < 60) return tr(`${d} d ago`, `il y a ${d} j`);
  return tr(`${Math.round(d / 30)} months ago`, `il y a ${Math.round(d / 30)} mois`);
}

const totalQuestions = (u: AdminUser) => ADMIN_SECTIONS.reduce((n, s) => n + (u.questions[s] ?? 0), 0);

export function AdminPage() {
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("last_active_at");
  const t = useT(M);
  const tabInfo = useTabInfo();
  const query = useQuery({ queryKey: ["admin-users"], queryFn: getAdminUsers, retry: false });

  const users = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = (query.data?.users ?? []).filter((u) => !term || u.email.toLowerCase().includes(term) || (u.nickname ?? "").toLowerCase().includes(term));
    return [...list].sort((a, b) => {
      const va = a[sort] ?? "";
      const vb = b[sort] ?? "";
      return va < vb ? 1 : va > vb ? -1 : 0;
    });
  }, [query.data, search, sort]);

  if (query.isError) {
    const forbidden = query.error instanceof ApiError && query.error.status === 403;
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground">
          <Lock className="h-6 w-6" />
          {forbidden ? t.forbidden : t.loadFailed}
        </CardContent>
      </Card>
    );
  }
  if (query.isLoading || !query.data) return <Skeleton className="h-96 w-full" />;
  if (selected) return <UserDetail user={selected} onBack={() => setSelected(null)} />;

  const { summary } = query.data;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          <ShieldCheck className="h-7 w-7 text-primary" />
          Admin
        </h1>
        <p className="mt-1 text-muted-foreground">{t.intro}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile value={summary.users} label={t.users} sub={t.usersSub(summary.signups_7d, summary.signups_30d)} />
        <Tile value={summary.active_today} label={t.activeToday} sub={t.activeSub(summary.active_7d, summary.active_30d)} />
        <Tile value={summary.reviews_7d} label={t.reviews7} />
        <Tile value={summary.claude_tokens} label={t.tokens} />
      </div>

      <TrafficSection />
      <FeedbackSection />
      <GiftsSection />

      <Card>
        <CardHeader>
          <CardTitle>{t.signups}</CardTitle>
          <CardDescription>{t.signupsHow}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={query.data.signups_per_week} margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barCategoryGap="20%">
                <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="week"
                  stroke="var(--color-muted-foreground)"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(w: string) => `${w.slice(8, 10)}/${w.slice(5, 7)}`}
                />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={10} tickLine={false} axisLine={false} width={28} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: "var(--color-popover-foreground)", fontWeight: 600 }}
                  itemStyle={{ color: "var(--color-popover-foreground)" }}
                  cursor={{ fill: "var(--color-muted)", opacity: 0.6 }}
                  labelFormatter={(w) => t.weekOf(dateFr(String(w)))}
                  formatter={(v) => [t.nAccounts(Number(v)), t.signupsLabel]}
                />
                <Bar dataKey="count" fill="var(--viz-vocab)" radius={[3, 3, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle>{t.accounts(users.length)}</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.search} className="pl-9" />
            </div>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              {t.sortBy}
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="h-10 rounded-md border border-input bg-background px-2 text-sm text-foreground"
              >
                {SORTS.map((key) => (
                  <option key={key} value={key}>
                    {t.sorts[key]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="py-2 pr-3 font-medium">{t.account}</th>
                  <th className="py-2 pr-3 font-medium">{t.lastActivity}</th>
                  <th className="py-2 pr-3 text-right font-medium">{t.activeDays}</th>
                  <th className="py-2 pr-3 text-right font-medium">{t.words}</th>
                  <th className="py-2 pr-3 text-right font-medium">{t.reviews}</th>
                  <th className="py-2 pr-3 text-right font-medium">{t.questions}</th>
                  <th className="py-2 pr-3 text-right font-medium">{t.texts}</th>
                  <th className="py-2 text-right font-medium">Claude</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => setSelected(u)}
                    className="cursor-pointer border-b border-border last:border-0 hover:bg-accent/40"
                  >
                    <td className="py-2 pr-3">
                      <button type="button" className="text-left font-medium hover:underline" onClick={() => setSelected(u)}>
                        {u.email}
                      </button>
                      <span className="block text-xs text-muted-foreground">
                        {u.nickname && `${u.nickname}, `}
                        {t.joined(dateFr(u.created_at), u.hsk_version)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-2 pr-3">
                      <span className={cn(u.active_today && "font-medium text-emerald-700 dark:text-emerald-300")}>{ago(u.last_active_at)}</span>
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">{u.active_days_30}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {nf(u.words_seen)} · {nf(u.words_mastered)}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {nf(u.reviews)} · {nf(u.reviews_7d)}
                    </td>
                    <td
                      className="py-2 pr-3 text-right tabular-nums"
                      title={ADMIN_SECTIONS.map((s) => `${tabInfo[s].label}: ${u.questions[s]}`).join("\n")}
                    >
                      {nf(totalQuestions(u))}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {u.expressions} · {u.drawings}
                    </td>
                    <td className="whitespace-nowrap py-2 text-right tabular-nums">
                      {t.calls(nf(u.claude_calls))}
                      <span className="block text-xs text-muted-foreground">{nf(u.claude_tokens)} tokens</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {users.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">{t.noMatch}</p>}
        </CardContent>
      </Card>

      <ReportsSection />
    </div>
  );
}

function Tile({ value, label, sub }: { value: number; label: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <p className="text-2xl font-semibold tabular-nums">{nf(value)}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

function UserDetail({ user, onBack }: { user: AdminUser; onBack: () => void }) {
  const t = useT(M);
  const tabInfo = useTabInfo();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Button variant="ghost" size="sm" onClick={onBack} className="self-start">
          <ArrowLeft className="h-4 w-4" />
          {t.allAccounts}
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">{user.email}</h1>
        <p className="text-sm text-muted-foreground">
          {t.joinedLong(dateFr(user.created_at), user.hsk_version, ago(user.last_active_at))}
        </p>
        <GiveFromSite user={user} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile value={user.words_seen} label={t.wordsSeen} sub={t.mastered(nf(user.words_mastered))} />
        <Tile value={user.reviews} label={t.cardsReviewed} sub={t.last7(nf(user.reviews_7d))} />
        <Tile
          value={totalQuestions(user)}
          label={t.exerciseQuestions}
          sub={ADMIN_SECTIONS.filter((s) => user.questions[s]).map((s) => `${tabInfo[s].label} ${user.questions[s]}`).join(" · ") || undefined}
        />
        <Tile value={user.claude_calls} label={t.claudeCalls} sub={`${nf(user.claude_tokens)} tokens`} />
      </div>
      <StudyStatsSection
        queryKey={["admin-user-stats", user.id]}
        load={async (days) => (await getAdminUserStats(user.id, days)).stats}
      />
    </div>
  );
}
