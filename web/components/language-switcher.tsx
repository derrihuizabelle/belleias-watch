"use client";

import Link from "next/link";
import { LOCALE_COOKIE, localeNames, localeTags, locales, type Locale } from "@/lib/i18n";
import styles from "./segmented.module.css";

const ONE_YEAR = 60 * 60 * 24 * 365;

function remember(locale: Locale) {
  // Read by the proxy on "/", so the choice wins over the browser language next time.
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
}

export function LanguageSwitcher({ current, label }: { current: Locale; label: string }) {
  return (
    <nav aria-label={label} className={styles.group}>
      {locales.map((locale) => (
        <Link
          key={locale}
          href={`/${locale}`}
          hrefLang={localeTags[locale]}
          className={styles.option}
          aria-current={locale === current ? "page" : undefined}
          onClick={() => remember(locale)}
        >
          {locale.toUpperCase()}
          <span className={styles.srOnly} lang={localeTags[locale]}>
            {" "}
            {localeNames[locale]}
          </span>
        </Link>
      ))}
    </nav>
  );
}
