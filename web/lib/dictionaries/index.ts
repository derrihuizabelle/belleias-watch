import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/lib/i18n";
import type { Dictionary } from "./en";

// Server-only by construction: `next/root-params` fails the build if a Client Component imports it.
const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./en").then((m) => m.en),
  pt: () => import("./pt").then((m) => m.pt),
  es: () => import("./es").then((m) => m.es),
};

/** The locale of the current route, from the `[lang]` segment. Unknown values render the 404 page. */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!hasLocale(value)) notFound();
  return value;
}

export async function getDictionary(locale: Locale): Promise<Dictionary> {
  return dictionaries[locale]();
}

export type { Dictionary };
