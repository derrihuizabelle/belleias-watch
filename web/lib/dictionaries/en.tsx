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
    themes: { light: "Light", dark: "Dark", system: "Automatic" },
  },
  /** Subtitle under the title, per Area. */
  lede: {
    brazil: "Humpback whales on the Brazilian coast",
    "south-atlantic": "Humpback whales between the Brazilian coast and the South Georgia feeding ground",
    world: "Humpback whales in breeding grounds around the world",
  },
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
    note: (since: number, south: string, southRecords: string): ReactNode => (
      <>
        The dashed orange line joins where each region’s sightings sit since {since} (their median position), south to
        north, in the order the season peaks there. Fainter, thinner parts rest on fewer records: the south ({south})
        has only {southRecords}. It is the <strong>observed shift of sightings</strong>, built from scattered records,{" "}
        <strong>not tracked whales</strong>, and not a predicted route. Oceanic islands such as Fernando de Noronha
        are left out of the line.
      </>
    ),
  },
  chart: {
    title: "Where each month’s sightings fall, north to south",
    month: (month: string, centre: string, north: string, south: string, records: string) =>
      `${month}: centre ${centre}, middle 80% from ${north} to ${south}, ${records} records`,
    caption:
      "Bars: middle 80% of each month’s sightings (10th–90th percentile of latitude). Dots: monthly centre of all sightings. Numbers: records per month; fainter bars rest on fewer records.",
  },
  calendar: {
    title: "Calendar by Region",
    note: "Each region gets its own row here, so the season reads as a wave moving north: SC-RS and RJ-SP peak in July, Abrolhos and SE-BA in August, and AL-RN, the northernmost, in September.",
    region: "Region",
    records: (count: string) => `${count} records`,
    cell: (region: string, month: string, share: string, records: string) =>
      `${region}, ${month}: ${share} of the region’s records (${records})`,
    legend: "Share of each region’s records",
    caption: (south: string, records: string) =>
      `Each row uses its own region’s scale, so compare months within a row, not rows with each other. The south (${south}) has only ${records} records, so its row is noisier; its two peaks, July and October, fit whales passing north and returning south, though sightings also reflect where people look, not only where whales are.`,
    yearTitle: "The Year in Two Places",
    feedingGround: "Feeding ground",
    cycle:
      "Each row uses its own scale. Humpbacks feed around South Georgia and the South Sandwich Islands in the southern summer, October to March, and gather off Brazil in winter, June to October, to mate and calve. The feeding-ground row counts every humpback sighting there, not only whales also seen off Brazil.",
  },
  connections: {
    title: "Connections",
    sub: "The same Individual photographed off Brazil and in the South Georgia and South Sandwich feeding ground",
    count: "Connections",
    offBrazil: "Individuals off Brazil",
    feedingGround: "Individuals in the feeding ground",
    individualsNote: "Photo-identified Individuals in each place, all seasons.",
    note: (
      <>
        Each line joins one Individual’s two sightings closest in time.{" "}
        <strong>Its two ends are confirmed; the path between them is unknown.</strong> Only exact photo-ID matches
        count, and most whales are photographed in only one of the two places. A connection shows when either of its
        two sightings falls in the Period, so one end can be outside it.
      </>
    ),
  },
  world: {
    title: "The Season in Eight Breeding Grounds",
    sub: (since: number) => `Each month’s share of humpback sightings since ${since}`,
    grounds: {
      brazil: "Brazil",
      gabon: "Gulf of Guinea / Gabon",
      madagascar: "Madagascar / Mozambique",
      "west-australia": "West Australia",
      "east-australia": "East Australia",
      "colombia-ecuador": "Colombia / Ecuador",
      hawaii: "Hawaii",
      caribbean: "Caribbean",
    },
    ground: "Breeding ground",
    sightings: (count: string) => `${count} sightings`,
    cell: (ground: string, month: string, share: string, sightings: string) =>
      `${ground}, ${month}: ${share} of its sightings (${sightings})`,
    legend: "Share of each breeding ground’s sightings",
    hemisphere: (
      <>
        <strong>Hawaii and the Caribbean, the last two rows, are in the northern hemisphere</strong>: winter there runs
        January to April, so they peak while the six southern grounds are quiet (June to October), and the other way
        round. Each row uses its own scale.
      </>
    ),
    note: "Counts are GBIF sightings per month inside a box around each breeding ground, so they also reflect where people look, not only where whales are.",
  },
  tracks: {
    title: "Satellite Tracks",
    sub: "Other populations: from the Antarctic Peninsula to the Pacific, Australia and Oceania",
    count: "Tagged whales",
    years: "Years",
    note: (
      <>
        Each line is the satellite Track of one tagged whale, one position per day.{" "}
        <strong>These whales belong to other populations, not the whales seen off Brazil.</strong> Tracks of whales
        tagged off Brazil exist but are not openly available.
      </>
    ),
  },
  credits: {
    sightings: (gbif: ReactNode, license: ReactNode): ReactNode => (
      <>
        Sightings: {gbif} occurrence data, {license}.
      </>
    ),
    records: (contributors: string) => `Records from ${contributors}.`,
    connections: (happywhale: ReactNode, gbif: ReactNode, license: ReactNode): ReactNode => (
      <>
        Connections: {happywhale} photo-identification via {gbif}, {license}.
      </>
    ),
    breeding: (gbif: ReactNode): ReactNode => (
      <>
        Breeding grounds: monthly counts of {gbif} sightings, each under its publisher’s licence (CC0, CC BY 4.0
        or CC BY-NC 4.0).
      </>
    ),
    tracks: (raatd: ReactNode, license: ReactNode): ReactNode => (
      <>
        Tracks: {raatd}, {license}. Ropert-Coudert Y et al. (2024). The Retrospective Analysis of Antarctic Tracking
        (Standardised) Data from the Scientific Committee on Antarctic Research. Version 1.5. SCAR - AntOBIS.
      </>
    ),
    andOthers: "and others",
    map: (openFreeMap: ReactNode, openMapTiles: ReactNode, osm: ReactNode): ReactNode => (
      <>
        Map: {openFreeMap}, {openMapTiles}, data {osm}.
      </>
    ),
    osm: "© OpenStreetMap contributors",
    generated: (date: string) => `Data generated ${date}.`,
  },
  filters: {
    title: "Filters",
    area: "Area",
    areas: { brazil: "Brazil", "south-atlantic": "South Atlantic", world: "World" },
    period: "Period",
    from: "From",
    to: "To",
    periodHint: "Filters sightings, connections and the regional calendar",
    notFiltered: "All seasons: does not follow the period",
    periodError: "Sightings for this period could not load, so the latest are shown.",
    onlyIn: { brazil: "Only in the Brazil area", "south-atlantic": "Only in the South Atlantic area", world: "Only in the World area" },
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
    seasonalHint: "Regional centres in peak order, not a route",
    seasonalLegend: "Colour and width: records behind each part",
    fewerRecords: "Fewer records",
    moreRecords: "More records",
    connections: "Connections (Photo-ID)",
    connectionsHint: (count: string) => `${count} Individuals seen in both places`,
    connectionsLegend: "Ends confirmed, path between them unknown",
    individual: (id: string) => `Individual ${id}`,
    offBrazil: (date: string, place: string) => `Off Brazil: ${date}, ${place}`,
    inFeedingGround: (date: string) => `Feeding ground: ${date}`,
    tracks: "Satellite Tracks",
    tracksHint: (count: string, years: string) => `${count} tagged whales, ${years}`,
    tracksLegend: "Other populations, not the whales seen off Brazil",
    tracksError: "The tracks could not load. Reload to try again.",
    trackYears: (years: string) => `Satellite Track, ${years}`,
  },
};

export type Dictionary = typeof en;
