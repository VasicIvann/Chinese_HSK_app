"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { countPage } from "@/lib/api/site";

/** Counts each page shown (anonymous, see lib/api/site.ts). */
export function VisitCounter() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname) countPage(pathname);
  }, [pathname]);
  return null;
}
