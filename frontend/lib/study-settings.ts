"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getAccountSettings, putAccountSettings } from "@/lib/api/endpoints";
import { PROGRESS_KEY } from "@/lib/api/progress";
import type { AccountSettings, DailyGoal, HskLevel } from "@/lib/api/types";
import { accountSettingsKey, DEFAULT_HSK_VERSION } from "@/lib/hsk-version";
import { tr } from "@/lib/i18n/language";
import { withinLevels } from "@/lib/levels";

/** XP a day; 10 vocabulary cards known = 50 XP. Same values as DAILY_GOALS on the server. */
export const DAILY_GOALS: DailyGoal[] = [50, 100, 200, 400];
export const DEFAULT_GOAL: DailyGoal = 100;

type StudyUpdate = { hsk_level?: HskLevel; daily_goal?: DailyGoal; onboarding?: false };

/** Level being prepared, daily goal and welcome steps, saved on the account. */
export function useStudySettings() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: accountSettingsKey, queryFn: getAccountSettings, staleTime: 5 * 60_000 });

  const mutation = useMutation({
    mutationFn: (update: StudyUpdate) => putAccountSettings(update),
    onMutate: async (update) => {
      await queryClient.cancelQueries({ queryKey: accountSettingsKey });
      const previous = queryClient.getQueryData<AccountSettings>(accountSettingsKey);
      queryClient.setQueryData<AccountSettings>(accountSettingsKey, {
        hsk_version: DEFAULT_HSK_VERSION,
        pinyin_locked: false,
        ...previous,
        ...update,
      });
      return { previous };
    },
    onError: (_error, _update, context) => {
      if (context?.previous) queryClient.setQueryData(accountSettingsKey, context.previous);
      toast.error(tr("Could not save. Check your connection.", "Impossible d'enregistrer. Vérifie ta connexion."));
    },
    onSuccess: (settings, update) => {
      queryClient.setQueryData(accountSettingsKey, settings);
      if (update.daily_goal) queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
    },
  });

  const saved = query.data?.hsk_level;
  return {
    level: saved ? withinLevels(saved, query.data?.hsk_version ?? DEFAULT_HSK_VERSION) : null,
    goal: query.data?.daily_goal ?? DEFAULT_GOAL,
    /** Undefined while the settings load. */
    onboarding: query.data ? (query.data.onboarding ?? false) : undefined,
    save: mutation.mutateAsync,
    isSaving: mutation.isPending,
  };
}
