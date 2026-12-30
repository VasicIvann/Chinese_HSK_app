/** Facts shown on the legal pages, kept in one place. */
export const LEGAL = {
  siteName: "HSK Trainer",
  /** With "www": the address that answers. Without it, Vercel redirects here. */
  siteUrl: "https://www.hsktrainer.com",
  /** Data controller named in the privacy policy (non-professional publisher, see /legal). */
  controller: "Ivann Vasic",
  contactEmail: "ivannvasic05@gmail.com",
  /** Region of the Neon database. */
  databaseRegion: { en: "on servers in the United States (Virginia)", fr: "sur des serveurs aux États-Unis (Virginie)" },
  updated: { en: "30 December 2026", fr: "30 décembre 2026" },
} as const;
