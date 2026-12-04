import csv
import datetime as dt

import pytest

from belleias import occurrences
from belleias.occurrences import load, region_of_latitude


@pytest.mark.parametrize("lat, region", [
    (-8.0, "Nordeste"),
    (-17.96, "BA-ES (Abrolhos)"),  # Abrolhos archipelago
    (-21.3, "BA-ES (Abrolhos)"),   # band limits are inclusive on the south side
    (-23.5, "RJ-SP"),
    (-28.0, "SC-RS"),
    (-40.0, None),
])
def test_region_of_latitude(lat, region):
    assert region_of_latitude(lat) == region


def write_csv(path, rows):
    fields = ["year", "month", "day", "decimalLatitude", "datasetKey", "organismID"]
    with path.open("w", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)


def row(day, dataset="a", lat="-18.0", organism=""):
    return {"year": "2024", "month": "8", "day": str(day), "decimalLatitude": lat,
            "datasetKey": dataset, "organismID": organism}


def test_load_drops_bulk_dates_and_unparseable_rows(tmp_path, monkeypatch):
    monkeypatch.setattr(occurrences, "RAW_DIR", tmp_path)
    bulk = [row(1, dataset="icmbio")] * (occurrences.BULK_DATE + 1)
    same_day_other_source = [row(1, dataset="happywhale")]
    normal = [row(2), row(3, organism="whale-1")]
    broken = [row(""), row(4, lat="")]
    write_csv(tmp_path / "gbif_test.csv", bulk + same_day_other_source + normal + broken)

    records, dropped = load("test")

    assert dropped == occurrences.BULK_DATE + 1
    assert [(r.date, r.dataset) for r in records] == [
        (dt.date(2024, 8, 1), "happywhale"),
        (dt.date(2024, 8, 2), "a"),
        (dt.date(2024, 8, 3), "a"),
    ]
    assert records[-1].organism == "whale-1"


@pytest.mark.parametrize("lat, lon, inside", [
    (-54.3, -36.5, True),    # South Georgia
    (-57.8, -26.4, True),    # South Sandwich Islands
    (-50.0, -45.0, True),    # box edges are included
    (-62.5, -36.5, False),   # too far south
    (-51.7, -57.9, False),   # Falklands / Malvinas, west of the box
    (-18.0, -39.0, False),   # off Brazil
])
def test_in_feeding_ground(lat, lon, inside):
    from belleias.occurrences import in_feeding_ground
    assert in_feeding_ground(lat, lon) is inside


def test_feeding_records_keep_dated_sightings_in_the_box():
    from belleias.occurrences import feeding_records
    rows = [
        {"year": 2020, "month": 2, "day": 3, "decimalLatitude": -54.3, "decimalLongitude": -36.5,
         "datasetKey": "hw", "organismID": "https://happywhale.com/individual/7"},
        {"year": 2020, "month": 2, "day": None, "decimalLatitude": -54.3, "decimalLongitude": -36.5,
         "datasetKey": "x"},
        {"year": 2020, "month": 2, "day": 3, "decimalLatitude": -48.0, "decimalLongitude": -36.5, "datasetKey": "x"},
    ]
    (r,) = feeding_records(rows)
    assert r == occurrences.Record("Feeding ground", dt.date(2020, 2, 3), "hw",
                                   "https://happywhale.com/individual/7", -54.3, -36.5)


def test_month_counts_reads_a_gbif_month_facet_into_twelve_months():
    from belleias.occurrences import month_counts
    page = {"count": 15, "facets": [{"field": "MONTH", "counts": [{"name": "2", "count": 12}, {"name": "12", "count": 3}]}]}
    assert month_counts(page) == [0, 12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3]
    assert month_counts({"count": 0, "facets": []}) == [0] * 12
