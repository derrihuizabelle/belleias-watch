"use client";

import { useMemo, type ReactNode } from "react";
import { clientDictionaries } from "@/lib/dictionaries/client";
import { usePeriod } from "@/lib/filters";
import { getFormatters } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { calendarRows, type CalendarYears, type Period } from "@/lib/period";
import { RegionCalendar } from "./region-calendar";
import styles from "./info-panel.module.css";

type Props = {
  locale: Locale;
  monthLabels: string[];
  regions: CalendarYears;
  /** The full range of seasons, used while the visitor has not narrowed the period. */
  seasons: Period;
  labelledBy: string;
  /** A caption in place of the default one about the thin southern row. */
  children?: ReactNode;
};

/** The regional calendar for the chosen Period, with its caption about the thin southern row. */
export function PeriodCalendar({ locale, monthLabels, regions, seasons, labelledBy, children }: Props) {
  const period = usePeriod() ?? seasons;
  const rows = useMemo(() => calendarRows(regions, monthLabels, period), [regions, monthLabels, period]);
  const format = useMemo(() => getFormatters(locale), [locale]);
  const text = clientDictionaries[locale].calendar;
  // map.json lists regions north to south; the southern row rests on the fewest records.
  const south = rows[rows.length - 1];

  return (
    <>
      <RegionCalendar rows={rows} text={text} format={format} labelledBy={labelledBy} />
      <p className={styles.note}>{children ?? text.caption(south.region, format.whole(south.records))}</p>
    </>
  );
}
