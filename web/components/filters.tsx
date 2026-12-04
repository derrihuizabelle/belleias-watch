"use client";

import type { ReactNode } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import { AREAS, setArea, setPeriod, useArea, usePeriod, type Area } from "@/lib/filters";
import { getFormatters } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { inPeriod, type Period } from "@/lib/period";
import styles from "./filters.module.css";

type Text = Dictionary["filters"];

export function AreaFilter({ text }: { text: Text }) {
  const current = useArea();
  return (
    <fieldset className={styles.group}>
      <legend className={styles.label}>{text.area}</legend>
      <div className={styles.segmented}>
        {AREAS.map((area) => (
          <label key={area} className={styles.segment}>
            <input
              type="radio"
              name="area"
              value={area}
              checked={area === current}
              onChange={() => setArea(area)}
            />
            <span>{text.areas[area]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Two year pickers; `seasons` is the full range, which is also the default. */
export function PeriodFilter({ text, seasons }: { text: Text; seasons: Period }) {
  const [from, to] = usePeriod() ?? seasons;
  const years = Array.from({ length: seasons[1] - seasons[0] + 1 }, (_, i) => seasons[0] + i);
  const update = (next: Period) => setPeriod(next[0] === seasons[0] && next[1] === seasons[1] ? null : next);

  return (
    <fieldset className={styles.group}>
      <legend className={styles.label}>{text.period}</legend>
      <div className={styles.years}>
        <label className={styles.year}>
          <span>{text.from}</span>
          <select value={from} onChange={(e) => update([Number(e.target.value), to])}>
            {years.map((y) => (
              <option key={y} value={y} disabled={y > to}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.year}>
          <span>{text.to}</span>
          <select value={to} onChange={(e) => update([from, Number(e.target.value)])}>
            {years.map((y) => (
              <option key={y} value={y} disabled={y < from}>
                {y}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className={styles.hint}>{text.periodHint}</p>
    </fieldset>
  );
}

/** Renders its children only while `area` is the chosen Area (the server renders the Brazil default). */
export function AreaOnly({ area, children }: { area: Area; children: ReactNode }) {
  return useArea() === area ? children : null;
}

/** Marks a part that does not follow the Period, once the visitor narrows it. */
export function PeriodNote({ children }: { children: ReactNode }) {
  return usePeriod() ? <p className={styles.periodNote}>{children}</p> : null;
}

/** How many items (each a list of dates) fall in the chosen period; all of them by default. */
export function PeriodCount({ dates, locale }: { dates: (readonly string[])[]; locale: Locale }) {
  const period = usePeriod();
  const count = period ? dates.filter((d) => inPeriod(d, period)).length : dates.length;
  return getFormatters(locale).whole(count);
}
