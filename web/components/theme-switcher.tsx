"use client";

import { useLayoutEffect, type ReactNode } from "react";
import { reapplyStoredTheme, setThemePreference, useThemePreference, type ThemePreference } from "@/lib/theme";
import { AutoIcon, MoonIcon, SunIcon } from "./icons";
import { Menu, MenuItemContent, menuItemClass } from "./menu";

const OPTIONS: ThemePreference[] = ["light", "dark", "system"];

const ICONS: Record<ThemePreference, ReactNode> = {
  light: <SunIcon />,
  dark: <MoonIcon />,
  system: <AutoIcon />,
};

export function ThemeSwitcher({ label, names }: { label: string; names: Record<ThemePreference, string> }) {
  const preference = useThemePreference();
  useLayoutEffect(reapplyStoredTheme, []);

  return (
    <Menu label={label} icon={ICONS[preference]}>
      {OPTIONS.map((option) => (
        <button
          key={option}
          type="button"
          role="menuitemradio"
          aria-checked={preference === option}
          className={menuItemClass}
          onClick={() => setThemePreference(option)}
        >
          <MenuItemContent checked={preference === option} icon={ICONS[option]}>
            {names[option]}
          </MenuItemContent>
        </button>
      ))}
    </Menu>
  );
}
