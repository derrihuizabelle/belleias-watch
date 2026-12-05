import type { Dictionary } from "@/lib/dictionaries";
import type { Formatters } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { connections, forecast, getBreedingGrounds, getCalendarYears, getSeasonalSpread, getYearRound, meta, population, seasons, southRegion, tracks } from "@/lib/map-data";
import { AreaOnly, PeriodCount, PeriodNote } from "./filters";
import { LanguageSwitcher } from "./language-switcher";
import { PeriodCalendar } from "./period-calendar";
import { RegionCalendar } from "./region-calendar";
import { SeasonalChart } from "./seasonal-chart";
import { ThemeSwitcher } from "./theme-switcher";
import styles from "./info-panel.module.css";

type Props = { locale: Locale; dict: Dictionary; format: Formatters };

export function InfoPanel({ locale, dict, format }: Props) {
  const popPoint = population.ref.point ?? population.ref.median ?? 0;
  const target = population.target.median ?? population.target.point ?? 0;
  const contributors = meta.contributors.replace(/ and others$/, ` ${dict.credits.andOthers}`);
  const calendar = getCalendarYears(format);
  const yearRound = getYearRound(format, dict.calendar.feedingGround);
  const breeding = getBreedingGrounds(format, dict.world.grounds);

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
        {(["brazil", "south-atlantic", "world"] as const).map((area) => (
          <AreaOnly key={area} area={area}>
            <p className={styles.lede}>{dict.lede[area]}</p>
          </AreaOnly>
        ))}
      </header>

      {/* Cards per Area: Brazil keeps the original page; later Areas add their own cards. */}
      <AreaOnly area="brazil">
        <section className={styles.card} aria-labelledby="forecast-title">
          <h2 id="forecast-title" className={styles.cardTitle}>
            {dict.forecast.title(forecast.season)}
          </h2>
          <p className={styles.sub}>{forecast.region}</p>
          <PeriodNote>{dict.filters.notFiltered}</PeriodNote>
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
          <PeriodNote>{dict.filters.notFiltered}</PeriodNote>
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
          <PeriodNote>{dict.filters.notFiltered}</PeriodNote>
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
          <PeriodCalendar
            locale={locale}
            monthLabels={calendar.monthLabels}
            regions={calendar.regions}
            seasons={seasons}
            labelledBy="calendar-title"
          />
        </section>
      </AreaOnly>

      <AreaOnly area="south-atlantic">
        <section className={styles.card} aria-labelledby="connections-title">
          <h2 id="connections-title" className={styles.cardTitle}>
            {dict.connections.title}
          </h2>
          <p className={styles.sub}>{dict.connections.sub}</p>
          <dl className={styles.stats}>
            <div>
              <dt>{dict.connections.count}</dt>
              <dd>
                <span className={styles.big}>
                  <PeriodCount dates={connections.dates} locale={locale} />
                </span>
              </dd>
            </div>
            <div>
              <dt>{dict.connections.offBrazil}</dt>
              <dd>
                <span className={styles.big}>{format.whole(connections.individuals.brazil)}</span>
              </dd>
            </div>
            <div>
              <dt>{dict.connections.feedingGround}</dt>
              <dd>
                <span className={styles.big}>{format.whole(connections.individuals.feeding_ground)}</span>
              </dd>
            </div>
          </dl>
          <p className={styles.note}>{dict.connections.individualsNote}</p>
          <p className={styles.note}>{dict.connections.note}</p>
        </section>

        <section className={styles.card} aria-labelledby="year-title">
          <h2 id="year-title" className={styles.cardTitle}>
            {dict.calendar.yearTitle}
          </h2>
          <PeriodCalendar
            locale={locale}
            monthLabels={yearRound.monthLabels}
            regions={yearRound.regions}
            seasons={seasons}
            labelledBy="year-title"
          >
            {dict.calendar.cycle}
          </PeriodCalendar>
        </section>
      </AreaOnly>

      <AreaOnly area="world">
        <section className={styles.card} aria-labelledby="breeding-title">
          <h2 id="breeding-title" className={styles.cardTitle}>
            {dict.world.title}
          </h2>
          <p className={styles.sub}>{dict.world.sub(breeding.firstSeason)}</p>
          <PeriodNote>{dict.filters.notFiltered}</PeriodNote>
          <RegionCalendar
            rows={breeding.rows}
            text={{ ...dict.calendar, region: dict.world.ground, records: dict.world.sightings, cell: dict.world.cell, legend: dict.world.legend }}
            format={format}
            labelledBy="breeding-title"
          />
          <p className={styles.note}>{dict.world.hemisphere}</p>
          <p className={styles.note}>{dict.world.note}</p>
        </section>

        <section className={styles.card} aria-labelledby="tracks-title">
          <h2 id="tracks-title" className={styles.cardTitle}>
            {dict.tracks.title}
          </h2>
          <p className={styles.sub}>{dict.tracks.sub}</p>
          <PeriodNote>{dict.filters.notFiltered}</PeriodNote>
          <dl className={styles.stats}>
            <div>
              <dt>{dict.tracks.count}</dt>
              <dd>
                <span className={styles.big}>{format.whole(tracks.count)}</span>
              </dd>
            </div>
            <div>
              <dt>{dict.tracks.years}</dt>
              <dd>
                <span className={styles.big}>{tracks.years.join("–")}</span>
              </dd>
            </div>
          </dl>
          <p className={styles.note}>{dict.tracks.note}</p>
        </section>
      </AreaOnly>

      <footer className={styles.footer}>
        <p>
          {dict.credits.sightings(
            <a href="https://www.gbif.org/">GBIF</a>,
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>,
          )}{" "}
          {dict.credits.records(contributors)}
        </p>
        <p>
          {dict.credits.connections(
            <a href="https://happywhale.com/">Happywhale</a>,
            <a href="https://www.gbif.org/">GBIF</a>,
            <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a>,
          )}
        </p>
        <p>{dict.credits.breeding(<a href="https://www.gbif.org/">GBIF</a>)}</p>
        <p>
          {dict.credits.tracks(
            <a href="https://ipt.biodiversity.aq/resource?r=scar_raatd_trackingdata&v=1.5">SCAR RAATD</a>,
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>,
          )}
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
