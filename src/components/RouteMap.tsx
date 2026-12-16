import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

import type { LatLng } from "@/lib/fare";

export interface RouteMapProps {
  pickup?: LatLng | null;
  drop?: LatLng | null;
  driver?: LatLng | null;
  path?: [number, number][] | null;
}

const pin = (kind: "pickup" | "drop" | "driver") =>
  L.divIcon({ className: "", html: `<div class="vtc-pin vtc-pin-${kind}"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] });

// Browser-only (Leaflet touches window on import): always load through MapView.
export default function RouteMap({ pickup, drop, driver, path }: RouteMapProps) {
  const holder = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!holder.current) return;
    const instance = L.map(holder.current, { zoomControl: false, attributionControl: true, scrollWheelZoom: false });
    instance.setView([20.59, 78.96], 4);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(instance);
    layer.current = L.layerGroup().addTo(instance);
    map.current = instance;
    return () => {
      instance.remove();
      map.current = null;
      layer.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    const group = layer.current;
    if (!instance || !group) return;
    group.clearLayers();
    const points: [number, number][] = [];
    const color = getComputedStyle(document.documentElement).getPropertyValue("--night-soft").trim() || "#333";
    if (path && path.length > 1) {
      L.polyline(path, { color, weight: 5, opacity: 0.85 }).addTo(group);
      points.push(...path);
    }
    if (pickup) {
      L.marker([pickup.lat, pickup.lng], { icon: pin("pickup") }).addTo(group);
      points.push([pickup.lat, pickup.lng]);
    }
    if (drop) {
      L.marker([drop.lat, drop.lng], { icon: pin("drop") }).addTo(group);
      points.push([drop.lat, drop.lng]);
    }
    if (driver) {
      L.marker([driver.lat, driver.lng], { icon: pin("driver") }).addTo(group);
      points.push([driver.lat, driver.lng]);
    }
    const first = points[0];
    if (points.length > 1) instance.fitBounds(L.latLngBounds(points), { padding: [28, 28], maxZoom: 15 });
    else if (first) instance.setView(first, 14);
  }, [pickup?.lat, pickup?.lng, drop?.lat, drop?.lng, driver?.lat, driver?.lng, path]);

  return <div ref={holder} className="size-full" />;
}
