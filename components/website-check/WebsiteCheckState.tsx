"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { WebsiteCheckResult } from "@/lib/website-check/types";

/**
 * Page state shared by the check form, the results and the report form. It
 * lives in memory only: nothing is written to storage or cookies.
 */

export type WebsiteCheckState = {
  result: WebsiteCheckResult;
  /** Sent back unchanged with a report request, so the server can trust the result. */
  signature: string | null;
  /** A note from the server, for example when an earlier result is shown again. */
  note: string | null;
};

type Ctx = {
  check: WebsiteCheckState | null;
  setCheck: (s: WebsiteCheckState | null) => void;
};

const WebsiteCheckContext = createContext<Ctx | null>(null);

export function WebsiteCheckProvider({ children }: { children: ReactNode }) {
  const [check, setCheck] = useState<WebsiteCheckState | null>(null);
  const value = useMemo(() => ({ check, setCheck }), [check]);
  return <WebsiteCheckContext.Provider value={value}>{children}</WebsiteCheckContext.Provider>;
}

export function useWebsiteCheck(): Ctx {
  const ctx = useContext(WebsiteCheckContext);
  if (!ctx) throw new Error("useWebsiteCheck outside WebsiteCheckProvider");
  return ctx;
}
