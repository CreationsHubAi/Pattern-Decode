import { useEffect, useState } from "react";

export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("truth_theme", dark ? "dark" : "light");
    } catch {
      // Private browsing: the choice just lasts for this visit.
    }
  }, [dark]);
  return [dark, setDark];
}

// A value kept in this browser, for things that belong to the reader rather than the topic
// (where they dragged a card, the phrases they are testing).
export function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Nothing to do: it stays in memory.
    }
  }, [key, value]);
  return [value, setValue];
}

export const loginPath = () => `/login?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`;
