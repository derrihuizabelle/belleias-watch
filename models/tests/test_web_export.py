import datetime as dt

from belleias.occurrences import Record
from belleias.web_export import latest, seasonal


def rec(date, lat, lon):
    return Record("BA-ES (Abrolhos)", date, "hw", "", lat, lon)


def test_latest_is_newest_first_and_skips_missing_coordinates():
    records = [rec(dt.date(2024, 8, 1), -18.0, -39.0), rec(dt.date(2025, 8, 1), -17.0, -39.1),
               Record("RJ-SP", dt.date(2026, 8, 1), "hw", "")]
    out = latest(records, n=5)
    assert [p["date"] for p in out] == ["2025-08-01", "2024-08-01"]


def test_seasonal_centre_stays_on_the_coast():
    # Half the July sightings in Bahia (-18, -39), half in Santa Catarina (-28, -48.5).
    # A plain mean of longitudes would land inland; the band rule keeps the
    # longitude of sightings near the median latitude.
    july = [rec(dt.date(2020, 7, d % 28 + 1), -18.0, -39.0) for d in range(31)] + \
           [rec(dt.date(2020, 7, d % 28 + 1), -28.0, -48.5) for d in range(30)]
    (month,) = seasonal(july)
    assert month["month"] == 7 and month["lat"] == -18.0 and month["lon"] == -39.0


def test_seasonal_skips_thin_months_and_old_seasons():
    thin = [rec(dt.date(2020, 9, 1), -18.0, -39.0)] * 5
    old = [rec(dt.date(2010, 8, 1), -18.0, -39.0)] * 50
    assert seasonal(thin + old) == []
