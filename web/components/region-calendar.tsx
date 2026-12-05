import type { CSSProperties } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import type { Formatters } from "@/lib/format";
import type { CalendarRow } from "@/lib/period";
import styles from "./region-calendar.module.css";

type Props = {
  rows: CalendarRow[];
  text: Dictionary["calendar"];
  format: Formatters;
  /** The id of the heading that names the table. */
  labelledBy: string;
};

/** A heatmap of each region's months, built as a real table so screen readers can walk it. */
export function RegionCalendar({ rows, text, format, labelledBy }: Props) {
  // Shares are per region; the strongest cell of all sets full colour so peaks compare by eye.
  const maxShare = Math.max(...rows.flatMap((r) => r.months.map((m) => m.share)), Number.EPSILON);
  const months = rows[0]?.months.map((m) => m.label) ?? [];
  // Twelve short names do not fit the panel; show the initial and keep the name for screen readers.
  const initials = months.length > 7;

  return (
    <div className={styles.wrap}>
      <table className={styles.table} aria-labelledby={labelledBy}>
        <thead>
          <tr>
            <th scope="col" className={styles.corner}>
              <span className={styles.srOnly}>{text.region}</span>
            </th>
            {months.map((label) => (
              <th key={label} scope="col" className={styles.month} title={initials ? label : undefined}>
                {initials ? (
                  <>
                    <span aria-hidden="true">{label.charAt(0).toLocaleUpperCase()}</span>
                    <span className={styles.srOnly}>{label}</span>
                  </>
                ) : (
                  label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.region}>
              <th scope="row" className={styles.region}>
                <span translate="no">{r.region}</span>
                <span className={styles.records}>{text.records(format.whole(r.records))}</span>
              </th>
              {r.months.map((m) => {
                const share = format.percent(m.share);
                return (
                  <td
                    key={m.label}
                    className={styles.cell}
                    style={{ "--heat": `${Math.round((m.share / maxShare) * 100)}%` } as CSSProperties}
                    title={text.cell(r.region, m.label, share, format.whole(m.records))}
                  >
                    <span className={styles.srOnly}>{share}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className={styles.legend} aria-hidden="true">
        <span>{text.legend}</span>
        <span className={styles.ramp} />
        <span className={styles.rampLabels}>
          <span>{format.percent(0)}</span>
          <span>{format.percent(maxShare)}</span>
        </span>
      </div>
    </div>
  );
}
