import type { ReactNode } from "react";

// The English dictionary defines the shape: every other language is typed as `Dictionary`,
// so a missing or misspelt key is a type error.
export const en = {
  meta: {
    title: "Belleias Watch – Humpback whales in Brazil",
    description: (season: number) =>
      `Latest humpback whale sightings on the Brazilian coast, the observed seasonal shift of sightings, and the ${season} season forecast.`,
  },
  settings: {
    language: "Language",
    theme: "Theme",
    themes: { light: "Light", dark: "Dark", system: "System" },
  },
  lede: "Humpback whales on the Brazilian coast",
  forecast: {
    title: (season: number) => `${season} Season Forecast`,
    phases: { start: "Start", peak: "Peak", end: "End" },
    note: (level: string, errors: string) =>
      `Ranges are ${level} intervals. Typical error in back-testing: ±${errors} days (start / peak / end).`,
  },
  population: {
    title: "Population Estimate",
    stock: "Brazilian coast (photo-ID, all regions)",
    projection: (season: number) => `${season} projection`,
    growth: "Growth per year",
    growthRange: (low: string, high: string) => `${low} to ${high}`,
    note: (photographed: string, survival: string, level: string) =>
      `Mark–resight from ${photographed} photo-identified whales, assuming ${survival} yearly survival. Ranges are ${level} intervals.`,
  },
  seasonal: {
    title: "About the Seasonal Shift",
    note: (since: number): ReactNode => (
      <>
        The dashed orange line joins the monthly centre of all sightings since {since}, June to November. It is
        the <strong>observed shift of sightings</strong>, built from scattered records,{" "}
        <strong>not tracked whales</strong>, and not a predicted route.
      </>
    ),
  },
  chart: {
    title: "Where each month’s sightings fall, north to south",
    month: (month: string, centre: string, north: string, south: string, records: string) =>
      `${month}: centre ${centre}, middle 80% from ${north} to ${south}, ${records} records`,
    caption:
      "Bars: middle 80% of each month’s sightings (10th–90th percentile of latitude). Dots: monthly centre, the same points as the dashed line on the map. Numbers: records per month; fainter bars rest on fewer records.",
  },
  credits: {
    sightings: (gbif: ReactNode, license: ReactNode): ReactNode => (
      <>
        Sightings: {gbif} occurrence data, {license}.
      </>
    ),
    records: (contributors: string) => `Records from ${contributors}.`,
    andOthers: "and others",
    map: (openFreeMap: ReactNode, openMapTiles: ReactNode, osm: ReactNode): ReactNode => (
      <>
        Map: {openFreeMap}, {openMapTiles}, data {osm}.
      </>
    ),
    osm: "© OpenStreetMap contributors",
    generated: (date: string) => `Data generated ${date}.`,
  },
  map: {
    title: "Map of humpback whale sightings along the Brazilian coast",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    attribution: "Toggle attribution",
    loading: "Loading map…",
    error: "The map could not load. Check your connection and reload.",
    layers: "Layers",
    latest: "Latest Sightings",
    latestHint: (count: string) => `${count} most recent records`,
    legend: "Colour shows age, newest to oldest",
    seasonal: "Seasonal Shift (Observed)",
    seasonalHint: "Monthly centre of sightings, not a route",
  },
};

export type Dictionary = typeof en;
