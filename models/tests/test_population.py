import datetime as dt

import numpy as np

from belleias import population
from belleias.occurrences import Record
from belleias.population import capture_matrix, fit, pair_table


def test_capture_matrix_counts_each_whale_once_per_season(monkeypatch):
    monkeypatch.setattr(population, "FIRST_SEASON", 2020)
    records = [
        Record("RJ-SP", dt.date(2020, 7, 1), "hw", "a"),
        Record("BA-ES (Abrolhos)", dt.date(2020, 8, 1), "hw", "a"),  # same season
        Record("RJ-SP", dt.date(2021, 7, 1), "hw", "a"),
        Record("RJ-SP", dt.date(2021, 7, 1), "hw", "b"),
        Record("RJ-SP", dt.date(2021, 7, 1), "icmbio", ""),          # no photo-ID
        Record("RJ-SP", dt.date(2019, 7, 1), "hw", "c"),             # before FIRST_SEASON
    ]

    histories, seasons = capture_matrix(records, last_season=2021)

    assert seasons == [2020, 2021]
    assert sorted(map(tuple, histories.tolist())) == [(0, 1), (1, 1)]


def test_pair_table_offsets(monkeypatch):
    monkeypatch.setattr(population, "REF_SEASON", 2021)
    histories = np.array([[1, 1], [1, 0], [0, 1], [0, 1]])

    y, design, offset = pair_table(histories, [2020, 2021], phi=0.9)

    assert y.tolist() == [1]
    assert design.tolist() == [[1.0, 0.0]]
    assert np.allclose(offset, [np.log(2 * 3) + np.log(0.9)])


def simulate(n_true, growth, phi, seasons, per_season, rng):
    """Photo-ID histories from a population with known size and growth."""
    alive = list(range(n_true))
    next_id = n_true
    rows = {}
    for k, season in enumerate(seasons):
        if k:
            alive = [w for w in alive if rng.random() < phi]
            recruits = max(0, round(n_true * np.exp(growth * k)) - len(alive))
            alive += list(range(next_id, next_id + recruits))
            next_id += recruits
        for w in rng.choice(alive, size=per_season, replace=False):
            rows.setdefault(w, np.zeros(len(seasons), dtype=np.int8))[k] = 1
    return np.array(list(rows.values()))


def test_fit_recovers_a_known_population(monkeypatch):
    seasons = list(range(2013, 2026))
    monkeypatch.setattr(population, "REF_SEASON", seasons[0])
    rng = np.random.default_rng(1)
    histories = simulate(5000, 0.04, 0.96, seasons, per_season=400, rng=rng)

    n_hat, r_hat = fit(histories, seasons, phi=0.96)

    assert abs(n_hat - 5000) / 5000 < 0.15
    assert abs(r_hat - 0.04) < 0.03
