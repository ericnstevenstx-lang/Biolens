"use client";
import { useCallback, useEffect, useState } from "react";

// My switches live only in this browser (localStorage). Nothing is sent
// anywhere, which keeps the site's "no tracking" promise. Sharing a switch
// with the community count would be a separate, explicit opt-in.

export type SwitchStatus = "considered" | "self-reported" | "confirmed" | "returned" | "kept" | "asked";

export interface SwitchRecord {
  id: string;
  fromId: string;
  toId: string | null;
  status: SwitchStatus;
  reason: string | null;
  at: string;
}

const KEY = "biolens-beta-switches";

function read(): SwitchRecord[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}

export function useSwitches() {
  const [items, setItems] = useState<SwitchRecord[]>([]);
  useEffect(() => { setItems(read()); }, []);
  const write = useCallback((next: SwitchRecord[]) => {
    localStorage.setItem(KEY, JSON.stringify(next));
    setItems(next);
  }, []);
  const add = useCallback((r: Omit<SwitchRecord, "id" | "at">) => {
    const rec: SwitchRecord = { ...r, id: Math.random().toString(36).slice(2), at: new Date().toISOString() };
    write([rec, ...read()]);
    return rec;
  }, [write]);
  const update = useCallback((id: string, patch: Partial<SwitchRecord>) => {
    write(read().map(r => (r.id === id ? { ...r, ...patch } : r)));
  }, [write]);
  const remove = useCallback((id: string) => write(read().filter(r => r.id !== id)), [write]);
  const clear = useCallback(() => write([]), [write]);
  return { items, add, update, remove, clear };
}

export const REASONS = [
  "Family health",
  "Made in the USA or region",
  "Lasts longer",
  "Full disclosure",
  "Less plastic",
  "Price stability",
];

export const STATUS_LABEL: Record<SwitchStatus, string> = {
  considered: "Saved to consider",
  "self-reported": "You said you bought it",
  confirmed: "Confirmed order",
  returned: "Returned",
  kept: "Keeping what you own",
  asked: "Asked the maker",
};
