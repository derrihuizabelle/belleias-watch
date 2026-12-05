"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import type {
  ExpressionSpecification,
  GeoJSONSource,
  LayerSpecification,
  Map as MapLibreMap,
  MapLayerMouseEvent,
  SourceSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { BASE_PATH } from "@/lib/base-path";
import { clientDictionaries } from "@/lib/dictionaries/client";
import { AREAS, useArea, usePeriod, type Area } from "@/lib/filters";
import { getFormatters } from "@/lib/format";
import { localeTags, type Locale } from "@/lib/i18n";
import type { MapLayers } from "@/lib/map-data";
import { inPeriod, pickSightings, withAges, type Connection, type Period, type SightingRow, type Track } from "@/lib/period";
import { getResolvedTheme, useResolvedTheme, type Theme } from "@/lib/theme";
import { AreaFilter, PeriodFilter } from "./filters";
import styles from "./whale-map.module.css";

const STYLE_URL: Record<Theme, string> = {
  light: "https://tiles.openfreemap.org/styles/liberty",
  dark: "https://tiles.openfreemap.org/styles/dark",
};
// Both OpenFreeMap styles load glyphs from the same font server, which serves this font.
const LABEL_FONT = ["Noto Sans Bold"];

const LAYER_GROUPS = {
  latest: ["sightings"],
  seasonal: ["centre-path", "centre-markers", "centre-labels"],
  // The wide, transparent hit line makes the thin connections easy to hover and tap.
  connections: ["connections", "connections-hit"],
  // No toggle: the breeding grounds are what the World Area is about (the panel charts their season).
  breeding: ["breeding-grounds", "breeding-labels"],
  tracks: ["tracks", "tracks-hit"],
} as const;
type LayerGroup = keyof typeof LAYER_GROUPS;
type Visibility = Record<LayerGroup, boolean>;

/** The Areas where each layer group can be shown; elsewhere its toggle is disabled with a reason. */
const LAYER_AREAS: Record<LayerGroup, readonly Area[]> = {
  latest: AREAS,
  // A coastal summary: only readable at the Brazil zoom.
  seasonal: ["brazil"],
  connections: ["south-atlantic"],
  breeding: ["world"],
  tracks: ["world"],
};

/** What the map shows: the visitor's toggles, minus the groups the Area does not offer. */
const shownGroups = (visible: Visibility, area: Area) =>
  Object.fromEntries(
    Object.entries(visible).map(([group, on]) => [group, on && LAYER_AREAS[group as LayerGroup].includes(area)]),
  ) as Visibility;

/** Brazil fits the data; the wider Areas use fixed boxes ([west, south], [east, north]). */
const AREA_BOUNDS: Record<Exclude<Area, "brazil">, [[number, number], [number, number]]> = {
  // From the Brazilian coast to the South Georgia and South Sandwich feeding ground and the African coast.
  "south-atlantic": [
    [-70, -62],
    [20, 5],
  ],
  // The map cannot zoom out past the world's height, so the box only sets the centre. It starts east of
  // Africa (35°E): the filter box then covers land with no breeding ground, and everything else runs east from
  // Australia across the Pacific and the Americas to Africa and Madagascar.
  world: [
    [35, -65],
    [395, 72],
  ],
};
const boundsFor = (area: Area, layers: MapLayers) => (area === "brazil" ? layers.bounds : AREA_BOUNDS[area]);
const FIT_PADDING = { top: 64, right: 56, bottom: 48, left: 40 };
/** The filter box covers part of the wide Areas: they fit to its right on a wide map, below it on a small one. */
const fitPadding = (area: Area, mapWidth: number) =>
  area === "brazil"
    ? FIT_PADDING
    : mapWidth <= 760
      ? { ...FIT_PADDING, top: 180 }
      : // World is centred so the box covers empty land (see AREA_BOUNDS); South Atlantic fits to its right.
        area === "world" ? FIT_PADDING : { ...FIT_PADDING, left: 300 };

/** The sightings layer's data: the server's latest, or the latest of the chosen period. */
type LatestSightings = Pick<MapLayers, "sightings" | "maxAgeDays" | "newestLabel" | "oldestLabel">;

// Static files next to map.json, each fetched once, when first needed: sightings.json (see
// web_export.yearly_sightings) when the visitor narrows the period, tracks.json in the World Area.
const loaded = new Map<string, Promise<unknown>>();
function loadData<T>(file: string): Promise<T> {
  if (!loaded.has(file)) {
    loaded.set(
      file,
      fetch(`${BASE_PATH}/data/${file}`)
        .then((response) => {
          if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
          return response.json();
        })
        .catch((error: unknown) => {
          loaded.delete(file); // let a later change retry
          throw error;
        }),
    );
  }
  return loaded.get(file) as Promise<T>;
}

/** Colours per basemap: newest sightings stand out most against each background. */
const PALETTE: Record<Theme, Record<string, string>> = {
  light: {
    new: "#08306b",
    mid: "#2b7bba",
    old: "#9ecae1",
    stroke: "#fff",
    season: "#c2410c",
    seasonPale: "#fdba74",
    markerFill: "#fff",
    halo: "#fff",
    connection: "#be185d",
    track: "#52525b",
  },
  dark: {
    new: "#e3f1ff",
    mid: "#5aa5e6",
    old: "#3d78b0",
    stroke: "#0c0c0c",
    season: "#fb923c",
    seasonPale: "#9a3412",
    markerFill: "#1b1b1d",
    halo: "#0c0c0c",
    connection: "#f472b6",
    track: "#a1a1aa",
  },
};

function point(lon: number, lat: number, properties: Record<string, string | number>) {
  return { type: "Feature" as const, geometry: { type: "Point" as const, coordinates: [lon, lat] }, properties };
}

/** `age` runs from 0 (newest) to 1 (oldest), so the paint stays the same whatever the period. */
function sightingsData(latest: LatestSightings) {
  return {
    type: "FeatureCollection" as const,
    features: latest.sightings.map((s) =>
      point(s.lon, s.lat, { date: s.date, region: s.region, age: latest.maxAgeDays ? s.ageDays / latest.maxAgeDays : 0 }),
    ),
  };
}

/** A gentle arc from a to b, bulging east (out to sea), so the lines read as connections, not straight routes. */
function arc([x0, y0]: [number, number], [x1, y1]: [number, number], steps = 24): [number, number][] {
  const bulge = 0.2 * Math.sign(y0 - y1 || 1);
  const cx = (x0 + x1) / 2 + (y0 - y1) * bulge;
  const cy = (y0 + y1) / 2 - (x0 - x1) * bulge;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const u = 1 - t;
    return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1];
  });
}

function connectionsData(lines: Connection[]) {
  return {
    type: "FeatureCollection" as const,
    features: lines.map((l) => ({
      type: "Feature" as const,
      geometry: { type: "LineString" as const, coordinates: arc([l.brazil.lon, l.brazil.lat], [l.feeding.lon, l.feeding.lat]) },
      properties: { individual: l.individual, brazilDate: l.brazil.date, place: l.brazil.place, feedingDate: l.feeding.date },
    })),
  };
}

function tracksData(tracks: Track[]) {
  return {
    type: "FeatureCollection" as const,
    features: tracks.map((t) => ({
      type: "Feature" as const,
      geometry: { type: "MultiLineString" as const, coordinates: t.segments },
      properties: { site: t.site, from: t.years[0], to: t.years[1] },
    })),
  };
}

function overlaySources(
  layers: MapLayers,
  latest: LatestSightings,
  links: Connection[],
  tracks: Track[],
): Record<string, SourceSpecification> {
  return {
    sightings: { type: "geojson", data: sightingsData(latest) },
    connections: { type: "geojson", data: connectionsData(links) },
    tracks: { type: "geojson", data: tracksData(tracks) },
    "breeding-grounds": {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: layers.breedingGrounds.map((g) => point(g.lon, g.lat, { label: g.label, recordsText: g.recordsText, records: g.records })),
      },
    },
    "centre-path": {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: layers.centres.segments.map((s) => ({
          type: "Feature" as const,
          geometry: { type: "LineString" as const, coordinates: s.coords },
          properties: { records: s.records },
        })),
      },
    },
    "centre-markers": {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: layers.centres.markers.map((m) => point(m.lon, m.lat, { label: m.label, recordsText: m.recordsText, records: m.records })),
      },
    },
  };
}

/** Our layers on top of the basemap, built for one theme with the current toggle state. */
function overlayLayers(layers: MapLayers, theme: Theme, visible: Visibility): LayerSpecification[] {
  const c = PALETTE[theme];
  const vis = (group: LayerGroup) => (visible[group] ? "visible" : "none");
  const ageColor: ExpressionSpecification = ["interpolate", ["linear"], ["get", "age"], 0, c.new, 1 / 3, c.mid, 1, c.old];
  // Few records = pale and thin, many = strong and thick.
  const { minRecords, maxRecords } = layers.centres;
  const byRecords = <T extends string | number>(low: T, high: T): ExpressionSpecification => [
    "interpolate",
    ["linear"],
    ["get", "records"],
    minRecords,
    low,
    // Stops must rise strictly, even if every region had the same count.
    Math.max(maxRecords, minRecords + 1),
    high,
  ];
  return [
    {
      id: "tracks",
      type: "line",
      source: "tracks",
      layout: { visibility: vis("tracks"), "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.track, "line-width": 1.25, "line-opacity": 0.75 },
    },
    {
      id: "tracks-hit",
      type: "line",
      source: "tracks",
      layout: { visibility: vis("tracks") },
      paint: { "line-color": c.track, "line-width": 10, "line-opacity": 0 },
    },
    {
      id: "connections",
      type: "line",
      source: "connections",
      layout: { visibility: vis("connections"), "line-cap": "round", "line-join": "round" },
      paint: { "line-color": c.connection, "line-width": 2, "line-opacity": 0.85 },
    },
    {
      id: "connections-hit",
      type: "line",
      source: "connections",
      layout: { visibility: vis("connections") },
      paint: { "line-color": c.connection, "line-width": 14, "line-opacity": 0 },
    },
    {
      id: "breeding-grounds",
      type: "circle",
      source: "breeding-grounds",
      layout: { visibility: vis("breeding") },
      paint: {
        // Area follows the sightings behind each ground (a few hundred to tens of thousands).
        "circle-radius": ["interpolate", ["linear"], ["sqrt", ["get", "records"]], 30, 6, 190, 15],
        "circle-color": c.season,
        "circle-opacity": 0.35,
        "circle-stroke-color": c.season,
        "circle-stroke-width": 2,
      },
    },
    {
      id: "sightings",
      type: "circle",
      source: "sightings",
      layout: { visibility: vis("latest"), "circle-sort-key": ["-", 0, ["get", "age"]] },
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 3.5, 8, 7],
        "circle-color": ageColor,
        // Older points fade less on the dark basemap, where they would otherwise sink into the water.
        "circle-opacity": ["interpolate", ["linear"], ["get", "age"], 0, 0.95, 1, theme === "dark" ? 0.7 : 0.55],
        "circle-stroke-color": c.stroke,
        "circle-stroke-width": 1,
      },
    },
    {
      id: "breeding-labels",
      type: "symbol",
      source: "breeding-grounds",
      layout: {
        visibility: vis("breeding"),
        "text-field": ["get", "label"],
        "text-font": LABEL_FONT,
        "text-size": 12,
        "text-variable-anchor": ["top", "bottom", "left", "right"],
        "text-radial-offset": 1.3,
        "text-max-width": 8,
      },
      paint: { "text-color": c.season, "text-halo-color": c.halo, "text-halo-width": 2 },
    },
    {
      id: "centre-path",
      type: "line",
      source: "centre-path",
      layout: { visibility: vis("seasonal"), "line-join": "round" },
      paint: {
        "line-color": byRecords(c.seasonPale, c.season),
        "line-width": byRecords(2, 4.5),
        "line-dasharray": [2, 1.5],
      },
    },
    {
      id: "centre-markers",
      type: "circle",
      source: "centre-markers",
      layout: { visibility: vis("seasonal") },
      paint: {
        "circle-radius": byRecords(5, 8),
        "circle-color": c.markerFill,
        "circle-stroke-color": byRecords(c.seasonPale, c.season),
        "circle-stroke-width": byRecords(2, 3.5),
      },
    },
    {
      id: "centre-labels",
      type: "symbol",
      source: "centre-markers",
      layout: {
        visibility: vis("seasonal"),
        "text-field": ["get", "label"],
        "text-font": LABEL_FONT,
        "text-size": 13,
        "text-anchor": "right",
        "text-offset": [-1, 0],
        "text-allow-overlap": true,
      },
      paint: { "text-color": c.season, "text-halo-color": c.halo, "text-halo-width": 2 },
    },
  ];
}

function popupContent(title: string, ...details: string[]) {
  const root = document.createElement("div");
  const strong = document.createElement("strong");
  strong.textContent = title;
  root.append(strong);
  for (const detail of details) {
    const line = document.createElement("div");
    line.textContent = detail;
    root.append(line);
  }
  return root;
}

/** Shows or hides each layer group on the map; layers added later get `shown` through overlayLayers. */
function applyVisibility(map: MapLibreMap | null, shown: Visibility) {
  if (!map?.isStyleLoaded()) return;
  for (const group of Object.keys(LAYER_GROUPS) as LayerGroup[]) {
    for (const id of LAYER_GROUPS[group]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", shown[group] ? "visible" : "none");
    }
  }
}

/** One layer toggle; `unavailable` (the reason) disables it, `note` adds an always-visible remark, `children` is its legend. */
function LayerToggle({
  label,
  hint,
  checked,
  unavailable,
  note,
  onChange,
  children,
}: {
  label: string;
  hint: string;
  checked: boolean;
  unavailable?: string;
  note?: string;
  onChange: (on: boolean) => void;
  children: ReactNode;
}) {
  return (
    <>
      <label className={styles.toggle}>
        <input type="checkbox" checked={checked} disabled={unavailable !== undefined} onChange={(e) => onChange(e.target.checked)} />
        <span>
          {label}
          <span className={styles.hint}>{hint}</span>
          {unavailable ?? note ? <span className={styles.reason}>{unavailable ?? note}</span> : null}
        </span>
      </label>
      {checked ? children : null}
    </>
  );
}

type Props = { layers: MapLayers; locale: Locale; seasons: Period };

export function WhaleMap({ layers, locale, seasons }: Props) {
  const { map: text, filters: filtersText } = clientDictionaries[locale];
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [visible, setVisible] = useState<Visibility>({
    latest: true,
    seasonal: true,
    connections: true,
    breeding: true,
    tracks: true,
  });
  // Read at load time so a toggle flipped before the map is ready still applies.
  const visibleRef = useRef(visible);
  const area = useArea();
  const areaRef = useRef(area);
  // The theme whose basemap is on the map now, so a theme change swaps it only once.
  const mapThemeRef = useRef<Theme | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const theme = useResolvedTheme();
  const format = useMemo(() => getFormatters(locale), [locale]);
  // Small screens fold Area and Period behind one button so the box leaves room for the map.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersId = useId();

  // The default period shows the server's sightings; a narrower one needs sightings.json.
  const period = usePeriod();
  const [rows, setRows] = useState<SightingRow[] | null>(null);
  const [rowsFailed, setRowsFailed] = useState(false);
  useEffect(() => {
    if (!period || rows) return;
    let cancelled = false;
    loadData<SightingRow[]>("sightings.json").then(
      (loaded) => {
        if (!cancelled) setRows(loaded);
      },
      (error: unknown) => {
        console.error(error);
        if (!cancelled) setRowsFailed(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [period, rows]);

  const latest = useMemo<LatestSightings>(() => {
    if (!period || !rows) return layers;
    // Only after a visitor's choice, never during hydration, so the dates can be formatted in the browser.
    const picked = withAges(pickSightings(rows, period, layers.sightings.length));
    return {
      ...picked,
      newestLabel: picked.newestDate && format.date(picked.newestDate),
      oldestLabel: picked.oldestDate && format.date(picked.oldestDate),
    };
  }, [period, rows, layers, format]);
  const latestRef = useRef(latest);

  const links = useMemo(
    () => (period ? layers.connections.filter((l) => inPeriod([l.brazil.date, l.feeding.date], period)) : layers.connections),
    [period, layers],
  );
  const linksRef = useRef(links);

  // The Tracks load once, the first time the visitor opens the World Area.
  const [trackLines, setTrackLines] = useState<Track[]>([]);
  const [tracksFailed, setTracksFailed] = useState(false);
  const trackLinesRef = useRef(trackLines);
  const wantTracks = area === "world";
  useEffect(() => {
    if (!wantTracks) return;
    let cancelled = false;
    loadData<Track[]>("tracks.json").then(
      (loadedTracks) => {
        if (!cancelled) setTrackLines(loadedTracks);
      },
      (error: unknown) => {
        console.error(error);
        if (!cancelled) setTracksFailed(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [wantTracks]);

  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | undefined;

    // maplibre-gl touches `window`, so load it only in the browser.
    import("maplibre-gl").then(({ default: maplibregl }) => {
      if (cancelled || !containerRef.current) return;
      // Read the DOM, not state: during hydration the theme state still holds the server default.
      const initialTheme = getResolvedTheme();
      mapThemeRef.current = initialTheme;
      map = new maplibregl.Map({
        container: containerRef.current,
        style: STYLE_URL[initialTheme],
        bounds: boundsFor(areaRef.current, layers),
        fitBoundsOptions: { padding: fitPadding(areaRef.current, containerRef.current.clientWidth) },
        attributionControl: { compact: true },
        locale: {
          "Map.Title": text.title,
          "NavigationControl.ZoomIn": text.zoomIn,
          "NavigationControl.ZoomOut": text.zoomOut,
          "AttributionControl.ToggleAttribution": text.attribution,
        },
      });
      mapRef.current = map;
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      // Before "load" an error usually means the style or tiles are unreachable.
      map.on("error", (e) => {
        console.error(e.error);
        if (!map?.loaded()) setStatus((s) => (s === "ready" ? s : "error"));
      });

      map.on("load", () => {
        if (!map) return;
        // A theme switch before "load" already added the overlay through setStyle.
        if (!map.getSource("sightings")) {
          for (const [id, source] of Object.entries(overlaySources(layers, latestRef.current, linksRef.current, trackLinesRef.current))) map.addSource(id, source);
          const shown = shownGroups(visibleRef.current, areaRef.current);
          for (const layer of overlayLayers(layers, mapThemeRef.current ?? initialTheme, shown)) map.addLayer(layer);
        }

        // closeOnClick off: on touch the tap that opens the popup would close it again; mouseleave closes it instead.
        const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 8, maxWidth: "220px" });
        // Built once: the popup re-renders on every mousemove over a sighting.
        const dateFormat = new Intl.DateTimeFormat(localeTags[locale], { dateStyle: "medium", timeZone: "UTC" });
        const formatDate = (date: string) => dateFormat.format(new Date(`${date}T00:00:00Z`));
        const showPopup = (e: MapLayerMouseEvent) => {
          const feature = e.features?.[0];
          if (!feature || !map) return;
          if (feature.geometry.type === "LineString" && "site" in feature.properties) {
            // A Track: its tagging site and years, where the pointer is.
            const t = feature.properties as { site: string; from: number; to: number };
            popup
              .setLngLat(e.lngLat)
              .setDOMContent(popupContent(t.site, text.trackYears(t.from === t.to ? `${t.from}` : `${t.from}–${t.to}`)))
              .addTo(map);
            return;
          }
          if (feature.geometry.type === "LineString") {
            // A connection: the Individual's two sightings, shown where the pointer is.
            const c = feature.properties as { individual: string; brazilDate: string; place: string; feedingDate: string };
            popup
              .setLngLat(e.lngLat)
              .setDOMContent(
                popupContent(
                  text.individual(c.individual),
                  text.offBrazil(formatDate(c.brazilDate), c.place),
                  text.inFeedingGround(formatDate(c.feedingDate)),
                ),
              )
              .addTo(map);
            return;
          }
          if (feature.geometry.type !== "Point") return;
          const props = feature.properties as
            | { date: string; region: string }
            | { label: string; recordsText: string };
          // A sighting shows its date and region; a seasonal node or breeding ground, its name and count.
          const content =
            "date" in props
              ? popupContent(formatDate(props.date), props.region)
              : popupContent(props.label, props.recordsText);
          popup
            .setLngLat(feature.geometry.coordinates as [number, number])
            .setDOMContent(content)
            .addTo(map);
        };
        // Layer-bound listeners live on the map, so they survive basemap swaps.
        for (const layer of ["sightings", "centre-markers", "connections-hit", "breeding-grounds", "tracks-hit"]) {
          map.on("mousemove", layer, (e) => {
            map!.getCanvas().style.cursor = "pointer";
            showPopup(e);
          });
          map.on("click", layer, showPopup);
          map.on("mouseleave", layer, () => {
            map!.getCanvas().style.cursor = "";
            popup.remove();
          });
        }

        setStatus("ready");
      });
    }, () => {
      if (!cancelled) setStatus("error");
    });

    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      mapThemeRef.current = null;
    };
  }, [layers, text, locale]);

  // Swap the basemap when the theme changes, carrying our sources and layers (and their visibility) over.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapThemeRef.current === theme) return;
    mapThemeRef.current = theme;
    map.setStyle(STYLE_URL[theme], {
      transformStyle: (_previous, next) => ({
        ...next,
        sources: { ...next.sources, ...overlaySources(layers, latestRef.current, linksRef.current, trackLinesRef.current) },
        layers: [...next.layers, ...overlayLayers(layers, theme, shownGroups(visibleRef.current, areaRef.current))],
      }),
    });
  }, [theme, layers]);

  // A new period swaps the sightings in place.
  useEffect(() => {
    latestRef.current = latest;
    (mapRef.current?.getSource("sightings") as GeoJSONSource | undefined)?.setData(sightingsData(latest));
  }, [latest]);

  useEffect(() => {
    linksRef.current = links;
    (mapRef.current?.getSource("connections") as GeoJSONSource | undefined)?.setData(connectionsData(links));
  }, [links]);

  useEffect(() => {
    trackLinesRef.current = trackLines;
    (mapRef.current?.getSource("tracks") as GeoJSONSource | undefined)?.setData(tracksData(trackLines));
  }, [trackLines]);

  // A new Area fits the map to it and hides the layers it does not offer.
  useEffect(() => {
    if (areaRef.current === area) return;
    areaRef.current = area;
    const map = mapRef.current;
    map?.fitBounds(boundsFor(area, layers), { padding: fitPadding(area, map.getContainer().clientWidth) });
    applyVisibility(mapRef.current, shownGroups(visibleRef.current, area));
  }, [area, layers]);

  function toggle(group: LayerGroup, on: boolean) {
    const next = { ...visibleRef.current, [group]: on };
    visibleRef.current = next;
    setVisible(next);
    applyVisibility(mapRef.current, shownGroups(next, areaRef.current));
  }

  const shown = shownGroups(visible, area);
  const unavailable = (group: LayerGroup) => (LAYER_AREAS[group].includes(area) ? undefined : filtersText.onlyIn[LAYER_AREAS[group][0]]);

  return (
    <div className={styles.wrap}>
      <div ref={containerRef} className={styles.map} />
      {status !== "ready" ? (
        <p className={styles.status} role="status">
          {status === "loading" ? text.loading : text.error}
        </p>
      ) : null}

      <div className={styles.controls} role="group" aria-label={filtersText.title}>
        <button
          type="button"
          className={styles.filtersButton}
          aria-expanded={filtersOpen}
          aria-controls={filtersId}
          onClick={() => setFiltersOpen((open) => !open)}
        >
          {filtersText.title}: {filtersText.areas[area]} · {(period ?? seasons).join("–")}
        </button>
        <div id={filtersId} className={styles.filters} data-open={filtersOpen || undefined}>
          <AreaFilter text={filtersText} />
          <PeriodFilter text={filtersText} seasons={seasons} />
        </div>
        <fieldset className={styles.layers}>
          <legend className={styles.controlsTitle}>{text.layers}</legend>
          <LayerToggle
            label={text.latest}
            hint={text.latestHint(format.whole(latest.sightings.length))}
            checked={shown.latest}
            unavailable={unavailable("latest")}
            note={period && rowsFailed ? filtersText.periodError : undefined}
            onChange={(on) => toggle("latest", on)}
          >
            <div className={styles.legend}>
              <span className={styles.legendTitle}>{text.legend}</span>
              <span className={styles.ramp} aria-hidden="true" />
              <span className={styles.rampLabels}>
                <span>{latest.newestLabel}</span>
                <span>{latest.oldestLabel}</span>
              </span>
            </div>
          </LayerToggle>
          <LayerToggle
            label={text.seasonal}
            hint={text.seasonalHint}
            checked={shown.seasonal}
            unavailable={unavailable("seasonal")}
            note={period ? filtersText.notFiltered : undefined}
            onChange={(on) => toggle("seasonal", on)}
          >
            <div className={styles.legend}>
              <span className={styles.legendTitle}>{text.seasonalLegend}</span>
              <span className={`${styles.ramp} ${styles.seasonRamp}`} aria-hidden="true" />
              <span className={styles.rampLabels}>
                <span>{text.fewerRecords}</span>
                <span>{text.moreRecords}</span>
              </span>
            </div>
          </LayerToggle>
          <LayerToggle
            label={text.connections}
            hint={text.connectionsHint(format.whole(links.length))}
            checked={shown.connections}
            unavailable={unavailable("connections")}
            onChange={(on) => toggle("connections", on)}
          >
            <div className={styles.legend}>
              <span className={styles.connectionSwatch} aria-hidden="true" />
              <span>{text.connectionsLegend}</span>
            </div>
          </LayerToggle>
          <LayerToggle
            label={text.tracks}
            hint={text.tracksHint(format.whole(layers.tracks.count), layers.tracks.years.join("–"))}
            checked={shown.tracks}
            unavailable={unavailable("tracks")}
            note={tracksFailed ? text.tracksError : period ? filtersText.notFiltered : undefined}
            onChange={(on) => toggle("tracks", on)}
          >
            <div className={styles.legend}>
              <span className={styles.trackSwatch} aria-hidden="true" />
              <span>{text.tracksLegend}</span>
            </div>
          </LayerToggle>
        </fieldset>
      </div>
    </div>
  );
}
