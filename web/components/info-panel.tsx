import type { Dictionary } from "@/lib/dictionaries";
import type { Formatters } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { forecast, getRegionCalendar, getSeasonalSpread, meta, population, southRegion } from "@/lib/map-data";
import { LanguageSwitcher } from "./language-switcher";
import { RegionCalendar } from "./region-calendar";
import { SeasonalChart } from "./seasonal-chart";
import { ThemeSwitcher } from "./theme-switcher";
import styles from "./info-panel.module.css";

type Props = { locale: Locale; dict: Dictionary; format: Formatters };

export function InfoPanel({ locale, dict, format }: Props) {
  const popPoint = population.ref.point ?? population.ref.median ?? 0;
  const target = population.target.median ?? population.target.point ?? 0;
  const contributors = meta.contributors.replace(/ and others$/, ` ${dict.credits.andOthers}`);

  return (
    <aside className={styles.panel} aria-labelledby="panel-title">
      <span className={styles.handle} aria-hidden="true" />
      <div className={styles.settings}>
        <LanguageSwitcher current={locale} label={dict.settings.language} />
        <ThemeSwitcher label={dict.settings.theme} names={dict.settings.themes} />
      </div>
      <header className={styles.header}>
        <h1 id="panel-title" className={styles.title} translate="no">
          Belleias Watch
        </h1>
        <p className={styles.lede}>{dict.lede}</p>
      </header>

      <section className={styles.card} aria-labelledby="forecast-title">
        <h2 id="forecast-title" className={styles.cardTitle}>
          {dict.forecast.title(forecast.season)}
        </h2>
        <p className={styles.sub}>{forecast.region}</p>
        <dl className={styles.phases}>
          {forecast.phases.map((p) => (
            <div key={p.key} className={styles.phase}>
              <dt>{dict.forecast.phases[p.key]}</dt>
              <dd>
                <span className={styles.big}>{format.shortDate(p.date)}</span>
                <span className={styles.range}>
                  {format.shortDate(p.interval[0])} – {format.shortDate(p.interval[1])}
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <p className={styles.note}>
          {dict.forecast.note(
            format.percent(forecast.level),
            forecast.phases.map((p) => format.whole(p.cv_mae_days)).join(" / "),
          )}
        </p>
      </section>

      <section className={styles.card} aria-labelledby="population-title">
        <h2 id="population-title" className={styles.cardTitle}>
          {dict.population.title}
        </h2>
        <p className={styles.sub}>{dict.population.stock}</p>
        <dl className={styles.stats}>
          <div>
            <dt>{population.refSeason}</dt>
            <dd>
              <span className={styles.big}>~{format.whole(popPoint)}</span>
              <span className={styles.range}>
                {format.whole(population.ref.interval[0])} – {format.whole(population.ref.interval[1])}
              </span>
            </dd>
          </div>
          <div>
            <dt>{dict.population.projection(population.targetSeason)}</dt>
            <dd>
              <span className={styles.big}>~{format.whole(target)}</span>
              <span className={styles.range}>
                {format.whole(population.target.interval[0])} – {format.whole(population.target.interval[1])}
              </span>
            </dd>
          </div>
          <div>
            <dt>{dict.population.growth}</dt>
            <dd>
              <span className={styles.big}>{format.change(population.growth.point ?? 0)}</span>
              <span className={styles.range}>
                {dict.population.growthRange(
                  format.change(population.growth.interval[0]),
                  format.change(population.growth.interval[1]),
                )}
              </span>
            </dd>
          </div>
        </dl>
        <p className={styles.note}>
          {dict.population.note(
            format.whole(population.photographed),
            format.percent(population.survivalAssumed),
            format.percent(population.level),
          )}
        </p>
      </section>

      <section className={styles.card} aria-labelledby="seasonal-title">
        <h2 id="seasonal-title" className={styles.cardTitle}>
          {dict.seasonal.title}
        </h2>
        <p className={styles.note}>
          {dict.seasonal.note(meta.firstSeason, southRegion.name, format.whole(southRegion.records))}
        </p>
        <SeasonalChart months={getSeasonalSpread(format)} text={dict.chart} format={format} />
      </section>

      <section className={styles.card} aria-labelledby="calendar-title">
        <h2 id="calendar-title" className={styles.cardTitle}>
          {dict.calendar.title}
        </h2>
        <p className={styles.note}>{dict.calendar.note}</p>
        <RegionCalendar rows={getRegionCalendar(format)} text={dict.calendar} format={format} labelledBy="calendar-title" />
        <p className={styles.note}>{dict.calendar.caption(southRegion.name, format.whole(southRegion.records))}</p>
      </section>

      <footer className={styles.footer}>
        <p>
          {dict.credits.sightings(
            <a href="https://www.gbif.org/">GBIF</a>,
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>,
          )}{" "}
          {dict.credits.records(contributors)}
        </p>
        <p>
          {dict.credits.map(
            <a href="https://openfreemap.org/">OpenFreeMap</a>,
            <a href="https://openmaptiles.org/">© OpenMapTiles</a>,
            <a href="https://www.openstreetmap.org/copyright">{dict.credits.osm}</a>,
          )}
        </p>
        <p>{dict.credits.generated(format.date(meta.generated))}</p>
      </footer>
    </aside>
  );
}
