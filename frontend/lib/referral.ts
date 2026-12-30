/** The code of the link a newcomer arrived with (/signup?code=MEI7K3QX), kept until it is used. */
const KEY = "hsk.referral";

export function rememberedCode(): string {
  if (typeof window === "undefined") return "";
  try {
    const fromLink = new URLSearchParams(window.location.search).get("code")?.slice(0, 40);
    if (fromLink) localStorage.setItem(KEY, fromLink);
    return fromLink ?? localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function forgetCode() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // storage blocked: there was nothing to forget
  }
}
