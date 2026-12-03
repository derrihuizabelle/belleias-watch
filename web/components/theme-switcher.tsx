"use client";

import { useLayoutEffect } from "react";
import { reapplyStoredTheme, setThemePreference, useThemePreference, type ThemePreference } from "@/lib/theme";
import styles from "./segmented.module.css";

const OPTIONS: ThemePreference[] = ["light", "dark", "system"];

export function ThemeSwitcher({ label, names }: { label: string; names: Record<ThemePreference, string> }) {
  const preference = useThemePreference();
  useLayoutEffect(reapplyStoredTheme, []);

  return (
    <fieldset className={styles.group}>
      <legend className={styles.srOnly}>{label}</legend>
      {OPTIONS.map((option) => (
        <label key={option} className={styles.option}>
          <input
            type="radio"
            name="theme"
            value={option}
            checked={preference === option}
            onChange={() => setThemePreference(option)}
          />
          <span>{names[option]}</span>
        </label>
      ))}
    </fieldset>
  );
}
