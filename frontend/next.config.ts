import type { NextConfig } from "next";

/** Pages behind the sign-in and one-off links: nothing to show in search results. */
const PRIVATE = [
  "account", "admin", "cards", "classifiers", "comprehension", "expression", "grammar", "handwriting", "leaderboard", "listening", "reading",
  "settings", "speaking", "tones", "weak", "welcome", "writing", "forgot-password", "reset-password", "verify-email",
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
