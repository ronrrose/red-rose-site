"use client";

import { useEffect } from "react";
import { REDESIGN_PATHS } from "@/lib/rose-page";

/**
 * In the original site chrome: links to the redesigned pages load as a full
 * page, never as a Next.js client-side navigation.
 *
 * Both route groups sit under the same root layout, so Next would swap the
 * page in place: the old Tailwind stylesheet would stay loaded and the new
 * page's own scripts (entrance, Rose's player and scroll stage) would never
 * run. A capture listener runs before next/link's handler, and next/link
 * leaves a click alone once it is defaultPrevented.
 */
export default function HardNavToRedesign() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || !REDESIGN_PATHS.includes(url.pathname)) return;
      e.preventDefault();
      window.location.assign(url.href);
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
