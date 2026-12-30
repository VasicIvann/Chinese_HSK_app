"use client";

import { useState } from "react";

import { DesignPrompt } from "@/components/design/design-prompt";
import { NicknamePrompt } from "@/components/progress/nickname-prompt";
import { useProgress } from "@/components/progress/progress-chips";
import { ReminderPrompt } from "@/components/reminder-prompt";
import { designOffered } from "@/lib/design";

/**
 * What the site asks learners who already have an account, one question a visit: the designs first
 * (once), else the nickname, else the daily reminder (once). Mounted in the app layout after sign-in, so always in a browser.
 */
export function ReturningPrompts() {
  const [askDesign] = useState(() => !designOffered());
  const [open, setOpen] = useState(true);
  const { data: progress } = useProgress();
  // Was the nickname asked during this visit? Then nothing else is.
  const [askNickname, setAskNickname] = useState<boolean>();
  if (progress && askNickname === undefined) setAskNickname(progress.nickname_prompt);
  if (!askDesign) return askNickname === false ? <ReminderPrompt /> : <NicknamePrompt />;
  return open ? <DesignPrompt onClose={() => setOpen(false)} /> : null;
}
