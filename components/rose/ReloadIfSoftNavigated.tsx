"use client";

import { useEffect } from "react";

/**
 * Safety net in the (rose) layout. A full page load runs the head scripts,
 * which mark <html> with "mo-js" before React starts. If this page was reached
 * by a client-side navigation instead (the old stylesheet still loaded, the
 * page scripts not run), load it again once. The session flag stops a loop if
 * the scripts are ever blocked.
 */
export default function ReloadIfSoftNavigated() {
  useEffect(() => {
    if (document.documentElement.classList.contains("mo-js")) return;
    try {
      const key = `rr-reloaded:${window.location.pathname}`;
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      return;
    }
    window.location.reload();
  }, []);
  return null;
}
