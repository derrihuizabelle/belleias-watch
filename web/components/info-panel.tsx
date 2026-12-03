import { forecast, formatDate, meta, population, seasonalSpread } from "@/lib/map-data";
import { SeasonalChart } from "./seasonal-chart";
import styles from "./info-panel.module.css";

const PHASE_LABEL = { start: "Start", peak: "Peak", end: "End" } as const;
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" });

const pct = (level: number) => `${Math.round(level * 100)}%`;

export function InfoPanel() {
  const popPoint = population.ref.point ?? population.ref.median ?? 0;
  const target = population.target.median ?? population.target.point ?? 0;

  return (
    <aside className={styles.panel} aria-labelledby="panel-title">
      <span className={styles.handle} aria-hidden="true" />
      <header className={styles.header}>
        <h1 id="panel-title" className={styles.title} translate="no">
          Belleias Watch
        </h1>
        <p className={styles.lede}>Humpback whales on the Brazilian coast</p>
      </header>

      <section className={styles.card} aria-labelledby="forecast-title">
        <h2 id="forecast-title" className={styles.cardTitle}>
          {forecast.season} Season Forecast
        </h2>
        <p className={styles.sub}>{forecast.region}</p>
        <dl className={styles.phases}>
          {forecast.phases.map((p) => (
            <div key={p.key} className={styles.phase}>
              <dt>{PHASE_LABEL[p.key]}</dt>
              <dd>
                <span className={styles.big}>{formatDate(p.date, "short")}</span>
                <span className={styles.range}>
                  {formatDate(p.interval[0], "short")} – {formatDate(p.interval[1], "short")}
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <p className={styles.note}>
          Ranges are {pct(forecast.level)} intervals. Typical error in back-testing: ±
          {forecast.phases.map((p) => p.cv_mae_days.toFixed(0)).join(" / ")} days (start / peak / end).
        </p>
      </section>

      <section className={styles.card} aria-labelledby="population-title">
        <h2 id="population-title" className={styles.cardTitle}>
          Population Estimate
        </h2>
        <p className={styles.sub}>{population.stock}</p>
        <dl className={styles.stats}>
          <div>
            <dt>{population.refSeason}</dt>
            <dd>
              <span className={styles.big}>~{whole.format(popPoint)}</span>
              <span className={styles.range}>
                {whole.format(population.ref.interval[0])} – {whole.format(population.ref.interval[1])}
              </span>
            </dd>
          </div>
          <div>
            <dt>{population.targetSeason} projection</dt>
            <dd>
              <span className={styles.big}>~{whole.format(target)}</span>
              <span className={styles.range}>
                {whole.format(population.target.interval[0])} – {whole.format(population.target.interval[1])}
              </span>
            </dd>
          </div>
          <div>
            <dt>Growth per year</dt>
            <dd>
              <span className={styles.big}>{percent.format(population.growth.point ?? 0)}</span>
              <span className={styles.range}>
                {percent.format(population.growth.interval[0])} to {percent.format(population.growth.interval[1])}
              </span>
            </dd>
          </div>
        </dl>
        <p className={styles.note}>
          Mark–resight from {whole.format(population.photographed)} photo-identified whales, assuming{" "}
          {pct(population.survivalAssumed)} yearly survival. Ranges are {pct(population.level)} intervals.
        </p>
      </section>

      <section className={styles.card} aria-labelledby="seasonal-title">
        <h2 id="seasonal-title" className={styles.cardTitle}>
          About the Seasonal Shift
        </h2>
        <p className={styles.note}>
          The dashed orange line joins the monthly centre of all sightings since {meta.firstSeason}, June to
          November. It is the <strong>observed shift of sightings</strong>, built from scattered records,{" "}
          <strong>not tracked whales</strong>, and not a predicted route.
        </p>
        <SeasonalChart months={seasonalSpread} />
      </section>

      <footer className={styles.footer}>
        <p>
          Sightings: <a href="https://www.gbif.org/">GBIF</a> occurrence data,{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. {meta.source}.
        </p>
        <p>
          Map: <a href="https://openfreemap.org/">OpenFreeMap</a>, <a href="https://openmaptiles.org/">© OpenMapTiles</a>,
          data <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>.
        </p>
        <p>Data generated {formatDate(meta.generated)}.</p>
      </footer>
    </aside>
  );
}
