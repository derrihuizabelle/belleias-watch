"""Load and clean the raw GBIF occurrence CSVs (see explore/fetch_gbif.py).

Two data problems found while exploring are handled here:
  * Happywhale (the largest source) has no stateProvince, so regions come
    from latitude instead of the state field.
  * Some datasets (notably ICMBio/SISBio) file hundreds of records under one
    date, apparently the report date rather than the sighting date. Those
    "bulk dates" are dropped, because they would fake a one-day season.
"""

import csv
import datetime as dt
import json
import urllib.parse
import urllib.request
from collections import Counter, namedtuple
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
RAW_DIR = DATA_DIR / "raw"
BULK_DATE = 50  # records from one dataset on one day above this = report date

# Coastal bands by latitude, north to south: (southern limit, name).
REGIONS = [
    (-15.0, "Nordeste"),
    (-21.3, "BA-ES (Abrolhos)"),
    (-25.3, "RJ-SP"),
    (-34.0, "SC-RS"),
]

# lat/lon default to None so tests can build records without coordinates.
Record = namedtuple("Record", "region date dataset organism lat lon", defaults=(None, None))


def region_of_latitude(lat):
    previous = 90.0
    for lower_lat, name in REGIONS:
        if lower_lat <= lat < previous:
            return name
        previous = lower_lat
    return None


def _parse(row):
    try:
        date = dt.date(int(row["year"]), int(row["month"]), int(row["day"]))
        lat = float(row["decimalLatitude"])
    except ValueError:
        return None
    try:
        lon = float(row.get("decimalLongitude") or "")
    except ValueError:
        lon = None  # only the map needs longitude; the season models do not
    region = region_of_latitude(lat)
    if not region:
        return None
    return Record(region, date, row["datasetKey"], row.get("organismID", ""), lat, lon)


def load(species):
    """Return (records, dropped) with bulk-dated records removed."""
    with (RAW_DIR / f"gbif_{species}.csv").open() as fh:
        parsed = [r for r in map(_parse, csv.DictReader(fh)) if r]
    per_day = Counter((r.date, r.dataset) for r in parsed)
    kept = [r for r in parsed if per_day[(r.date, r.dataset)] <= BULK_DATE]
    return kept, len(parsed) - len(kept)


# The feeding ground of whales seen off Brazil: South Georgia and the South
# Sandwich Islands (latitude 50-62°S, longitude 45-20°W). Not in the Brazil CSV,
# so it is fetched from the GBIF API once and cached under data/raw/.
FEEDING_BOX = (-62.0, -50.0, -45.0, -20.0)  # south, north, west, east
FEEDING_RAW = RAW_DIR / "gbif_humpback_feeding.json"
GBIF_SEARCH = "https://api.gbif.org/v1/occurrence/search"
HUMPBACK_TAXON = 5220086
FEEDING_FIELDS = ["gbifID", "year", "month", "day", "decimalLatitude", "decimalLongitude", "datasetKey", "organismID"]


def in_feeding_ground(lat, lon):
    south, north, west, east = FEEDING_BOX
    return south <= lat <= north and west <= lon <= east


def fetch_feeding(path=FEEDING_RAW):
    """GBIF humpback occurrences in the feeding-ground box (~1,650), downloaded
    once and then read from `path`, so the export runs offline afterwards."""
    if path.exists():
        return json.loads(path.read_text())
    south, north, west, east = FEEDING_BOX
    rows, offset = [], 0
    while True:
        query = urllib.parse.urlencode({
            "taxonKey": HUMPBACK_TAXON, "decimalLatitude": f"{south},{north}",
            "decimalLongitude": f"{west},{east}", "limit": 300, "offset": offset,
        })
        request = urllib.request.Request(f"{GBIF_SEARCH}?{query}", headers={"User-Agent": "belleias-watch-export"})
        with urllib.request.urlopen(request, timeout=60) as response:
            page = json.load(response)
        rows += [{k: r.get(k) for k in FEEDING_FIELDS} for r in page["results"]]
        offset += len(page["results"])
        if page["endOfRecords"] or not page["results"]:
            break
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(rows))
    return rows


def feeding_records(rows):
    """Records in the feeding-ground box with a full date, region "Feeding ground"."""
    out = []
    for row in rows:
        try:
            date = dt.date(row["year"], row["month"], row["day"])
            lat, lon = float(row["decimalLatitude"]), float(row["decimalLongitude"])
        except (KeyError, TypeError, ValueError):
            continue
        if in_feeding_ground(lat, lon):
            out.append(Record("Feeding ground", date, row["datasetKey"], row.get("organismID") or "", lat, lon))
    return out
