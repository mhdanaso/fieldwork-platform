"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Address } from "viem";
import { readRecentAgreements, recentStorageKey, rememberAgreement, writeRecentAgreements } from "@/lib/recent-agreements";

export function useRecentAgreements(contract?: Address) {
  const [ids, setIds] = useState<string[]>([]);
  const saved = useRef<string[]>([]);
  const [warning, setWarning] = useState("");
  useEffect(() => {
    saved.current = []; setIds([]); setWarning("");
    if (!contract) return;
    const read = () => {
      try { const next = readRecentAgreements(localStorage, contract); saved.current = next; setIds(next); }
      catch { setWarning("Browser history is unavailable. Agreements you open will remain listed for this page session."); }
    };
    read();
    const changed = (event: StorageEvent) => { if (!event.key || event.key === recentStorageKey(contract)) read(); };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, [contract]);
  const remember = useCallback((id: string) => {
    if (!contract) return;
    const next = rememberAgreement(saved.current, id);
    saved.current = next; setIds(next);
    try { writeRecentAgreements(localStorage, contract, next); setWarning(""); }
    catch { setWarning("Browser storage could not save this list. Your recent agreements remain available until you close this page."); }
  }, [contract]);
  return { ids, remember, warning };
}
