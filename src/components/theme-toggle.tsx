"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

function updateBrowserTheme(theme: string) {
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach(meta => {
    meta.content = theme === "dark" ? "#14151a" : "#f8f9fc";
    meta.removeAttribute("media");
  });
}

export function ThemeToggle() {
  const [theme, setTheme] = useState("light");
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      let saved: string | null = null;
      try { saved = localStorage.getItem("fieldwork:theme"); } catch { /* System preference still works without storage. */ }
      const next = saved === "light" || saved === "dark" ? saved : media.matches ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;
      updateBrowserTheme(next);
      setTheme(next);
    };
    apply();
    media.addEventListener("change", apply);
    window.addEventListener("storage", apply);
    return () => { media.removeEventListener("change", apply); window.removeEventListener("storage", apply); };
  }, []);
  return <button type="button" className="theme-toggle icon-button" aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} onClick={() => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    updateBrowserTheme(next);
    setTheme(next);
    try { localStorage.setItem("fieldwork:theme", next); } catch { /* Apply for this page even if storage is blocked. */ }
  }}>{theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}</button>;
}
