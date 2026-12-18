import L from "leaflet";

// Browser-only helpers shared by the Leaflet maps. Import only from lazily loaded map components.

export const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const TILE_OPTIONS = {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};

export const pin = (kind: "pickup" | "drop" | "driver") =>
  L.divIcon({ className: "", html: `<div class="vtc-pin vtc-pin-${kind}"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] });

export const vehicleIcon = (vehicle: string | null | undefined, tone: "" | "idle" | "trip" = "") =>
  L.divIcon({
    className: "",
    html: `<div class="vtc-vehicle${tone ? ` vtc-vehicle-${tone}` : ""}">${vehicle === "bike" ? "🏍️" : "🚕"}</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });

/** Moves a marker smoothly to its next GPS position. */
export function glide(marker: L.Marker, to: [number, number]) {
  const element = marker.getElement();
  element?.classList.add("vtc-gliding");
  marker.setLatLng(to);
  if (element) window.setTimeout(() => element.classList.remove("vtc-gliding"), 1300);
}

export const cssVar = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
