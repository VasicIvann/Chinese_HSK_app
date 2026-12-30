import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_SC } from "next/font/google";
import { Toaster } from "sonner";

import { DESIGN_SCRIPT } from "@/lib/design-script";
import { Providers } from "@/components/providers";
import { LEGAL } from "@/lib/legal";
import { cn } from "@/lib/utils";

// Typefaces of the designs (Settings): the files are only downloaded by the pages that use them.
import "@fontsource-variable/alegreya";
import "@fontsource/alegreya-sans/400.css";
import "@fontsource/alegreya-sans/500.css";
import "@fontsource/alegreya-sans/700.css";
import "@fontsource/jersey-10";
import "@fontsource/philosopher/700.css";

import "./globals.css";
import "./designs.css";
import "./session.css";
import "./game.css";
import "./wheel.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const notoSansSC = Noto_Sans_SC({
  variable: "--font-noto-sc",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(LEGAL.siteUrl),
  title: {
    default: "HSK Trainer",
    template: "%s — HSK Trainer",
  },
  description:
    "Prepare the HSK exam: spaced-repetition vocabulary, listening, reading and writing in the real exam format, with AI corrections.",
  applicationName: "HSK Trainer",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "HSK Trainer" },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf8f3" },
    { media: "(prefers-color-scheme: dark)", color: "#1d1a18" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        inter.variable,
        notoSansSC.variable,
        "h-full antialiased"
      )}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {/* Before anything is painted, so the chosen design never appears late. */}
        <script dangerouslySetInnerHTML={{ __html: DESIGN_SCRIPT }} />
        <Providers>{children}</Providers>
        {/* Colours of the theme and the design in use: see "Notices" in designs.css. */}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
