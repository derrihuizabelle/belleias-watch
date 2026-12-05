"""Export the data the web map needs to web/public/data/map.json.

Two layers, both from the cleaned GBIF humpback records (occurrences.py):

  * latest: the most recent sightings with coordinates (date, lat, lon, region).
    sightings.json holds the newest of each season, for the page's period filter.
  * calendar: for each coastal region, how its sightings spread over the
    months May to November. Small regions (the south has ~2% of records)
    vanish from a median, so this shows each region on its own scale.
  * seasonal: where sightings concentrate in each month of the season, from
    recent seasons. This is the *observed* seasonal shift along the coast, not
    a route prediction: the data are scattered sightings, not tracked whales.
  * year_round: the calendar over all twelve months, the coastal regions plus
    the feeding ground, so the South Atlantic view shows the whole yearly cycle.
  * connections: the same Individual (Happywhale photo-ID) seen off Brazil and
    in the South Georgia / South Sandwich feeding ground, fetched from GBIF.
  * breeding_grounds: each month's share of sightings since 2015 in eight
    breeding grounds around the world, from GBIF month facets, for the World Area.
  * tracks (tracks.json): satellite tracks of other populations from SCAR RAATD
    (OBIS), one position per day, for the World Area.

The forecast and population outputs are copied in if they exist, so the page
can show them next to the map. Run after the models:

    cd models && ../.venv/bin/python -m belleias.web_export
"""

import datetime as dt
import json
import math
import statistics
from collections import defaultdict
from pathlib import Path

from belleias.occurrences import (
    BREEDING_GROUNDS, DATA_DIR, FEEDING_GROUND, FIRST_SEASON, feeding_records, fetch_breeding_months, fetch_feeding,
    fetch_tracks, in_feeding_ground, load,
)

OUT = Path(__file__).resolve().parents[2] / "web" / "public" / "data" / "map.json"
# Fetched by the page only when the visitor picks a period, so the first load stays small.
YEARLY_OUT = OUT.with_name("sightings.json")
# Fetched by the page only in the World Area.
TRACKS_OUT = OUT.with_name("tracks.json")
LATEST = 300                     # sightings shown as points
SEASON_MONTHS = range(6, 12)     # June to November
MIN_MONTH_RECORDS = 30           # below this a month's centre is noise
CALENDAR_MONTHS = range(5, 12)   # May to November: arrival to departure
BAND = 0.75
# Coastal bands for the map, north to south. Like occurrences.REGIONS, but the
# Nordeste is split at 10°S so the line reaches Pernambuco and Rio Grande do Norte.
MAP_REGIONS = [
    (-10.0, "AL-RN"),
    (-15.0, "SE-BA"),
    (-21.3, "BA-ES (Abrolhos)"),
    (-25.3, "RJ-SP"),
    (-34.0, "SC-RS"),
]
# East of this longitude are the oceanic islands (Fernando de Noronha, Atol das
# Rocas), ~350 km off the coast; they are left out of the coastal line.
COAST_EAST_LON = -34.0
# An offshore copy of the coastline (see explore/build_coast.py): the seasonal
# line follows it between regional nodes instead of cutting straight across land.
COAST_PATH = Path(__file__).with_name("coast_path.json")                      # degrees of latitude around the median for the longitude


def latest(records, n=LATEST):
    with_xy = sorted((r for r in records if r.lon is not None), key=lambda r: r.date, reverse=True)
    return [{"date": r.date.isoformat(), "lat": round(r.lat, 4), "lon": round(r.lon, 4), "region": r.region}
            for r in with_xy[:n]]


def yearly_sightings(records, n=LATEST):
    """The newest n sightings with coordinates of each season since FIRST_SEASON,
    newest first, as compact [date, lat, lon, region] rows. That is enough for
    the page to show the n newest sightings of any range of years."""
    per_year = defaultdict(int)
    out = []
    for r in latest(records, n=len(records)):
        year = int(r["date"][:4])
        if year >= FIRST_SEASON and per_year[year] < n:
            per_year[year] += 1
            out.append([r["date"], r["lat"], r["lon"], r["region"]])
    return out


def seasonal(records):
    """Monthly centre of sightings: median latitude, then the median longitude
    of sightings near that latitude, so the point stays on the coast instead of
    averaging Bahia and Santa Catarina into the countryside."""
    by_month = defaultdict(list)
    for r in records:
        if r.lon is not None and r.date.year >= FIRST_SEASON and r.date.month in SEASON_MONTHS:
            by_month[r.date.month].append(r)
    out = []
    for month in SEASON_MONTHS:
        recs = by_month.get(month, [])
        if len(recs) < MIN_MONTH_RECORDS:
            continue
        lat = statistics.median(r.lat for r in recs)
        near = [r.lon for r in recs if abs(r.lat - lat) <= BAND] or [r.lon for r in recs]
        lats = sorted(r.lat for r in recs)
        out.append({
            "month": month,
            "lat": round(lat, 4),
            "lon": round(statistics.median(near), 4),
            "records": len(recs),
            # where the middle 80% of the month's sightings fall, north to south
            "lat_p10": round(lats[int(0.1 * len(lats))], 4),
            "lat_p90": round(lats[int(0.9 * (len(lats) - 1))], 4),
        })
    return out


def map_region(r):
    """The coastal band of a record, or None (no longitude, oceanic island, out of range)."""
    if r.lon is None or r.lon > COAST_EAST_LON:
        return None
    previous = 90.0
    for lower_lat, name in MAP_REGIONS:
        if lower_lat <= r.lat < previous:
            return name
        previous = lower_lat
    return None


def month_shares(months, counts):
    """Each month's records and share of the row's total, as the page's calendar rows want them."""
    total = sum(counts)
    return [{"month": m, "records": n, "share": round(n / total, 3) if total else 0.0} for m, n in zip(months, counts)]


def calendar(records):
    """Per region, north to south: records per month and each month's share of
    that region's records, so a region with few sightings still shows its shape.
    `years` holds the same monthly counts per season, so the page can filter by period."""
    counts = defaultdict(int)
    by_year = defaultdict(lambda: [0] * len(CALENDAR_MONTHS))
    points = defaultdict(list)
    for r in records:
        region = map_region(r)
        if region and r.date.year >= FIRST_SEASON and r.date.month in CALENDAR_MONTHS:
            counts[(region, r.date.month)] += 1
            by_year[(region, r.date.year)][r.date.month - CALENDAR_MONTHS.start] += 1
            points[region].append(r)
    out = []
    for _, region in MAP_REGIONS:
        months = month_shares(CALENDAR_MONTHS, [counts[(region, m)] for m in CALENDAR_MONTHS])
        total = sum(m["records"] for m in months)
        years = sorted(y for reg, y in by_year if reg == region)
        entry = {"region": region, "records": total, "months": months,
                 "years": {str(y): by_year[(region, y)] for y in years}}
        pts = points[region]
        if pts:
            # Where the region's sightings are, for the map's south-to-north line.
            lat = statistics.median(r.lat for r in pts)
            near = [r.lon for r in pts if abs(r.lat - lat) <= BAND] or [r.lon for r in pts]
            entry |= {"lat": round(lat, 4), "lon": round(statistics.median(near), 4),
                      "peak_month": max(months, key=lambda m: m["records"])["month"]}
        out.append(entry)
    return out


def year_round(brazil, feeding):
    """The calendar over January to December: each coastal region north to south,
    then the feeding-ground box, with shares of the row's records and the same
    counts per season since FIRST_SEASON, so the page can filter by period."""
    by_year = defaultdict(lambda: [0] * 12)
    rows = [(map_region(r), r) for r in brazil] + \
           [(FEEDING_GROUND if in_feeding_ground(r.lat, r.lon) else None, r) for r in feeding]
    for row, r in rows:
        if row and r.date.year >= FIRST_SEASON:
            by_year[(row, r.date.year)][r.date.month - 1] += 1
    out = []
    for row in [name for _, name in MAP_REGIONS] + [FEEDING_GROUND]:
        years = {str(y): by_year[(reg, y)] for reg, y in sorted(by_year) if reg == row}
        counts = [sum(c) for c in zip(*years.values())] or [0] * 12
        out.append({"region": row, "records": sum(counts), "months": month_shares(range(1, 13), counts),
                    "years": years})
    return out


def snap(path, lat, lon):
    """Index of the path vertex nearest to (lat, lon), with longitude scaled by latitude."""
    k = math.cos(math.radians(lat))
    return min(range(len(path)), key=lambda i: math.hypot((path[i][0] - lon) * k, path[i][1] - lat))


def seasonal_path(regions, path):
    """Put each region's node on the offshore coastal path (its nearest point to
    the region's median position) and cut the path between consecutive nodes,
    south to north. Adds line_lat/line_lon to each region; returns the pieces,
    each weighted by the smaller record count of its two ends."""
    nodes = [r for r in reversed(regions) if "lat" in r]  # calendar lists them north to south
    idx = [snap(path, r["lat"], r["lon"]) for r in nodes]
    for r, i in zip(nodes, idx):
        r["line_lon"], r["line_lat"] = path[i]
    pieces = []
    for (a, ia), (b, ib) in zip(zip(nodes, idx), zip(nodes[1:], idx[1:])):
        lo, hi = sorted((ia, ib))
        coords = path[lo:hi + 1] if ia <= ib else path[lo:hi + 1][::-1]
        pieces.append({"from": a["region"], "to": b["region"], "records": min(a["records"], b["records"]),
                       "coords": coords})
    return pieces


# Happywhale's photo-ID of an Individual. Only these ids count for a connection:
# an exact match of the same catalogue id, never an inferred one.
PHOTO_ID = "https://happywhale.com/individual/"


def connections(brazil, feeding):
    """One line per Individual photographed both off Brazil and in the feeding
    ground, joining its two sightings closest in time; plus how many
    photo-identified Individuals each place has."""
    def by_individual(records):
        out = defaultdict(list)
        for r in records:
            if r.organism.startswith(PHOTO_ID) and r.lon is not None:
                out[r.organism].append(r)
        return out

    seen_brazil, seen_feeding = by_individual(brazil), by_individual(feeding)
    identified = {place: len({r.organism for r in records if r.organism.startswith(PHOTO_ID)})
                  for place, records in (("brazil", brazil), ("feeding_ground", feeding))}
    lines = []
    for organism in seen_brazil.keys() & seen_feeding.keys():
        b, f = min(((b, f) for b in seen_brazil[organism] for f in seen_feeding[organism]),
                   key=lambda pair: (abs((pair[0].date - pair[1].date).days), pair[0].date))
        lines.append({
            "individual": organism.removeprefix(PHOTO_ID),
            "brazil": {"date": b.date.isoformat(), "lat": round(b.lat, 4), "lon": round(b.lon, 4),
                       "place": map_region(b) or b.region},
            "feeding": {"date": f.date.isoformat(), "lat": round(f.lat, 4), "lon": round(f.lon, 4)},
        })
    lines.sort(key=lambda line: (line["brazil"]["date"], line["individual"]))
    return {"individuals": identified, "lines": lines}


def breeding_grounds(counts):
    """Per breeding ground, in BREEDING_GROUNDS order: its box centre, hemisphere,
    sightings and each month's share of them (January first), from `counts`
    ({id: twelve monthly counts}, see occurrences.fetch_breeding_months)."""
    out = []
    for ground in BREEDING_GROUNDS:
        south, north, west, east = ground["box"]
        months = counts[ground["id"]]
        out.append({"id": ground["id"], "north": ground["north"], "lat": (south + north) / 2, "lon": (west + east) / 2,
                    "records": sum(months), "months": month_shares(range(1, 13), months)})
    return out


# A gap longer than this, in days or km between two kept positions, splits a
# track: a straight line across it would draw a path nobody observed.
TRACK_GAP_DAYS = 3
TRACK_GAP_KM = 300


def _km(a, b):
    """Great-circle distance between two [lon, lat] points."""
    lat1, lat2 = math.radians(a[1]), math.radians(b[1])
    cos = (math.sin(lat1) * math.sin(lat2)
           + math.cos(lat1) * math.cos(lat2) * math.cos(math.radians(b[0] - a[0])))
    return 6371 * math.acos(max(-1.0, min(1.0, cos)))


def _when(event_date):
    """RAATD dates are not always zero-padded ("2013-2-6T05:30"): parse them so
    positions sort in time order and group by day."""
    date, _, time = event_date.partition("T")
    y, m, d = (int(x) for x in date.split("-")[:3])
    hh, mm, ss = ([int(float(x)) for x in time[:8].split(":")] + [0, 0, 0])[:3] if time else (0, 0, 0)
    return dt.datetime(y, m, d, hh, mm, ss)


def tracks(rows):
    """One track per tagged whale (RAATD `eventRemarks` "individual_id= X |..."):
    its first position of each day in time order plus its very last one, as
    [lon, lat] with longitudes unwrapped so a track crossing 180° stays one line,
    split into segments wherever the tag went quiet (TRACK_GAP_DAYS) or the next
    position is too far to have been swum in that time (TRACK_GAP_KM), and its
    tagging site and first/last year."""
    by_individual = defaultdict(list)
    for row in rows:
        individual = row["eventRemarks"].split("|")[0].removeprefix("individual_id=").strip()
        by_individual[individual].append(row)
    out = []
    for individual in sorted(by_individual):
        points = sorted(by_individual[individual], key=lambda r: _when(r["eventDate"]))
        days = {}
        for r in points:
            days.setdefault(_when(r["eventDate"]).date(), r)
        kept = list(days.values())
        if kept[-1] is not points[-1]:
            kept.append(points[-1])
        segments, previous, previous_day = [[]], None, None
        for r in kept:
            lon = r["decimalLongitude"]
            if previous is not None:
                lon += 360 * round((previous[0] - lon) / 360)
            point = [round(lon, 2), round(r["decimalLatitude"], 2)]
            day = _when(r["eventDate"]).date()
            if previous is not None and ((day - previous_day).days > TRACK_GAP_DAYS
                                         or _km(previous, point) > TRACK_GAP_KM):
                segments.append([])
            segments[-1].append(point)
            previous, previous_day = point, day
        out.append({"site": points[0]["locality"], "years": [_when(points[0]["eventDate"]).year,
                                                            _when(points[-1]["eventDate"]).year],
                    "segments": segments})
    return out


def read_prediction(name):
    path = DATA_DIR / "predictions" / name
    return json.loads(path.read_text()) if path.exists() else None


def main():
    records, _ = load("humpback")
    feeding = feeding_records(fetch_feeding())
    regions = calendar(records)
    data = {
        "generated": dt.date.today().isoformat(),
        "source": "GBIF occurrence records (CC BY 4.0): Happywhale, ICMBio (SISBio), iNaturalist and others",
        "latest": latest(records),
        "calendar": {"first_season": FIRST_SEASON, "regions": regions},
        "year_round": year_round(records, feeding),
        "seasonal_path": seasonal_path(regions, json.loads(COAST_PATH.read_text())),
        "seasonal": {"first_season": FIRST_SEASON, "months": seasonal(records)},
        "season_dates": read_prediction("season_dates.json"),
        "population": read_prediction("population.json"),
        "connections": connections(records, feeding),
        "breeding_grounds": {"first_season": FIRST_SEASON, "grounds": breeding_grounds(fetch_breeding_months())},
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1))
    YEARLY_OUT.write_text(json.dumps(yearly_sightings(records), ensure_ascii=False, separators=(",", ":")))
    track_list = tracks(fetch_tracks())
    TRACKS_OUT.write_text(json.dumps(track_list, ensure_ascii=False, separators=(",", ":")))
    print(f"wrote {OUT} ({len(data['latest'])} sightings, {len(data['seasonal']['months'])} months, "
          f"{len(data['connections']['lines'])} connections, {len(track_list)} tracks)")


if __name__ == "__main__":
    main()
