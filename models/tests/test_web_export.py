import datetime as dt

from belleias.occurrences import Record
from belleias.web_export import calendar, latest, seasonal, seasonal_path, yearly_sightings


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


def test_calendar_shares_are_per_region_and_keep_empty_regions():
    south = [Record("SC-RS", dt.date(2020, 7, 1), "hw", "", -28.0, -48.5)] * 3 + \
            [Record("SC-RS", dt.date(2020, 10, 1), "hw", "", -28.0, -48.5)]
    old = [Record("SC-RS", dt.date(2010, 7, 1), "hw", "", -28.0, -48.5)] * 50
    regions = {r["region"]: r for r in calendar(south + old)}
    sc = regions["SC-RS"]
    assert sc["records"] == 4
    assert {m["month"]: m["share"] for m in sc["months"]}[7] == 0.75
    assert regions["AL-RN"]["records"] == 0 and all(m["share"] == 0 for m in regions["AL-RN"]["months"])
    assert list(regions) == ["AL-RN", "SE-BA", "BA-ES (Abrolhos)", "RJ-SP", "SC-RS"]  # north to south


def test_map_region_splits_the_nordeste_and_skips_oceanic_islands():
    from belleias.web_export import map_region
    recife = Record("Nordeste", dt.date(2020, 9, 1), "hw", "", -8.05, -34.85)
    salvador = Record("Nordeste", dt.date(2020, 9, 1), "hw", "", -12.97, -38.5)
    noronha = Record("Nordeste", dt.date(2020, 9, 1), "hw", "", -3.85, -32.42)
    assert map_region(recife) == "AL-RN"
    assert map_region(salvador) == "SE-BA"
    assert map_region(noronha) is None


def test_seasonal_path_snaps_nodes_and_cuts_the_path_between_them():
    # A straight "coast" from south to north, and two regions listed north to south.
    path = [[-40.0, lat] for lat in range(-30, -9)]
    regions = [{"region": "N", "records": 10, "lat": -12.2, "lon": -39.0},
               {"region": "S", "records": 50, "lat": -27.9, "lon": -41.5}]
    (piece,) = seasonal_path(regions, path)
    assert (piece["from"], piece["to"], piece["records"]) == ("S", "N", 10)
    assert piece["coords"][0] == [-40.0, -28] and piece["coords"][-1] == [-40.0, -12]
    assert regions[1]["line_lat"] == -28 and regions[0]["line_lat"] == -12


def test_calendar_per_year_counts_sum_to_the_region_totals():
    def sc(y, m):
        return Record("SC-RS", dt.date(y, m, 1), "hw", "", -28.0, -48.5)
    records = [sc(2016, 7)] * 2 + [sc(2016, 10)] + [sc(2020, 7)] * 3 + [sc(2010, 7)] * 9
    regions = {r["region"]: r for r in calendar(records)}
    years = regions["SC-RS"]["years"]
    assert list(years) == ["2016", "2020"]  # only years with records, old seasons left out
    assert years["2016"] == [0, 0, 2, 0, 0, 1, 0]  # May to November
    assert years["2020"] == [0, 0, 3, 0, 0, 0, 0]
    totals = [sum(col) for col in zip(*years.values())]
    assert totals == [m["records"] for m in regions["SC-RS"]["months"]]
    assert regions["AL-RN"]["years"] == {}


def test_yearly_sightings_keep_the_newest_of_each_season_since_2015():
    records = [rec(dt.date(2016, 7, d), -18.0, -39.0) for d in (1, 2, 3)] + \
              [rec(dt.date(2020, 8, 1), -17.0, -39.1), rec(dt.date(2014, 8, 1), -18.0, -39.0),
               Record("RJ-SP", dt.date(2021, 8, 1), "hw", "")]
    out = yearly_sightings(records, n=2)
    # Newest first, at most n per season: enough for the n newest of any year range.
    assert out == [["2020-08-01", -17.0, -39.1, "BA-ES (Abrolhos)"],
                   ["2016-07-03", -18.0, -39.0, "BA-ES (Abrolhos)"],
                   ["2016-07-02", -18.0, -39.0, "BA-ES (Abrolhos)"]]
