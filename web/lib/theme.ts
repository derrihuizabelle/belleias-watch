import { useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY as STORAGE_KEY } from "./theme-script";

// The theme lives on <html data-theme>: absent means "follow the system".
// THEME_SCRIPT sets it before first paint; the store below keeps React in sync with it.

export type ThemePreference = "light" | "dark" | "system";
export type Theme = "light" | "dark";

const DARK_QUERY = "(prefers-color-scheme: dark)";

const listeners = new Set<() => void>();

function readStored(): ThemePreference {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

function apply(preference: ThemePreference) {
  const root = document.documentElement;
  if (preference === "system") delete root.dataset.theme;
  else root.dataset.theme = preference;
}

function getPreference(): ThemePreference {
  const value = document.documentElement.dataset.theme;
  return value === "light" || value === "dark" ? value : "system";
}

/** The theme actually shown: the saved choice, or the system setting. */
export function getResolvedTheme(): Theme {
  const preference = getPreference();
  if (preference !== "system") return preference;
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

export function setThemePreference(preference: ThemePreference) {
  try {
    if (preference === "system") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, preference);
  } catch {
    // Storage blocked: the choice still applies to this page view.
  }
  apply(preference);
  for (const listener of listeners) listener();
}

/**
 * React's dev-mode remount resets <html> attributes it does not manage, dropping the one THEME_SCRIPT set.
 * Re-applying the saved value restores it; in production this is a no-op.
 */
export function reapplyStoredTheme() {
  const stored = readStored();
  if (stored !== getPreference()) {
    apply(stored);
    for (const listener of listeners) listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const media = window.matchMedia(DARK_QUERY);
  media.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", listener);
  };
}

// Server snapshots match the static HTML; the real value follows right after hydration.
export const useThemePreference = () => useSyncExternalStore(subscribe, getPreference, () => "system" as const);
export const useResolvedTheme = () => useSyncExternalStore(subscribe, getResolvedTheme, () => "light" as const);
