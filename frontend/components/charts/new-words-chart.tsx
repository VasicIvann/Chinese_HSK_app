"use client";

import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { useLocale, useTr } from "@/lib/i18n";
import { currentLocale } from "@/lib/i18n/language";

type Day = { date: string; new: number };

const longDate = (iso: unknown) =>
  typeof iso === "string"
    ? new Date(`${iso}T12:00:00`).toLocaleDateString(currentLocale(), { weekday: "short", day: "numeric", month: "short" })
    : "";

/**
 * Average of new words per calendar day, from the first day with new words in the period:
 * days off after that count as 0, days before the learner started do not count.
 */
export function averagePerDay(days: Day[]): { average: number; days: number } {
  const start = days.findIndex((d) => d.new > 0);
  if (start < 0) return { average: 0, days: 0 };
  const span = days.slice(start);
  return { average: span.reduce((n, d) => n + d.new, 0) / span.length, days: span.length };
}

/** Words seen for the first time each day, with the period's average as a dashed line. */
export function NewWordsChart({ days }: { days: Day[] }) {
  const t = useTr();
  const locale = useLocale();
  const total = days.reduce((n, d) => n + d.new, 0);
  if (total === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
        {t("No new words in this period yet.", "Pas encore de nouveau mot sur cette période.")}
      </div>
    );
  }
  const { average: avg, days: counted } = averagePerDay(days);
  const today = days[days.length - 1];
  const rounded = Math.round(avg * 10) / 10;
  const peak = Math.max(...days.map((d) => d.new));
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm">
        <span className="font-semibold tabular-nums">{today?.new ?? 0}</span>{" "}
        <span className="text-muted-foreground">{t("today · average", "aujourd'hui · moyenne")}</span>{" "}
        <span className="font-semibold tabular-nums">{rounded.toLocaleString(locale)}</span>{" "}
        <span className="text-muted-foreground">
          {t("per day", "par jour")}
          {counted < days.length
            ? t(
                ` (over ${counted} day${counted === 1 ? "" : "s"}, since your first new word)`,
                ` (sur ${counted} jour${counted > 1 ? "s" : ""}, depuis ton premier nouveau mot)`
              )
            : ""}{" "}
          · {t(`${total.toLocaleString(locale)} in ${days.length} days`, `${total.toLocaleString(locale)} en ${days.length} jours`)}
        </span>
      </p>
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={days} margin={{ top: 12, right: 8, left: -16, bottom: 0 }} barCategoryGap="15%">
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis
              dataKey="date"
              tickFormatter={(value: string) => value.slice(5)} // MM-DD, like the charts next to it
              stroke="var(--color-muted-foreground)"
              fontSize={11}
              interval="preserveStartEnd"
              minTickGap={24}
            />
            <YAxis stroke="var(--color-muted-foreground)" fontSize={11} allowDecimals={false} />
            <Tooltip
              contentStyle={{
                background: "var(--color-popover)",
                border: "1px solid var(--color-border)",
                borderRadius: "8px",
                fontSize: 13,
              }}
              labelStyle={{ color: "var(--color-popover-foreground)", fontWeight: 600 }}
              itemStyle={{ color: "var(--color-popover-foreground)" }}
              cursor={{ fill: "var(--color-muted)", opacity: 0.6 }}
              labelFormatter={longDate}
              formatter={(value) => [
                t(
                  `${value} new word${Number(value) === 1 ? "" : "s"}`,
                  `${value} nouveau${Number(value) > 1 ? "x" : ""} mot${Number(value) > 1 ? "s" : ""}`
                ),
                t("That day", "Ce jour-là"),
              ]}
            />
            <ReferenceLine
              y={avg}
              stroke="var(--color-foreground)"
              strokeDasharray="5 4"
              strokeOpacity={0.55}
              // Label on the line, unless the line sits too low (it would run into the axis).
              label={
                avg >= peak * 0.12
                  ? {
                      value: `${t("average", "moyenne")} ${rounded.toLocaleString(locale)}`,
                      position: "insideTopRight",
                      fontSize: 11,
                      fill: "var(--color-muted-foreground)",
                    }
                  : undefined
              }
            />
            <Bar dataKey="new" fill="var(--viz-vocab)" radius={[3, 3, 0, 0]} maxBarSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
