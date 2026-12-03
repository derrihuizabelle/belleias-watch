import "server-only";
import raw from "@/public/data/map.json";
import type { Formatters } from "./format";

// map.json is produced by models/belleias/web_export.py and read at build time.
// Everything here runs on the server; only the small derived shapes below
// are serialised to the client map.

type Interval<T> = [T, T];

export type Sighting = { date: string; lat: number; lon: number; region: string };
export type SightingPoint = Sighting & { ageDays: number };

export type MonthCentre = {
  month: number;
  lat: number;
  lon: number;
  records: number;
  lat_p10: number;
  lat_p90: number;
};

/** One labelled marker; months whose centres coincide share a marker. */
export type CentreMarker = { label: string; lat: number; lon: number; records: number };
type CentreGroup = Omit<CentreMarker, "label"> & { first: number; last: number };

/** Where the middle 80% of one month's sightings fall, north to south (shown as a chart, not on the map). */
export type MonthSpread = { label: string; centre: number; south: number; north: number; records: number };

export type MapLayers = {
  sightings: SightingPoint[];
  /** Formatted on the server so SSR and the browser render the same text. */
  newestLabel: string;
  oldestLabel: string;
  maxAgeDays: number;
  centres: { path: [number, number][]; markers: CentreMarker[] };
  bounds: [[number, number], [number, number]];
};

/** Language-neutral layers, computed once; labels are added per locale by `getMapLayers`. */
type RawMapLayers = Omit<MapLayers, "newestLabel" | "oldestLabel" | "centres"> & {
  newestDate: string;
  oldestDate: string;
  centres: { path: [number, number][]; groups: CentreGroup[] };
};

type ForecastPoint = { date: string; interval: Interval<string>; model: string; cv_mae_days: number };
type PopulationPoint = { interval: Interval<number>; point?: number; median?: number };

const data = raw as unknown as {
  generated: string;
  source: string;
  latest: Sighting[];
  seasonal: { first_season: number; months: MonthCentre[] };
  season_dates: {
    region: string;
    season: number;
    interval_level: number;
    forecast: Record<"start" | "peak" | "end", ForecastPoint>;
  };
  population: {
    stock: string;
    ref_season: number;
    target_season: number;
    interval_level: number;
    phi_assumed: number;
    whales_photographed: number;
    estimate: {
      population_ref: PopulationPoint;
      growth_per_year: PopulationPoint;
      population_target: PopulationPoint;
    };
  };
};

const DAY_MS = 86_400_000;
// Centres closer than this (degrees) share one marker so labels do not stack.
const SAME_PLACE_DEG = 0.5;

const toTime = (isoDate: string) => Date.parse(`${isoDate}T00:00:00Z`);

function groupCentres(months: MonthCentre[]): CentreGroup[] {
  const groups: MonthCentre[][] = [];
  for (const m of months) {
    const current = groups.at(-1);
    const anchor = current?.[0];
    if (anchor && Math.hypot(m.lat - anchor.lat, m.lon - anchor.lon) < SAME_PLACE_DEG) {
      current.push(m);
    } else {
      groups.push([m]);
    }
  }
  return groups.map((g) => {
    const records = g.reduce((sum, m) => sum + m.records, 0);
    // Record-weighted centre of the grouped months.
    const lat = g.reduce((sum, m) => sum + m.lat * m.records, 0) / records;
    const lon = g.reduce((sum, m) => sum + m.lon * m.records, 0) / records;
    return { first: g[0].month, last: g[g.length - 1].month, lat, lon, records };
  });
}

function buildMapLayers(): RawMapLayers {
  const newestTime = Math.max(...data.latest.map((s) => toTime(s.date)));
  let maxAgeDays = 0;
  let oldestDate = data.latest[0].date;
  const sightings = data.latest.map((s) => {
    const ageDays = Math.round((newestTime - toTime(s.date)) / DAY_MS);
    if (ageDays > maxAgeDays) {
      maxAgeDays = ageDays;
      oldestDate = s.date;
    }
    return { ...s, ageDays };
  });

  const months = data.seasonal.months;

  let west = Infinity;
  let east = -Infinity;
  let south = Infinity;
  let north = -Infinity;
  const extend = (lon: number, lat: number) => {
    west = Math.min(west, lon);
    east = Math.max(east, lon);
    south = Math.min(south, lat);
    north = Math.max(north, lat);
  };
  for (const s of sightings) extend(s.lon, s.lat);
  for (const m of months) extend(m.lon, m.lat);

  return {
    sightings,
    newestDate: new Date(newestTime).toISOString().slice(0, 10),
    oldestDate,
    maxAgeDays,
    centres: { path: months.map((m) => [m.lon, m.lat]), groups: groupCentres(months) },
    bounds: [
      [west, south],
      [east, north],
    ],
  };
}

const rawMapLayers = buildMapLayers();

export function getMapLayers(format: Formatters): MapLayers {
  const { newestDate, oldestDate, centres, ...rest } = rawMapLayers;
  return {
    ...rest,
    newestLabel: format.date(newestDate),
    oldestLabel: format.date(oldestDate),
    centres: {
      path: centres.path,
      markers: centres.groups.map(({ first, last, ...m }) => ({ ...m, label: format.monthRange(first, last) })),
    },
  };
}

export const forecast = {
  region: data.season_dates.region,
  season: data.season_dates.season,
  level: data.season_dates.interval_level,
  phases: (["start", "peak", "end"] as const).map((key) => ({ key, ...data.season_dates.forecast[key] })),
};

export const population = {
  refSeason: data.population.ref_season,
  targetSeason: data.population.target_season,
  level: data.population.interval_level,
  survivalAssumed: data.population.phi_assumed,
  photographed: data.population.whales_photographed,
  ref: data.population.estimate.population_ref,
  growth: data.population.estimate.growth_per_year,
  target: data.population.estimate.population_target,
};

export const getSeasonalSpread = (format: Formatters): MonthSpread[] =>
  data.seasonal.months.map((m) => ({
    label: format.month(m.month),
    centre: m.lat,
    south: m.lat_p10,
    north: m.lat_p90,
    records: m.records,
  }));

export const meta = {
  generated: data.generated,
  /** "GBIF … (CC BY 4.0): Happywhale, …, iNaturalist and others" → the contributor list only. */
  contributors: data.source.split(": ").at(-1) ?? data.source,
  firstSeason: data.seasonal.first_season,
};
