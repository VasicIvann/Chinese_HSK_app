/** Same rule as NICKNAME_RE in backend/app/services/progress_service.py. */
const NICKNAME_RE = /^[\p{L}\p{N}_][\p{L}\p{N}_ .\-']{1,18}[\p{L}\p{N}_.]$/u;

/** Spaces collapsed, as the server stores it. */
export function cleanNickname(value: string): string {
  return value.trim().split(/\s+/).join(" ");
}

export function isValidNickname(value: string): boolean {
  const name = cleanNickname(value);
  return NICKNAME_RE.test(name) && !name.includes("@");
}
