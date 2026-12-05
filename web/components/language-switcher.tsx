"use client";

import Link from "next/link";
import { BASE_PATH } from "@/lib/base-path";
import { LOCALE_COOKIE, localeNames, localeTags, locales, type Locale } from "@/lib/i18n";
import { GlobeIcon } from "./icons";
import { Menu, MenuItemContent, menuItemClass } from "./menu";

const ONE_YEAR = 60 * 60 * 24 * 365;

function remember(locale: Locale) {
  // Read by the proxy on "/", so the choice wins over the browser language next time.
  // Scoped to the app's path so it never clashes with the portfolio's cookies.
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=${BASE_PATH}; max-age=${ONE_YEAR}; samesite=lax`;
}

export function LanguageSwitcher({ current, label }: { current: Locale; label: string }) {
  return (
    <Menu label={label} icon={<GlobeIcon />}>
      {locales.map((locale) => (
        <Link
          key={locale}
          href={`/${locale}`}
          hrefLang={localeTags[locale]}
          lang={localeTags[locale]}
          role="menuitem"
          className={menuItemClass}
          aria-current={locale === current ? "page" : undefined}
          onClick={() => remember(locale)}
        >
          <MenuItemContent checked={locale === current}>{localeNames[locale]}</MenuItemContent>
        </Link>
      ))}
    </Menu>
  );
}
