// Shared by the proxy, Server Components and the language switcher, so it stays dependency-free.

export const locales = ["en", "pt", "es"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/** Set by the language switcher; an explicit choice wins over the browser language. */
export const LOCALE_COOKIE = "locale";

/** BCP 47 tag for `<html lang>`, `hreflang` and `Intl`. */
export const localeTags: Record<Locale, string> = { en: "en", pt: "pt-BR", es: "es" };

/** Each language's own name, shown the same way in every language. */
export const localeNames: Record<Locale, string> = { en: "English", pt: "Português", es: "Español" };

export const hasLocale = (value: string): value is Locale => (locales as readonly string[]).includes(value);

/**
 * Picks the best supported locale from an Accept-Language header (or navigator.languages joined with ",").
 * Any regional variant counts: pt-PT and pt-BR both map to "pt".
 */
export function matchLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return defaultLocale;
  const ranked = acceptLanguage
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { base: tag.split("-")[0].toLowerCase(), q: q ? Number(q.slice(2)) || 0 : 1, index };
    })
    .filter((entry) => entry.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  const match = ranked.find((entry) => hasLocale(entry.base));
  return match ? (match.base as Locale) : defaultLocale;
}
