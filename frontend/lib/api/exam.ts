"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiRequest } from "@/lib/api/client";
import type { HskLevel } from "@/lib/api/types";

export type ExamPlan = {
  level: HskLevel;
  version: "2.0" | "3.0";
  scope: "level" | "all";
  /** YYYY-MM-DD, like the other days. */
  date: string;
  start: string;
  /** Last day for new words; then only reviews. */
  target: string;
  days_left: number;
  phase: "learn" | "review" | "day" | "passed";
  quizzes: string[];
  total: number;
  seen: number;
  seen_at_start: number;
  per_day: number;
  new_today: number;
  left_today: number;
  due: number;
  /** Words ahead of the plan; negative when behind. */
  ahead: number;
  ahead_days: number;
  series: { date: string; seen: number }[];
};
export type ExamChoice = Pick<ExamPlan, "level" | "date" | "scope">;

export const EXAM_KEY = ["exam"] as const;

/** null: no exam chosen, nothing is shown about it. */
export function useExam() {
  return useQuery({ queryKey: EXAM_KEY, queryFn: () => apiRequest<ExamPlan | null>("/v1/account/exam"), staleTime: 60_000 });
}

export const putExam = (body: ExamChoice) => apiRequest<ExamPlan>("/v1/account/exam", { method: "PUT", body });

export function useSaveExam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (choice: ExamChoice | null) =>
      choice ? putExam(choice) : apiRequest<void>("/v1/account/exam", { method: "DELETE" }).then(() => null),
    onSuccess: (plan) => queryClient.setQueryData(EXAM_KEY, plan),
  });
}

/** A day of the plan, at noon so that no time zone moves it. */
export const dayOf = (iso: string) => new Date(`${iso}T12:00:00`);

/** YYYY-MM-DD on the learner's clock, `n` days from now. */
export function isoDay(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
