"use client";

import { useEffect, useRef, useState } from "react";
import type {
  ExpressionSpecification,
  LayerSpecification,
  Map as MapLibreMap,
  MapLayerMouseEvent,
  SourceSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Dictionary } from "@/lib/dictionaries";
import type { MapLayers } from "@/lib/map-data";
import { getResolvedTheme, useResolvedTheme, type Theme } from "@/lib/theme";
import styles from "./whale-map.module.css";

/** The map's strings, already formatted on the server. */
export type MapText = Omit<Dictionary["map"], "latestHint"> & { latestHint: string };

const STYLE_URL: Record<Theme, string> = {
  light: "https://tiles.openfreemap.org/styles/liberty",
  dark: "https://tiles.openfreemap.org/styles/dark",
};
// Both OpenFreeMap styles load glyphs from the same font server, which serves this font.
const LABEL_FONT = ["Noto Sans Bold"];

const LAYER_GROUPS = {
  latest: ["sightings"],
  seasonal: ["centre-path", "centre-markers", "centre-labels"],
} as const;
type LayerGroup = keyof typeof LAYER_GROUPS;
type Visibility = Record<LayerGroup, boolean>;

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
  },
};

function point(lon: number, lat: number, properties: Record<string, string | number>) {
  return { type: "Feature" as const, geometry: { type: "Point" as const, coordinates: [lon, lat] }, properties };
}

function overlaySources(layers: MapLayers): Record<string, SourceSpecification> {
  return {
    sightings: {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: layers.sightings.map((s) => point(s.lon, s.lat, { date: s.date, region: s.region, ageDays: s.ageDays })),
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
  const ageColor: ExpressionSpecification = [
    "interpolate",
    ["linear"],
    ["get", "ageDays"],
    0,
    c.new,
    layers.maxAgeDays / 3,
    c.mid,
    layers.maxAgeDays,
    c.old,
  ];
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
      id: "sightings",
      type: "circle",
      source: "sightings",
      layout: { visibility: vis("latest"), "circle-sort-key": ["-", 0, ["get", "ageDays"]] },
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 3.5, 8, 7],
        "circle-color": ageColor,
        // Older points fade less on the dark basemap, where they would otherwise sink into the water.
        "circle-opacity": ["interpolate", ["linear"], ["get", "ageDays"], 0, 0.95, layers.maxAgeDays, theme === "dark" ? 0.7 : 0.55],
        "circle-stroke-color": c.stroke,
        "circle-stroke-width": 1,
      },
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

function popupContent(title: string, detail: string) {
  const root = document.createElement("div");
  const strong = document.createElement("strong");
  strong.textContent = title;
  const line = document.createElement("div");
  line.textContent = detail;
  root.append(strong, line);
  return root;
}

type Props = { layers: MapLayers; text: MapText; intlLocale: string };

export function WhaleMap({ layers, text, intlLocale }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [visible, setVisible] = useState<Visibility>({ latest: true, seasonal: true });
  // Read at load time so a toggle flipped before the map is ready still applies.
  const visibleRef = useRef(visible);
  // The theme whose basemap is on the map now, so a theme change swaps it only once.
  const mapThemeRef = useRef<Theme | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const theme = useResolvedTheme();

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
        bounds: layers.bounds,
        fitBoundsOptions: { padding: { top: 64, right: 56, bottom: 48, left: 40 } },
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
          for (const [id, source] of Object.entries(overlaySources(layers))) map.addSource(id, source);
          for (const layer of overlayLayers(layers, mapThemeRef.current ?? initialTheme, visibleRef.current)) {
            map.addLayer(layer);
          }
        }

        const popup = new maplibregl.Popup({ closeButton: false, offset: 8, maxWidth: "220px" });
        // Built once: the popup re-renders on every mousemove over a sighting.
        const dateFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: "medium", timeZone: "UTC" });
        const showPopup = (e: MapLayerMouseEvent) => {
          const feature = e.features?.[0];
          if (!feature || feature.geometry.type !== "Point" || !map) return;
          const props = feature.properties as
            | { date: string; region: string }
            | { label: string; recordsText: string };
          // A sighting shows its date and region; a seasonal node, its region and record count.
          const content =
            "date" in props
              ? popupContent(dateFormat.format(new Date(`${props.date}T00:00:00Z`)), props.region)
              : popupContent(props.label, props.recordsText);
          popup
            .setLngLat(feature.geometry.coordinates as [number, number])
            .setDOMContent(content)
            .addTo(map);
        };
        // Layer-bound listeners live on the map, so they survive basemap swaps.
        for (const layer of ["sightings", "centre-markers"]) {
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
  }, [layers, text, intlLocale]);

  // Swap the basemap when the theme changes, carrying our sources and layers (and their visibility) over.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapThemeRef.current === theme) return;
    mapThemeRef.current = theme;
    map.setStyle(STYLE_URL[theme], {
      transformStyle: (_previous, next) => ({
        ...next,
        sources: { ...next.sources, ...overlaySources(layers) },
        layers: [...next.layers, ...overlayLayers(layers, theme, visibleRef.current)],
      }),
    });
  }, [theme, layers]);

  function toggle(group: LayerGroup, on: boolean) {
    const next = { ...visibleRef.current, [group]: on };
    visibleRef.current = next;
    setVisible(next);
    const map = mapRef.current;
    if (!map?.isStyleLoaded()) return;
    for (const id of LAYER_GROUPS[group]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
    }
  }

  return (
    <div className={styles.wrap}>
      <div ref={containerRef} className={styles.map} />
      {status !== "ready" ? (
        <p className={styles.status} role="status">
          {status === "loading" ? text.loading : text.error}
        </p>
      ) : null}

      <fieldset className={styles.controls}>
        <legend className={styles.controlsTitle}>{text.layers}</legend>
        <label className={styles.toggle}>
          <input type="checkbox" checked={visible.latest} onChange={(e) => toggle("latest", e.target.checked)} />
          <span>
            {text.latest}
            <span className={styles.hint}>{text.latestHint}</span>
          </span>
        </label>
        {visible.latest ? (
          <div className={styles.legend}>
            <span className={styles.legendTitle}>{text.legend}</span>
            <span className={styles.ramp} aria-hidden="true" />
            <span className={styles.rampLabels}>
              <span>{layers.newestLabel}</span>
              <span>{layers.oldestLabel}</span>
            </span>
          </div>
        ) : null}
        <label className={styles.toggle}>
          <input type="checkbox" checked={visible.seasonal} onChange={(e) => toggle("seasonal", e.target.checked)} />
          <span>
            {text.seasonal}
            <span className={styles.hint}>{text.seasonalHint}</span>
          </span>
        </label>
        {visible.seasonal ? (
          <div className={styles.legend}>
            <span className={styles.legendTitle}>{text.seasonalLegend}</span>
            <span className={`${styles.ramp} ${styles.seasonRamp}`} aria-hidden="true" />
            <span className={styles.rampLabels}>
              <span>{text.fewerRecords}</span>
              <span>{text.moreRecords}</span>
            </span>
          </div>
        ) : null}
      </fieldset>
    </div>
  );
}
