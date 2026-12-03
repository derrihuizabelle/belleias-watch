"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap, MapLayerMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { MapLayers } from "@/lib/map-data";
import styles from "./whale-map.module.css";

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const LABEL_FONT = ["Noto Sans Bold"];

const LAYER_GROUPS = {
  latest: ["sightings"],
  seasonal: ["centre-path", "centre-markers", "centre-labels"],
} as const;
type LayerGroup = keyof typeof LAYER_GROUPS;

const NEW_COLOR = "#08306b";
const MID_COLOR = "#2b7bba";
const OLD_COLOR = "#9ecae1";
const SEASON_COLOR = "#c2410c";

function point(lon: number, lat: number, properties: Record<string, string | number>) {
  return { type: "Feature" as const, geometry: { type: "Point" as const, coordinates: [lon, lat] }, properties };
}

function toGeoJSON(layers: MapLayers) {
  return {
    sightings: {
      type: "FeatureCollection" as const,
      features: layers.sightings.map((s) =>
        point(s.lon, s.lat, { date: s.date, region: s.region, ageDays: s.ageDays }),
      ),
    },
    path: {
      type: "Feature" as const,
      geometry: { type: "LineString" as const, coordinates: layers.centres.path },
      properties: {},
    },
    markers: {
      type: "FeatureCollection" as const,
      features: layers.centres.markers.map((m) => point(m.lon, m.lat, { label: m.label })),
    },
  };
}

function formatDate(isoDate: string) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}

function popupContent(date: string, region: string) {
  const root = document.createElement("div");
  const strong = document.createElement("strong");
  strong.textContent = formatDate(date);
  const line = document.createElement("div");
  line.textContent = region;
  root.append(strong, line);
  return root;
}

export function WhaleMap({ layers }: { layers: MapLayers }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [visible, setVisible] = useState<Record<LayerGroup, boolean>>({ latest: true, seasonal: true });
  // Read at load time so a toggle flipped before the map is ready still applies.
  const visibleRef = useRef(visible);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | undefined;

    // maplibre-gl touches `window`, so load it only in the browser.
    import("maplibre-gl").then(({ default: maplibregl }) => {
      if (cancelled || !containerRef.current) return;
      const geo = toGeoJSON(layers);
      map = new maplibregl.Map({
        container: containerRef.current,
        style: STYLE_URL,
        bounds: layers.bounds,
        fitBoundsOptions: { padding: { top: 64, right: 56, bottom: 48, left: 40 } },
        attributionControl: { compact: true },
        locale: { "Map.Title": "Map of humpback whale sightings along the Brazilian coast" },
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
        const vis = (group: LayerGroup) => (visibleRef.current[group] ? "visible" : "none");

        map.addSource("sightings", { type: "geojson", data: geo.sightings });
        map.addSource("centre-path", { type: "geojson", data: geo.path });
        map.addSource("centre-markers", { type: "geojson", data: geo.markers });

        const ageColor = [
          "interpolate",
          ["linear"],
          ["get", "ageDays"],
          0,
          NEW_COLOR,
          layers.maxAgeDays / 3,
          MID_COLOR,
          layers.maxAgeDays,
          OLD_COLOR,
        ] as const;

        map.addLayer({
          id: "sightings",
          type: "circle",
          source: "sightings",
          layout: { visibility: vis("latest"), "circle-sort-key": ["-", 0, ["get", "ageDays"]] },
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 3.5, 8, 7],
            "circle-color": ageColor as unknown as string,
            "circle-opacity": ["interpolate", ["linear"], ["get", "ageDays"], 0, 0.95, layers.maxAgeDays, 0.55],
            "circle-stroke-color": "#fff",
            "circle-stroke-width": 1,
          },
        });
        map.addLayer({
          id: "centre-path",
          type: "line",
          source: "centre-path",
          layout: { visibility: vis("seasonal"), "line-join": "round" },
          paint: { "line-color": SEASON_COLOR, "line-width": 2.5, "line-dasharray": [2, 1.5] },
        });
        map.addLayer({
          id: "centre-markers",
          type: "circle",
          source: "centre-markers",
          layout: { visibility: vis("seasonal") },
          paint: {
            "circle-radius": 7,
            "circle-color": "#fff",
            "circle-stroke-color": SEASON_COLOR,
            "circle-stroke-width": 3,
          },
        });
        map.addLayer({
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
          paint: { "text-color": SEASON_COLOR, "text-halo-color": "#fff", "text-halo-width": 2 },
        });

        const popup = new maplibregl.Popup({ closeButton: false, offset: 8, maxWidth: "220px" });
        const showPopup = (e: MapLayerMouseEvent) => {
          const feature = e.features?.[0];
          if (!feature || feature.geometry.type !== "Point" || !map) return;
          const { date, region } = feature.properties as { date: string; region: string };
          popup
            .setLngLat(feature.geometry.coordinates as [number, number])
            .setDOMContent(popupContent(date, region))
            .addTo(map);
        };
        map.on("mousemove", "sightings", (e) => {
          map!.getCanvas().style.cursor = "pointer";
          showPopup(e);
        });
        map.on("click", "sightings", showPopup);
        map.on("mouseleave", "sightings", () => {
          map!.getCanvas().style.cursor = "";
          popup.remove();
        });

        setStatus("ready");
      });
    }, () => {
      if (!cancelled) setStatus("error");
    });

    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
    };
  }, [layers]);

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
          {status === "loading" ? "Loading map…" : "The map could not load. Check your connection and reload."}
        </p>
      ) : null}

      <fieldset className={styles.controls}>
        <legend className={styles.controlsTitle}>Layers</legend>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={visible.latest}
            onChange={(e) => toggle("latest", e.target.checked)}
          />
          <span>
            Latest Sightings
            <span className={styles.hint}>{layers.sightings.length} most recent records</span>
          </span>
        </label>
        {visible.latest ? (
          <div className={styles.legend}>
            <span>Darker is more recent</span>
            <span className={styles.ramp} aria-hidden="true" />
            <span className={styles.rampLabels}>
              <span>{layers.newestLabel}</span>
              <span>{layers.oldestLabel}</span>
            </span>
          </div>
        ) : null}
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={visible.seasonal}
            onChange={(e) => toggle("seasonal", e.target.checked)}
          />
          <span>
            Seasonal Shift (Observed)
            <span className={styles.hint}>Monthly centre of sightings, not a route</span>
          </span>
        </label>
      </fieldset>
    </div>
  );
}
