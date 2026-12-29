import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/public/routes";

export const dynamic = "force-static";

/** Everything may be read; the app's own pages say "noindex" (next.config.ts). */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
