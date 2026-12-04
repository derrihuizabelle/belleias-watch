import "server-only";
import raw from "@/public/data/map.json";
import trackList from "@/public/data/tracks.json";
import type { Dictionary } from "./dictionaries";
import type { Formatters } from "./format";
import {
  withAges,
  type CalendarRow,
  type CalendarYears,
  type Connection,
  type Period,
  type Sighting,
  type SightingPoint,
  type Track,
} from "./period";

// map.json is produced by models/belleias/web_export.py and read at build time.
// Everything here runs on the server; only the small derived shapes below
// are serialised to the client map.

type Interval<T> = [T, T];

export type MonthCentre = {
  month: number;
  lat: number;
  lon: number;
  records: number;
  lat_p10: number;
  lat_p90: number;
};

type CalendarRegion = {
  region: string;
  records: number;
  /** Median position of the region's sightings. */
  lat: number;
  lon: number;
  /** Where the node is drawn: the nearest point on the offshore coastal path. */
  line_lat: number;
  line_lon: number;
  peak_month: number;
  /** `share` is the month's fraction of the region's own records. */
  months: { month: number; records: number; share: number }[];
  /** The same May–November counts per season, for the Period filter. */
  years: Record<string, number[]>;
};

/** One regional centre on the seasonal line, labelled "region · peak month"; `recordsText` shows on hover. */
export type CentreMarker = { label: string; recordsText: string; lat: number; lon: number; records: number };
/** A stretch of the seasonal line along the coast; `records` is the smaller count of its two ends. */
export type CentreSegment = { coords: [number, number][]; records: number };

/** Where the middle 80% of one month's sightings fall, north to south (shown as a chart, not on the map). */
export type MonthSpread = { label: string; centre: number; south: number; north: number; records: number };

export type MapLayers = {
  sightings: SightingPoint[];
  /** Formatted on the server so SSR and the browser render the same text. */
  newestLabel: string;
  oldestLabel: string;
  maxAgeDays: number;
  /** Regional centres south to north, in the order the season peaks. */
  centres: { segments: CentreSegment[]; markers: CentreMarker[]; minRecords: number; maxRecords: number };
  bounds: [[number, number], [number, number]];
  /** South Atlantic Area: one line per Individual photographed off Brazil and in the feeding ground. */
  connections: Connection[];
  /** World Area: one marker per breeding ground, labelled with its name; `recordsText` shows on hover. */
  breedingGrounds: CentreMarker[];
  /** World Area: how many Tracks and their first and last year; the lines load from tracks.json on the client. */
  tracks: { count: number; years: [number, number] };
};

/** Language-neutral layers, computed once; labels are added per locale by `getMapLayers`. */
type RawMapLayers = Omit<MapLayers, "newestLabel" | "oldestLabel" | "centres" | "breedingGrounds"> & {
  newestDate: string;
  oldestDate: string;
  centres: Omit<MapLayers["centres"], "markers"> & { markers: (Omit<CentreMarker, "label" | "recordsText"> & CalendarMeta)[] };
};

type CalendarMeta = { region: string; peakMonth: number };

type ForecastPoint = { date: string; interval: Interval<string>; model: string; cv_mae_days: number };
type PopulationPoint = { interval: Interval<number>; point?: number; median?: number };

const data = raw as unknown as {
  generated: string;
  source: string;
  latest: Sighting[];
  calendar: { first_season: number; regions: CalendarRegion[] };
  /** The calendar over January to December: the coastal regions, then the feeding ground (South Atlantic Area). */
  year_round: { region: string; years: Record<string, number[]> }[];
  /** The seasonal line, south to north: offshore coastal path cut between regional nodes. */
  seasonal_path: { from: string; to: string; records: number; coords: [number, number][] }[];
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
  connections: { individuals: { brazil: number; feeding_ground: number }; lines: Connection[] };
  /** World Area: GBIF sightings per month since `first_season` in a box around each breeding ground; northern ones last. */
  breeding_grounds: {
    first_season: number;
    grounds: { id: keyof Dictionary["world"]["grounds"]; north: boolean; lat: number; lon: number; records: number; months: { month: number; records: number; share: number }[] }[];
  };
};

const trackYears = (trackList as Track[]).flatMap((t) => t.years);
/** The Tracks card and toggle: count and years span. Tracks do not follow the Period. */
export const tracks = {
  count: trackList.length,
  years: [Math.min(...trackYears), Math.max(...trackYears)] as [number, number],
};

function buildMapLayers(): RawMapLayers {
  const { sightings, maxAgeDays, newestDate, oldestDate } = withAges(data.latest);

  // map.json lists regions north to south; the line runs south to north, the way the peaks move.
  const regions = data.calendar.regions.toReversed();
  const counts = regions.map((r) => r.records);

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
  for (const r of regions) extend(r.line_lon, r.line_lat);

  return {
    sightings,
    newestDate,
    oldestDate,
    maxAgeDays,
    centres: {
      segments: data.seasonal_path.map((p) => ({ coords: p.coords, records: p.records })),
      markers: regions.map((r) => ({
        lat: r.line_lat,
        lon: r.line_lon,
        records: r.records,
        region: r.region,
        peakMonth: r.peak_month,
      })),
      minRecords: Math.min(...counts),
      maxRecords: Math.max(...counts),
    },
    bounds: [
      [west, south],
      [east, north],
    ],
    connections: data.connections.lines,
    tracks,
  };
}

const rawMapLayers = buildMapLayers();

/** Labels come from the locale dictionary, e.g. "134 records" and the breeding grounds' names. */
export function getMapLayers(format: Formatters, dict: Dictionary): MapLayers {
  const { newestDate, oldestDate, centres, ...rest } = rawMapLayers;
  const recordsLabel = dict.calendar.records;
  return {
    ...rest,
    breedingGrounds: data.breeding_grounds.grounds.map((g) => ({
      label: dict.world.grounds[g.id],
      recordsText: dict.world.sightings(format.whole(g.records)),
      lat: g.lat,
      lon: g.lon,
      records: g.records,
    })),
    newestLabel: format.date(newestDate),
    oldestLabel: format.date(oldestDate),
    centres: {
      ...centres,
      markers: centres.markers.map(({ region, peakMonth, ...m }) => ({
        ...m,
        label: `${region} · ${format.month(peakMonth)}`,
        recordsText: recordsLabel(format.whole(m.records)),
      })),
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

/** The seasons the Period filter offers; the default period is all of them. */
export const seasons: Period = [
  data.calendar.first_season,
  Math.max(...data.calendar.regions.flatMap((r) => Object.keys(r.years).map(Number))),
];

/** The regional calendar's raw counts per season, filtered by period on the client. */
export const getCalendarYears = (format: Formatters): { monthLabels: string[]; regions: CalendarYears } => ({
  monthLabels: data.calendar.regions[0].months.map((m) => format.month(m.month)),
  regions: data.calendar.regions.map((r) => ({ region: r.region, years: r.years })),
});

/** The year-round calendar for the South Atlantic Area; the feeding-ground row gets its translated name. */
export const getYearRound = (format: Formatters, feedingGround: string): { monthLabels: string[]; regions: CalendarYears } => ({
  monthLabels: Array.from({ length: 12 }, (_, i) => format.month(i + 1)),
  regions: data.year_round.map((r) => ({ region: r.region === "feeding-ground" ? feedingGround : r.region, years: r.years })),
});

/** The World Area chart: each breeding ground's monthly shares, all seasons since `firstSeason` (it does not follow the period). */
export const getBreedingGrounds = (format: Formatters, names: Dictionary["world"]["grounds"]) => ({
  firstSeason: data.breeding_grounds.first_season,
  rows: data.breeding_grounds.grounds.map(
    (g): CalendarRow => ({
      region: names[g.id],
      records: g.records,
      months: g.months.map((m) => ({ label: format.month(m.month), records: m.records, share: m.share })),
    }),
  ),
});

/** Counts for the connections card; `dates` lets the card follow the period on the client. */
export const connections = {
  individuals: data.connections.individuals,
  dates: data.connections.lines.map((l) => [l.brazil.date, l.feeding.date] as const),
};

/** The southernmost region (last in map.json), named in the captions because its row rests on few records. */
const south = data.calendar.regions[data.calendar.regions.length - 1];
export const southRegion = { name: south.region, records: south.records };

export const meta = {
  generated: data.generated,
  /** "GBIF … (CC BY 4.0): Happywhale, …, iNaturalist and others" → the contributor list only. */
  contributors: data.source.split(": ").at(-1) ?? data.source,
  firstSeason: data.seasonal.first_season,
};
