# belleias-watch

Predicting humpback whale seasons on the Brazilian coast: when the season starts, how long it lasts, and how many whales pass by.

> Work in progress. This first stage explores the open data to see what can honestly be predicted.

## Planned stack

| Part | Tech |
|---|---|
| Ingestion and API | Kotlin, Spring Boot, PostgreSQL |
| Models | Python (seasonal phenology, mark-recapture) |
| Web | Next.js (TypeScript) |

## Data exploration so far

Sources: the [GBIF](https://www.gbif.org) occurrence API (records in Brazil since 1990), the [NOAA CPC ONI](https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt) and [NOAA OISST v2](https://psl.noaa.gov/data/gridded/data.noaa.oisst.v2.highres.html) monthly sea surface temperature.

```bash
python3 models/explore/fetch_gbif.py      # downloads to data/raw/ (resumable, standard library only)
python3 models/explore/season_summary.py  # per-region, per-year season start, peak, end
```

Findings that shaped the plan:

- **Species.** Humpback whales have about 8,500 records and 18 usable seasons around Abrolhos (BA-ES). Southern right whales have only about 380, which is too few, so humpbacks come first.
- **Regions by latitude.** Happywhale, the largest source, has no state field, so each record's region comes from its latitude.
- **Bulk dates dropped.** Some datasets file hundreds of records under a single report date. These would fake a one-day season, so they are excluded from the date statistics.
- **Individuals, not just sightings.** Happywhale photo-identifies whales. Whales resighted across seasons allow a mark-recapture estimate of the population.
- **Observation effort.** The number of sightings grows with tourism and citizen science, not only with the number of whales. The models need to correct for this.

## Season dates model

`models/belleias/season_dates.py` forecasts the start, peak and end of the humpback season around Abrolhos. Each one is the 10th, 50th or 90th percentile of that season's sighting days.

```bash
python3 -m venv .venv && .venv/bin/pip install -r models/requirements.txt -r models/requirements-dev.txt
cd models
../.venv/bin/python -m belleias.season_dates   # writes data/predictions/season_dates.json
../.venv/bin/python -m pytest
```

**Design.** There are only 17 seasons (2009-2025), so the candidates are small linear regressions: a historical mean (climatology), a year trend, lagged ENSO (ONI), June sea surface temperature at Abrolhos (NOAA OISST), observation effort and the share of data from tourist boats. Each candidate is scored with leave-one-season-out cross-validation.

**Guards against fooling ourselves.**
- **One day, one vote.** Distinct sighting days are counted, not records, so one trip that photographs 40 whales does not move the dates.
- **Minimum gain.** A model replaces climatology only if it cuts the cross-validated error by at least 10%.
- **No extrapolation.** A covariate outside its training range blocks that model. The July-September 2026 ONI is +2.16, above the +1.73 maximum seen in training, so the ENSO model sits out the 2027 forecast.
- **Source shift.** The data moved from research cruises (ICMBio, until ~2017) to tourist boats (Happywhale, from 2019). Tours stop earlier, which made the season *look* shorter. With the Happywhale share as a covariate, that apparent trend in the end date disappears. The earlier peak shows up within both sources, so it is kept.

**Forecast for 2027** (80% intervals, generated 2026-10-24):

| | Date | Interval | Model | CV error | Climatology error |
|---|---|---|---|---|---|
| Start | 13 Jul | 29 Jun - 28 Jul | climatology | 7.7 days | 7.7 days |
| Peak | 14 Aug | 1 Aug - 26 Aug | trend | 7.1 days | 8.7 days |
| End | 4 Oct | 20 Sep - 19 Oct | source mix | 8.6 days | 12.3 days |

**Limitations.** Presence-only data has no record of days when people looked and saw nothing, and tours run only in season, so the start date partly reflects when tours begin. Seventeen seasons cannot support more than one or two predictors per model.

## Population model

`models/belleias/population.py` estimates how many humpbacks use the Brazilian coast, from Happywhale photo-identification. Between 2013 and 2026, 3,024 whales were photographed and 90 of them were seen in more than one season.

```bash
cd models && ../.venv/bin/python -m belleias.population   # writes data/predictions/population.json
```

**Design.** This is capture-recapture written as a Poisson regression. If n_i whales are photographed in season i, a fraction phi survives each year, and photographers catch a fraction n_j / N_j of the population in season j, then the expected number of whales seen in both seasons is n_i · n_j · phi^(j−i) / N_j. Population growth enters as N_j = N_2025 · e^(r(j−2025)).

In logs, that becomes a Poisson GLM with an offset. Every pair of seasons contributes, and the fit estimates the 2025 population and the growth rate together. Pairs of seasons share whales, so the GLM's own standard errors would be too optimistic. Intervals instead come from 1,000 bootstrap resamples of whales.

**Checks.**
- **Simulation.** A test simulates a population of known size and growth and checks that the estimator recovers it. Across 30 simulations, the mean estimate was 5,055 for a true 5,000, and the growth rate was 3.8% for a true 4%.
- **Survival.** Adult survival cannot be estimated from so few resightings, so it is fixed at 0.96. Published photo-ID estimates for humpbacks mostly fall between about 0.945 and 0.98. Results are shown across that range.

**Results** (80% intervals):

| Survival | Whales in 2025 | Growth per year | Forecast for 2027 |
|---|---|---|---|
| 0.93 | 33,800 (28,100 – 42,000) | +2.7% (−3.1% – +7.9%) | 35,500 (26,700 – 48,600) |
| **0.96** | **38,700 (31,600 – 48,900)** | **+3.4% (−2.1% – +9.0%)** | **42,100 (31,200 – 57,800)** |
| 0.98 | 42,400 (34,500 – 52,400) | +3.9% (−2.2% – +9.0%) | 46,000 (33,200 – 61,400) |

Published estimates for comparison: 16,410 (95% CI 10,563 – 25,495) from a 2008 ship survey, about 25,000 whales passing Brazil in 2022 (Instituto Baleia Jubarte), and about 35,000 from a 2023 aerial census (Projeto Baleia Jubarte, as reported in the press). The estimate here agrees in scale with the recent surveys and uses entirely independent data and methods.

**Limitations.**
- **Uneven photo coverage.** Tour boats photograph whales near a few harbours, and whales that never come close are never "caught". This biases N downwards.
- **Whales that skip seasons.** Whales that do not return to the sampled areas every year (for example, females between calves) look like missing recaptures. This biases N upwards. The two biases partly cancel, but they cannot be separated with this data.
- **Imprecise growth rate.** With 90 resighted whales, the interval for growth includes zero, so the 2027 forecast leans mostly on the 2025 estimate.
- **Matching errors.** A whale that photo-matching misses becomes two "different" whales, which inflates N.

## Data credits

The occurrence data is published under CC BY 4.0 by Happywhale, ICMBio (SISBio), iNaturalist, PGS, TotalEnergies EP Brasil and others, through GBIF. Raw data is not stored in this repository.

## License

Code is released under the [MIT License](LICENSE). The data belongs to its publishers (see Data credits).
