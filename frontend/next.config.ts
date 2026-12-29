import type { NextConfig } from "next";

/** Pages behind the sign-in and one-off links: nothing to show in search results. */
const PRIVATE = [
  "account", "admin", "classifiers", "comprehension", "expression", "grammar", "leaderboard", "listening", "reading",
  "settings", "tones", "welcome", "writing", "forgot-password", "reset-password", "verify-email",
];

const nextConfig: NextConfig = {
  async headers() {
    return PRIVATE.map((page) => ({
      source: `/${page}`,
      headers: [{ key: "X-Robots-Tag", value: "noindex" }],
    }));
  },
};

export default nextConfig;
