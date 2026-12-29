"use client";

import { useState } from "react";

import { DesignPrompt } from "@/components/design/design-prompt";
import { NicknamePrompt } from "@/components/progress/nickname-prompt";
import { designOffered } from "@/lib/design";

/**
 * What the site asks learners who already have an account, one question a visit: the designs first
 * (once), else the nickname. Mounted in the app layout after sign-in, so always in a browser.
 */
export function ReturningPrompts() {
  const [askDesign] = useState(() => !designOffered());
  const [open, setOpen] = useState(true);
  if (!askDesign) return <NicknamePrompt />;
  return open ? <DesignPrompt onClose={() => setOpen(false)} /> : null;
}
