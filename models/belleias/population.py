"""Estimate how many humpback whales use the Brazilian coast, from photo-ID.

Happywhale identifies individual whales from photos (organismID). If n_i
whales are photographed in season i, a fraction phi survives each year, and
photographers catch a fraction n_j / N_j of the population in season j, then
the expected number of whales seen in both seasons is

    E[m_ij] = n_i * n_j * phi^(j - i) / N_j,   with N_j = N_ref * exp(r * (j - ref))

Taking logs gives a Poisson regression of m_ij on (j - ref) with offset
log(n_i * n_j) + (j - i) * log(phi): the intercept is -log(N_ref) and the
slope is -r, the yearly growth rate. Pairs of seasons share whales, so the
model's own standard errors are too optimistic; intervals come from a
bootstrap that resamples whales.

Survival cannot be estimated from so few resightings, so phi is fixed and
the result is shown for a range of values.

Run from models/:  python -m belleias.population
"""

import datetime as dt
import json

import numpy as np
import statsmodels.api as sm

from .occurrences import DATA_DIR, load

FIRST_SEASON = 2013   # first season with ~100 photo-identified whales
REF_SEASON = 2025     # the population size is estimated for this season
PHI = 0.96            # yearly adult survival (assumed)
PHI_RANGE = (0.93, 0.96, 0.98)
N_BOOTSTRAP = 1000
INTERVAL = 0.8
SEED = 2026


def capture_matrix(records, last_season):
    """Binary matrix whales x seasons and the list of seasons."""
    seasons = list(range(FIRST_SEASON, last_season + 1))
    column = {s: k for k, s in enumerate(seasons)}
    whales = {}
    for r in records:
        if r.organism and r.date.year in column:
            whales.setdefault(r.organism, set()).add(column[r.date.year])
    histories = np.zeros((len(whales), len(seasons)), dtype=np.int8)
    for row, cols in enumerate(whales.values()):
        histories[row, list(cols)] = 1
    return histories, seasons


def pair_table(histories, seasons, phi):
    """Response, design matrix and offset for the Poisson regression."""
    n = histories.sum(axis=0).astype(float)
    # Integer einsum, not a BLAS matmul: Apple's Accelerate raises spurious
    # overflow warnings on this product even when the result is exact.
    h = histories.astype(np.int64)
    m = np.einsum("ki,kj->ij", h, h)
    y, x, offset = [], [], []
    for i in range(len(seasons)):
        for j in range(i + 1, len(seasons)):
            if n[i] and n[j]:
                y.append(m[i, j])
                x.append(seasons[j] - REF_SEASON)
                offset.append(np.log(n[i] * n[j]) + (j - i) * np.log(phi))
    return np.array(y), sm.add_constant(np.array(x, dtype=float)), np.array(offset)


def fit(histories, seasons, phi):
    """Return (N at REF_SEASON, yearly growth rate r)."""
    y, design, offset = pair_table(histories, seasons, phi)
    result = sm.GLM(y, design, family=sm.families.Poisson(), offset=offset).fit()
    intercept, slope = result.params
    return float(np.exp(-intercept)), float(-slope)


def bootstrap(histories, seasons, phi, rng):
    estimates = []
    for _ in range(N_BOOTSTRAP):
        sample = histories[rng.integers(0, len(histories), len(histories))]
        estimates.append(fit(sample, seasons, phi))
    return np.array(estimates)


def summarize(values):
    tail = (1 - INTERVAL) / 2
    low, mid, high = np.quantile(values, [tail, 0.5, 1 - tail])
    return {"median": round(float(mid)), "interval": [round(float(low)), round(float(high))]}


def main():
    records, _ = load("humpback")
    last_season = max(r.date.year for r in records)
    target = last_season + 1 if dt.date.today().month >= 10 else last_season
    histories, seasons = capture_matrix(records, last_season)
    resighted = int((histories.sum(axis=1) > 1).sum())
    print(f"{len(histories)} whales photographed {seasons[0]}-{seasons[-1]}, "
          f"{resighted} seen in more than one season\n")

    rng = np.random.default_rng(SEED)
    by_phi = {}
    for phi in PHI_RANGE:
        n_ref, r = fit(histories, seasons, phi)
        boot = bootstrap(histories, seasons, phi, rng)
        forecast = boot[:, 0] * np.exp(boot[:, 1] * (target - REF_SEASON))
        by_phi[phi] = {
            "population_ref": {"point": round(n_ref), **summarize(boot[:, 0])},
            "growth_per_year": {
                "point": round(r, 3),
                "interval": [round(float(q), 3) for q in np.quantile(boot[:, 1], [0.1, 0.9])],
            },
            "population_target": summarize(forecast),
        }
        b = by_phi[phi]
        print(f"phi={phi}: N{REF_SEASON} = {n_ref:,.0f}  "
              f"[{b['population_ref']['interval'][0]:,} .. {b['population_ref']['interval'][1]:,}]  "
              f"growth {r:+.1%}/yr [{b['growth_per_year']['interval'][0]:+.1%} .. "
              f"{b['growth_per_year']['interval'][1]:+.1%}]  "
              f"N{target} = {b['population_target']['median']:,} "
              f"[{b['population_target']['interval'][0]:,} .. {b['population_target']['interval'][1]:,}]")

    out = {
        "stock": "Brazilian coast (photo-ID, all regions)",
        "generated": dt.date.today().isoformat(),
        "seasons": [seasons[0], seasons[-1]],
        "ref_season": REF_SEASON,
        "target_season": target,
        "interval_level": INTERVAL,
        "whales_photographed": int(len(histories)),
        "whales_resighted": resighted,
        "photographed_per_season": dict(zip(map(str, seasons), map(int, histories.sum(axis=0)))),
        "phi_assumed": PHI,
        "estimate": by_phi[PHI],
        "sensitivity": {str(phi): v for phi, v in by_phi.items()},
    }
    path = DATA_DIR / "predictions" / "population.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(out, indent=2))
    print(f"\nwrote {path}")


if __name__ == "__main__":
    main()
