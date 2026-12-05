import datetime as dt

import pytest

from belleias.occurrences import Record
from belleias.web_export import calendar, latest, seasonal, seasonal_path, tracks, yearly_sightings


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


HW = "https://happywhale.com/individual/"


def brazil(organism, date, lat=-18.0, lon=-39.0):
    return Record("BA-ES (Abrolhos)", date, "hw", organism, lat, lon)


def feeding(organism, date, lat=-54.3, lon=-36.5):
    return Record("feeding-ground", date, "hw", organism, lat, lon)


def test_an_individual_seen_in_both_places_gives_one_connection():
    from belleias.web_export import connections
    out = connections([brazil(HW + "7", dt.date(2019, 8, 12))], [feeding(HW + "7", dt.date(2020, 2, 3))])
    assert out["lines"] == [{
        "individual": "7",
        "brazil": {"date": "2019-08-12", "lat": -18.0, "lon": -39.0, "place": "BA-ES (Abrolhos)"},
        "feeding": {"date": "2020-02-03", "lat": -54.3, "lon": -36.5},
    }]


def test_a_connection_joins_the_pair_of_sightings_closest_in_time():
    from belleias.web_export import connections
    seen_brazil = [brazil(HW + "7", dt.date(2012, 8, 1)), brazil(HW + "7", dt.date(2019, 9, 1), lat=-23.0, lon=-43.0)]
    seen_feeding = [feeding(HW + "7", dt.date(2020, 1, 15)), feeding(HW + "7", dt.date(2024, 2, 1))]
    (line,) = connections(seen_brazil, seen_feeding)["lines"]
    assert line["brazil"]["date"] == "2019-09-01" and line["brazil"]["place"] == "RJ-SP"
    assert line["feeding"]["date"] == "2020-01-15"


def test_no_match_no_connection_and_only_exact_photo_ids_count():
    from belleias.web_export import connections
    seen_brazil = [brazil(HW + "1", dt.date(2019, 8, 1)), brazil(HW + "2", dt.date(2019, 8, 1)),
                   brazil("", dt.date(2019, 8, 1)), brazil("87777", dt.date(2019, 8, 1))]
    seen_feeding = [feeding(HW + "3", dt.date(2020, 2, 1)), feeding(HW + "20", dt.date(2020, 2, 1)),
                    feeding("", dt.date(2020, 2, 1)), feeding("87777", dt.date(2020, 2, 1))]
    out = connections(seen_brazil, seen_feeding)
    assert out["lines"] == []
    # Photo-identified Individuals per place: Happywhale ids only, each counted once.
    assert out["individuals"] == {"brazil": 2, "feeding_ground": 2}


def test_year_round_adds_the_feeding_ground_row_with_twelve_months():
    from belleias.web_export import year_round
    seen_brazil = [brazil("", dt.date(2020, 8, 1))] * 3 + [brazil("", dt.date(2021, 1, 1))]
    seen_feeding = [feeding("", dt.date(2020, 1, 10))] * 3 + [feeding("", dt.date(2020, 12, 5))] + \
                   [feeding("", dt.date(2010, 1, 10))] * 9 + \
                   [feeding("", dt.date(2020, 1, 10), lat=-49.9)]  # outside the box
    rows = year_round(seen_brazil, seen_feeding)
    assert [r["region"] for r in rows] == ["AL-RN", "SE-BA", "BA-ES (Abrolhos)", "RJ-SP", "SC-RS", "feeding-ground"]
    fg = rows[-1]
    assert [m["month"] for m in fg["months"]] == list(range(1, 13))
    assert fg["records"] == 4  # old season and the record outside the box are left out
    assert {m["month"]: m["share"] for m in fg["months"]}[1] == 0.75
    assert fg["years"] == {"2020": [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]}
    abrolhos = rows[2]
    assert abrolhos["years"]["2021"][0] == 1 and abrolhos["records"] == 4  # off-season months count too
    assert sum(m["share"] for m in abrolhos["months"]) == 1.0


def test_breeding_grounds_shares_sum_to_one_per_ground():
    from belleias.occurrences import BREEDING_GROUNDS
    from belleias.web_export import breeding_grounds
    counts = {g["id"]: [3, 1, 0, 0, 0, 0, 7, 0, 0, 0, 0, 0] for g in BREEDING_GROUNDS}
    counts["hawaii"] = [0] * 12  # a ground without sightings keeps zero shares
    grounds = breeding_grounds(counts)
    assert [g["id"] for g in grounds] == [g["id"] for g in BREEDING_GROUNDS]
    assert len(grounds) == 8
    for g in grounds:
        assert [m["month"] for m in g["months"]] == list(range(1, 13))
        if g["id"] == "hawaii":
            assert g["records"] == 0 and all(m["share"] == 0 for m in g["months"])
        else:
            assert g["records"] == 11
            assert sum(m["share"] for m in g["months"]) == pytest.approx(1, abs=0.002)
    brazil = grounds[0]
    south, north, west, east = BREEDING_GROUNDS[0]["box"]
    assert brazil["lat"] == (south + north) / 2 and brazil["lon"] == (west + east) / 2


def obis(individual, date, lat, lon, locality="Eden, New South Wales"):
    return {"eventRemarks": f"individual_id= {individual} |data_contact= x", "locality": locality,
            "eventDate": date, "decimalLatitude": lat, "decimalLongitude": lon}


def test_tracks_keep_one_position_per_day_with_first_and_last_and_metadata():
    rows = [obis("a", "2008-11-02T09:00:00", -38.0, 150.0), obis("a", "2008-11-01T09:00:00", -37.0, 149.0),
            obis("a", "2008-11-01T18:00:00", -37.5, 149.5), obis("a", "2009-01-03T01:00:00", -60.0, 155.0),
            obis("a", "2009-01-03T20:00:00", -61.0, 156.0),
            obis("b", "2010-02-01T00:00:00", -64.0, -62.0, "Antarctic Peninsula")]
    out = {t["site"]: t for t in tracks(rows)}
    eden = out["Eden, New South Wales"]
    # first of each day, in time order, plus the very last position; the two-month
    # silence between November and January splits the track
    assert eden["segments"] == [[[149.0, -37.0], [150.0, -38.0]], [[155.0, -60.0], [156.0, -61.0]]]
    assert eden["years"] == [2008, 2009]
    assert out["Antarctic Peninsula"] == {"site": "Antarctic Peninsula", "years": [2010, 2010],
                                          "segments": [[[-62.0, -64.0]]]}


def test_tracks_crossing_the_antimeridian_stay_continuous():
    rows = [obis("a", "2008-01-01T00:00:00", -40.0, 179.0), obis("a", "2008-01-02T00:00:00", -41.0, -179.0)]
    (track,) = tracks(rows)
    assert track["segments"] == [[[179.0, -40.0], [181.0, -41.0]]]


def test_tracks_split_where_the_next_position_is_too_far_to_swim():
    # Consecutive days, but ~1,100 km apart: no straight line across the gap.
    rows = [obis("a", "2008-01-01T00:00:00", -40.0, 150.0), obis("a", "2008-01-02T00:00:00", -40.0, 151.0),
            obis("a", "2008-01-03T00:00:00", -50.0, 151.0), obis("a", "2008-01-04T00:00:00", -50.5, 151.0)]
    (track,) = tracks(rows)
    assert track["segments"] == [[[150.0, -40.0], [151.0, -40.0]], [[151.0, -50.0], [151.0, -50.5]]]


def test_tracks_sort_dates_that_are_not_zero_padded():
    rows = [obis("a", "2013-10-1T00:00:00", -41.0, 150.0), obis("a", "2013-2-6T05:30:00", -40.0, 150.0)]
    (track,) = tracks(rows)
    assert track["segments"] == [[[150.0, -40.0]], [[150.0, -41.0]]]  # February first; months apart, so split
