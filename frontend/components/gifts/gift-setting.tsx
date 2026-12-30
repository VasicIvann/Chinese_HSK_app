"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { GIFTS_KEY, putGiftSettings, useGifts, type GiftBox } from "@/lib/api/gifts";
import { messages, useT } from "@/lib/i18n";

const M = messages({
  en: { accept: "Receive gifts of coins from other learners" },
  fr: { accept: "Recevoir des pièces offertes par les autres joueurs" },
});

export function GiftSetting() {
  const t = useT(M);
  const queryClient = useQueryClient();
  const { data } = useGifts();
  const save = useMutation({
    mutationFn: putGiftSettings,
    onSuccess: ({ accept }) => queryClient.setQueryData<GiftBox>(GIFTS_KEY, (old) => old && { ...old, accept }),
  });
  return (
    <label className="flex items-center gap-2.5 text-sm">
      <input
        type="checkbox"
        className="h-4 w-4 accent-[var(--primary)]"
        checked={data?.accept ?? true}
        disabled={!data || save.isPending}
        onChange={(e) => save.mutate(e.target.checked)}
      />
      {t.accept}
    </label>
  );
}
