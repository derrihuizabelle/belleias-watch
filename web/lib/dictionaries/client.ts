import type { Locale } from "@/lib/i18n";
import type { Dictionary } from "./en";
import { en } from "./en";
import { es } from "./es";
import { pt } from "./pt";

/**
 * For Client Components whose text changes with the filters (counts, dates): every language is bundled,
 * since functions can't be passed from the server. Server Components use getDictionary instead.
 */
export const clientDictionaries: Record<Locale, Dictionary> = { en, pt, es };
