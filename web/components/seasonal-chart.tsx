import type { MonthSpread } from "@/lib/map-data";
import styles from "./seasonal-chart.module.css";

// Coastal landmarks drawn as reference lines, so latitude reads as a place.
const LANDMARKS = [
  { name: "Recife", lat: -8.05 },
  { name: "Salvador", lat: -12.97 },
  { name: "Abrolhos", lat: -17.96 },
  { name: "Rio", lat: -22.91 },
];

const WIDTH = 320;
const HEIGHT = 200;
const PAD = { top: 10, right: 8, bottom: 34, left: 64 };
const MAX_RECORDS_OPACITY = 1500;

const latLabel = (lat: number) => `${Math.abs(lat).toFixed(1)}°S`;

export function SeasonalChart({ months }: { months: MonthSpread[] }) {
  const north = Math.max(...months.map((m) => m.north), ...LANDMARKS.map((l) => l.lat)) + 1;
  const south = Math.min(...months.map((m) => m.south), ...LANDMARKS.map((l) => l.lat)) - 1;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const step = (WIDTH - PAD.left - PAD.right) / months.length;
  // North at the top, like the map.
  const y = (lat: number) => PAD.top + ((north - lat) / (north - south)) * plotH;
  const x = (i: number) => PAD.left + step * (i + 0.5);

  const description = months
    .map((m) => `${m.label}: centre ${latLabel(m.centre)}, middle 80% from ${latLabel(m.north)} to ${latLabel(m.south)}, ${m.records} records`)
    .join("; ");

  return (
    <figure className={styles.figure}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className={styles.chart} role="img" aria-labelledby="spread-title spread-desc">
        <title id="spread-title">Where each month&apos;s sightings fall, north to south</title>
        <desc id="spread-desc">{description}</desc>

        {LANDMARKS.map((l) => (
          <g key={l.name} className={styles.landmark}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(l.lat)} y2={y(l.lat)} />
            <text x={PAD.left - 6} y={y(l.lat)} dy="0.32em" textAnchor="end">
              {l.name}
            </text>
          </g>
        ))}

        {months.map((m, i) => (
          <g key={m.label}>
            <line
              className={styles.spread}
              x1={x(i)}
              x2={x(i)}
              y1={y(m.north)}
              y2={y(m.south)}
              // Fainter bars rest on fewer records.
              strokeOpacity={0.3 + 0.6 * Math.min(1, m.records / MAX_RECORDS_OPACITY)}
            />
            <circle className={styles.centre} cx={x(i)} cy={y(m.centre)} r={4} />
            <text className={styles.month} x={x(i)} y={HEIGHT - PAD.bottom + 14} textAnchor="middle">
              {m.label}
            </text>
            <text className={styles.records} x={x(i)} y={HEIGHT - PAD.bottom + 27} textAnchor="middle">
              {m.records}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className={styles.caption}>
        Bars: middle 80% of each month&rsquo;s sightings (10th–90th percentile of latitude). Dots: monthly centre, the
        same points as the dashed line on the map. Numbers: records per month; fainter bars rest on fewer records.
      </figcaption>
    </figure>
  );
}
