import { z } from "zod";

import { haversineKm, type LatLng } from "./fare";

// Worldwide place search (Photon, built on OpenStreetMap) and road distance (OSRM).
// Both are keyless public services called from the browser.

export interface Place extends LatLng {
  label: string;
}

const featureSchema = z.object({
  geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }),
  properties: z
    .object({
      name: z.string().optional(),
      street: z.string().optional(),
      housenumber: z.string().optional(),
      district: z.string().optional(),
      city: z.string().optional(),
      county: z.string().optional(),
      state: z.string().optional(),
      country: z.string().optional(),
    })
    .passthrough(),
});
const photonSchema = z.object({ features: z.array(z.unknown()) });

function toPlace(raw: unknown): Place | null {
  const parsed = featureSchema.safeParse(raw);
  if (!parsed.success) return null;
  const p = parsed.data.properties;
  const first = p.name ?? [p.housenumber, p.street].filter(Boolean).join(" ");
  const parts = [first, p.district, p.city, p.county, p.state, p.country].filter(
    (part): part is string => Boolean(part),
  );
  const unique = parts.filter((part, index) => parts.indexOf(part) === index);
  if (unique.length === 0) return null;
  const [lng, lat] = parsed.data.geometry.coordinates;
  return { label: unique.slice(0, 4).join(", "), lat, lng };
}

async function photon(url: string, signal?: AbortSignal): Promise<Place[]> {
  const response = await fetch(url, signal ? { signal } : {});
  if (!response.ok) throw new Error("Place search is unavailable right now");
  const parsed = photonSchema.safeParse(await response.json());
  if (!parsed.success) return [];
  const places = parsed.data.features.map(toPlace).filter((p): p is Place => p !== null);
  return places.filter((p, i) => places.findIndex((q) => q.label === p.label) === i);
}

export function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const q = encodeURIComponent(query.trim().slice(0, 120));
  return photon(`https://photon.komoot.io/api/?q=${q}&limit=6&lang=en`, signal);
}

export async function reversePlace(point: LatLng): Promise<Place> {
  const fallback = { label: `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`, ...point };
  try {
    const places = await photon(
      `https://photon.komoot.io/reverse?lat=${point.lat}&lon=${point.lng}&lang=en`,
    );
    const first = places[0];
    return first ? { ...first, ...point } : fallback;
  } catch {
    return fallback;
  }
}

export interface RouteInfo {
  distanceKm: number;
  minutes: number;
  /** Road path as [lat, lng] pairs; two points when only a straight-line estimate is available. */
  path: [number, number][];
  estimated: boolean;
}

const osrmSchema = z.object({
  routes: z
    .array(
      z.object({
        distance: z.number(),
        duration: z.number(),
        geometry: z.object({ coordinates: z.array(z.tuple([z.number(), z.number()])) }),
      }),
    )
    .min(1),
});

/** Road distance between two points, falling back to straight-line distance × 1.3. */
export async function routeBetween(from: LatLng, to: LatLng, signal?: AbortSignal): Promise<RouteInfo> {
  const straight = haversineKm(from, to);
  const fallback: RouteInfo = {
    distanceKm: Math.round(straight * 1.3 * 10) / 10,
    minutes: Math.max(2, Math.round((straight * 1.3 * 60) / 35)),
    path: [
      [from.lat, from.lng],
      [to.lat, to.lng],
    ],
    estimated: true,
  };
  if (straight > 1500) return fallback;
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=simplified&geometries=geojson`;
    const response = await fetch(url, signal ? { signal } : {});
    if (!response.ok) return fallback;
    const parsed = osrmSchema.safeParse(await response.json());
    const route = parsed.success ? parsed.data.routes[0] : undefined;
    if (!route || route.distance / 1000 < straight) return fallback;
    return {
      distanceKm: Math.round(route.distance / 100) / 10,
      minutes: Math.max(1, Math.round(route.duration / 60)),
      path: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      estimated: false,
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    return fallback;
  }
}

export function currentPosition(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Location is not available on this device"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => reject(new Error("Could not read your location. Allow location access and try again")),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  });
}
