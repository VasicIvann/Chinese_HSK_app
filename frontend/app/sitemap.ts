import type { MetadataRoute } from "next";

import { allPaths, SITE_URL } from "@/lib/public/routes";

export const dynamic = "force-static";

/** Every public page in both languages; each entry names its translation. */
export default function sitemap(): MetadataRoute.Sitemap {
  return allPaths().flatMap((paths) => {
    const languages = { en: `${SITE_URL}${paths.en}`, fr: `${SITE_URL}${paths.fr}`, "x-default": `${SITE_URL}${paths.en}` };
    return [paths.en, paths.fr].map((path) => ({ url: `${SITE_URL}${path}`, alternates: { languages } }));
  });
}
