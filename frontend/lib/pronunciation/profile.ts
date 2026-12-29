import type { VoiceProfile } from "@/lib/pronunciation/score";

/** The middle pitch of the learner's voice, kept on this device only. */
const KEY = "hsk.voice";

export function readProfile(): VoiceProfile | null {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "null") as VoiceProfile | null;
    return value && Number.isFinite(value.median) && Number.isFinite(value.count) ? value : null;
  } catch {
    return null;
  }
}

export function saveProfile(profile: VoiceProfile | null) {
  try {
    if (profile) localStorage.setItem(KEY, JSON.stringify(profile));
    else localStorage.removeItem(KEY);
  } catch {
    // private mode: learned again at the next visit
  }
}
