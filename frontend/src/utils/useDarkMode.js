import { useState, useEffect } from "react";

const KEY = "selfdrop_dark_mode";

function systemDark() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

/**
 * Manages dark mode state.
 * Defaults to the user's system preference and keeps following it until
 * the user toggles explicitly; the choice is then persisted to localStorage.
 * Applies/removes 'dark' class on <html> element.
 */
export function useDarkMode() {
  const [dark, setDark] = useState(() => {
    const stored = localStorage.getItem(KEY);
    return stored !== null ? stored === "true" : systemDark();
  });

  // Follow system preference changes while no explicit choice is stored
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e) => {
      if (localStorage.getItem(KEY) === null) setDark(e.matches);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [dark]);

  const toggle = () => {
    setDark((d) => {
      const next = !d;
      localStorage.setItem(KEY, String(next));
      return next;
    });
  };

  return { dark, toggle };
}
