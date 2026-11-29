/**
 * useDocTemplate - Shared, persisted "print design" choice for quotes and
 * statements. Stored under one localStorage key so picking a template once
 * (from the Quotes page) applies consistently to every printed/PDF document
 * across the app (quotes, project/case statements), not just one screen.
 */
import { useState } from "react";

const KEY = "barq_doc_template";

export function useDocTemplate(): [string, (k: string) => void] {
  const [key, setKeyState] = useState<string>(() => {
    try { return localStorage.getItem(KEY) || "teal"; } catch { return "teal"; }
  });
  const setKey = (k: string) => {
    setKeyState(k);
    try { localStorage.setItem(KEY, k); } catch { /* ignore */ }
  };
  return [key, setKey];
}
