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

  const pickupLat = pickup?.lat;
  const pickupLng = pickup?.lng;
  const dropLat = drop?.lat;
  const dropLng = drop?.lng;
  const driverLat = driver?.lat;
  const driverLng = driver?.lng;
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
    if (pickupLat !== undefined && pickupLng !== undefined) {
      L.marker([pickupLat, pickupLng], { icon: pin("pickup") }).addTo(group);
      points.push([pickupLat, pickupLng]);
    }
    if (dropLat !== undefined && dropLng !== undefined) {
      L.marker([dropLat, dropLng], { icon: pin("drop") }).addTo(group);
      points.push([dropLat, dropLng]);
    }
    if (driverLat !== undefined && driverLng !== undefined) {
      L.marker([driverLat, driverLng], { icon: pin("driver") }).addTo(group);
      points.push([driverLat, driverLng]);
    }
    const first = points[0];
    if (points.length > 1) instance.fitBounds(L.latLngBounds(points), { padding: [28, 28], maxZoom: 15 });
    else if (first) instance.setView(first, 14);
  }, [pickupLat, pickupLng, dropLat, dropLng, driverLat, driverLng, path]);

  return <div ref={holder} className="size-full" />;
}
