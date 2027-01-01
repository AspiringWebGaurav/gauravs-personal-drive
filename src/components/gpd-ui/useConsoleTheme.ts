"use client";

import { useCallback, useEffect, useState } from "react";

export type ConsoleThemeMode = "paper" | "light" | "dark";

const STORAGE_THEME_KEY = "app-theme";
const CONSOLE_THEME_EVENT = "gpd-theme-change";

export function applyConsoleTheme(mode: ConsoleThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = mode;
  if (mode === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  try {
    window.localStorage.setItem(STORAGE_THEME_KEY, mode);
  } catch {
    // Ignore storage restrictions
  }
}

export function transitionConsoleTheme(
  mode: ConsoleThemeMode,
  origin?: { x: number; y: number } | null
) {
  if (typeof document === "undefined") return;

  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const doc = document as Document & {
    startViewTransition?: (callback: () => void) => {
      ready: Promise<void>;
    };
  };

  if (prefersReduced || typeof doc.startViewTransition !== "function") {
    applyConsoleTheme(mode);
    return;
  }

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? window.innerHeight / 2;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const transition = doc.startViewTransition(() => {
    applyConsoleTheme(mode);
  });

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 420,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    })
    .catch(() => {
      // Ignore interrupted transitions
    });
}

export function readStoredConsoleTheme(
  fallback: ConsoleThemeMode = "paper"
): ConsoleThemeMode {
  if (typeof window === "undefined") return fallback;
  try {
    const saved = window.localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === "paper" || saved === "light" || saved === "dark") {
      return saved;
    }
  } catch {
    // Ignore storage restrictions
  }
  return fallback;
}

export function useConsoleTheme(initial?: ConsoleThemeMode) {
  const [theme, setThemeState] = useState<ConsoleThemeMode>(
    () => initial ?? readStoredConsoleTheme("paper")
  );

  useEffect(() => {
    const resolved = initial ?? readStoredConsoleTheme("paper");
    applyConsoleTheme(resolved);

    const handleThemeEvent = (event: Event) => {
      const next = (event as CustomEvent<ConsoleThemeMode>).detail;
      if (next === "paper" || next === "light" || next === "dark") {
        setThemeState(next);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_THEME_KEY) return;
      if (
        event.newValue === "paper" ||
        event.newValue === "light" ||
        event.newValue === "dark"
      ) {
        setThemeState(event.newValue);
        applyConsoleTheme(event.newValue);
      }
    };

    window.addEventListener(CONSOLE_THEME_EVENT, handleThemeEvent);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(CONSOLE_THEME_EVENT, handleThemeEvent);
      window.removeEventListener("storage", handleStorage);
    };
  }, [initial]);

  const setTheme = useCallback(
    (mode: ConsoleThemeMode, origin?: { x: number; y: number } | null) => {
      setThemeState(mode);
      transitionConsoleTheme(mode, origin);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent<ConsoleThemeMode>(CONSOLE_THEME_EVENT, { detail: mode })
        );
      }
    },
    []
  );

  return { theme, setTheme };
}
