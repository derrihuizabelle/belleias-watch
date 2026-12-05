// Pure helpers for the Period filter, shared by the server (default period) and the client (any period).

/** A range of seasons, first and last year included. */
export type Period = readonly [number, number];

export type Sighting = { date: string; lat: number; lon: number; region: string };
export type SightingPoint = Sighting & { ageDays: number };
/** One row of sightings.json: [date, lat, lon, region]. */
export type SightingRow = [string, number, number, string];

/** Whether a date ("2020-07-14") or a season ("2020") falls in the period. */
export const inSeasons = (dateOrYear: string, [from, to]: Period) => {
  const year = Number(dateOrYear.slice(0, 4));
  return year >= from && year <= to;
};

const DAY_MS = 86_400_000;
const toTime = (isoDate: string) => Date.parse(`${isoDate}T00:00:00Z`);

/** Each sighting's age in days relative to the newest one, plus the newest and oldest dates. */
export function withAges(sightings: Sighting[]) {
  const newestTime = Math.max(...sightings.map((s) => toTime(s.date)));
  let maxAgeDays = 0;
  let oldestDate = sightings[0]?.date ?? "";
  const points: SightingPoint[] = sightings.map((s) => {
    const ageDays = Math.round((newestTime - toTime(s.date)) / DAY_MS);
    if (ageDays > maxAgeDays) {
      maxAgeDays = ageDays;
      oldestDate = s.date;
    }
    return { ...s, ageDays };
  });
  const newestDate = points.length ? new Date(newestTime).toISOString().slice(0, 10) : "";
  return { sightings: points, maxAgeDays, newestDate, oldestDate };
}

/** The `limit` newest sightings in the period; `rows` are newest first (see web_export.yearly_sightings). */
export function pickSightings(rows: SightingRow[], period: Period, limit: number): Sighting[] {
  const out: Sighting[] = [];
  for (const [date, lat, lon, region] of rows) {
    if (!inSeasons(date, period)) continue;
    out.push({ date, lat, lon, region });
    if (out.length === limit) break;
  }
  return out;
}

/** Per region, its May–November counts per season (from map.json `calendar.regions[].years`). */
export type CalendarYears = { region: string; years: Record<string, number[]> }[];

/** One row of the regional calendar: each region's months on its own scale. */
export type CalendarRow = {
  region: string;
  records: number;
  months: { label: string; records: number; share: number }[];
};

export function calendarRows(regions: CalendarYears, monthLabels: string[], period: Period): CalendarRow[] {
  return regions.map(({ region, years }) => {
    const counts = monthLabels.map(() => 0);
    for (const [year, months] of Object.entries(years)) {
      if (!inSeasons(year, period)) continue;
      months.forEach((n, i) => (counts[i] += n));
    }
    const records = counts.reduce((a, b) => a + b, 0);
    return {
      region,
      records,
      months: counts.map((n, i) => ({ label: monthLabels[i], records: n, share: records ? n / records : 0 })),
    };
  });
}

/** The same Individual seen off Brazil and in the feeding ground (map.json `connections.lines`). */
export type Connection = {
  individual: string;
  brazil: { date: string; lat: number; lon: number; place: string };
  feeding: { date: string; lat: number; lon: number };
};

/** One tagged whale's satellite Track (tracks.json, see web_export.tracks): [lon, lat] once a day. */
/** One tagged whale; `segments` break wherever the tag went quiet, so no line crosses an unobserved gap. */
export type Track = { site: string; years: [number, number]; segments: [number, number][][] };

/** Whether any of `dates` falls in the period (a connection shows when either of its two sightings does). */
export const inPeriod = (dates: readonly string[], period: Period) => dates.some((date) => inSeasons(date, period));
