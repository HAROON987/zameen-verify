"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  function toggleTheme() {
    const root = document.documentElement;
    const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = nextTheme;
    try {
      window.localStorage.setItem("zv-theme", nextTheme);
    } catch {
      // Ignore storage restrictions (private mode, etc.).
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle light and dark mode"
      title="Toggle light and dark mode"
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] transition hover:border-[var(--green-line)] hover:text-[var(--green-text)]"
    >
      <Sun size={16} className="theme-icon-light" aria-hidden="true" />
      <Moon size={16} className="theme-icon-dark" aria-hidden="true" />
    </button>
  );
}
