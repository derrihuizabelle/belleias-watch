import { useSyncExternalStore } from "react";
import type { Period } from "./period";

// The page's filters, shared by the map and the panel without a provider (like lib/theme.ts).
// The pages are prerendered, so the server always renders the defaults; the real values follow after hydration.

export const AREAS = ["brazil", "south-atlantic", "world"] as const;
export type Area = (typeof AREAS)[number];

const AREA_PARAM = "area";
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
  addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    removeEventListener("popstate", listener);
  };
}

/** The Area lives in the URL (`?area=world`) so a view can be shared; Brazil is the default and has no parameter. */
function readArea(): Area {
  const value = new URLSearchParams(location.search).get(AREA_PARAM);
  return AREAS.find((area) => area === value) ?? "brazil";
}

export function setArea(area: Area) {
  const params = new URLSearchParams(location.search);
  if (area === "brazil") params.delete(AREA_PARAM);
  else params.set(AREA_PARAM, area);
  const query = params.toString();
  // A relative URL keeps the /belleias base path and the locale segment.
  history.pushState(null, "", query ? `?${query}` : location.pathname);
  notify();
}

export const useArea = () => useSyncExternalStore(subscribe, readArea, () => "brazil" as const);

// null means the default period (every season), so the parts that don't follow the period only speak up once it is narrowed.
let period: Period | null = null;

export function setPeriod(next: Period | null) {
  period = next;
  notify();
}

export const usePeriod = () => useSyncExternalStore(subscribe, () => period, () => null);
