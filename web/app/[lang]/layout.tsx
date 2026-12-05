import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { InlineScript } from "@/components/inline-script";
import { BASE_PATH } from "@/lib/base-path";
import { getDictionary, getLocale } from "@/lib/dictionaries";
import { localeTags, locales } from "@/lib/i18n";
import { forecast } from "@/lib/map-data";
import { THEME_SCRIPT } from "@/lib/theme-script";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  return {
    title: dict.meta.title,
    description: dict.meta.description(forecast.season),
    alternates: {
      canonical: `${BASE_PATH}/${locale}`,
      languages: Object.fromEntries(locales.map((l) => [localeTags[l], `${BASE_PATH}/${l}`])),
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#171a21" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  return (
    // data-theme is set by the inline script before React hydrates.
    <html lang={localeTags[locale]} className={geistSans.variable} suppressHydrationWarning>
      <head>
        <InlineScript html={THEME_SCRIPT} />
      </head>
      <body>{children}</body>
    </html>
  );
}
