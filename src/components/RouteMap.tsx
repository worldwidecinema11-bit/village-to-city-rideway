import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

import type { LatLng } from "@/lib/fare";
import { cssVar, glide, pin, TILE_OPTIONS, TILE_URL, vehicleIcon } from "./leaflet-kit";

export interface RouteMapProps {
  pickup?: LatLng | null;
  drop?: LatLng | null;
  driver?: LatLng | null;
  path?: [number, number][] | null;
  /** Shows the driver as a moving bike or cab instead of a plain dot. */
  vehicle?: string | null;
}

// Browser-only (Leaflet touches window on import): always load through MapView.
export default function RouteMap({ pickup, drop, driver, path, vehicle }: RouteMapProps) {
  const holder = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const driverMarker = useRef<L.Marker | null>(null);
  const fitted = useRef("");

  useEffect(() => {
    if (!holder.current) return;
    const instance = L.map(holder.current, { zoomControl: false, attributionControl: true, scrollWheelZoom: false });
    instance.setView([20.59, 78.96], 4);
    L.tileLayer(TILE_URL, TILE_OPTIONS).addTo(instance);
    layer.current = L.layerGroup().addTo(instance);
    map.current = instance;
    return () => {
      instance.remove();
      map.current = null;
      layer.current = null;
      driverMarker.current = null;
      fitted.current = "";
    };
  }, []);

  const pickupLat = pickup?.lat;
  const pickupLng = pickup?.lng;
  const dropLat = drop?.lat;
  const dropLng = drop?.lng;
  const driverLat = driver?.lat;
  const driverLng = driver?.lng;

  // Route, pickup and drop. The view is refitted only when the trip itself changes, not on every GPS update.
  useEffect(() => {
    const instance = map.current;
    const group = layer.current;
    if (!instance || !group) return;
    group.clearLayers();
    const points: [number, number][] = [];
    if (path && path.length > 1) {
      L.polyline(path, { color: cssVar("--night-soft", "#333"), weight: 5, opacity: 0.85 }).addTo(group);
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
    const key = [pickupLat, pickupLng, dropLat, dropLng, Boolean(path)].join(",");
    if (key === fitted.current) return;
    fitted.current = key;
    const first = points[0];
    if (points.length > 1) instance.fitBounds(L.latLngBounds(points), { padding: [28, 28], maxZoom: 15 });
    else if (first) instance.setView(first, 14);
  }, [pickupLat, pickupLng, dropLat, dropLng, path]);

  // The driver's marker stays on the map and glides to each new position.
  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    if (driverLat === undefined || driverLng === undefined) {
      driverMarker.current?.remove();
      driverMarker.current = null;
      return;
    }
    const position: [number, number] = [driverLat, driverLng];
    const icon = vehicle ? vehicleIcon(vehicle) : pin("driver");
    if (driverMarker.current) {
      driverMarker.current.setIcon(icon);
      glide(driverMarker.current, position);
    } else {
      driverMarker.current = L.marker(position, { icon, zIndexOffset: 500 }).addTo(instance);
    }
    if (!instance.getBounds().pad(-0.08).contains(position)) {
      const points: [number, number][] = [position];
      if (pickupLat !== undefined && pickupLng !== undefined) points.push([pickupLat, pickupLng]);
      if (dropLat !== undefined && dropLng !== undefined) points.push([dropLat, dropLng]);
      if (points.length > 1) instance.fitBounds(L.latLngBounds(points), { padding: [36, 36], maxZoom: 16 });
      else instance.setView(position, 15);
    }
  }, [driverLat, driverLng, vehicle, pickupLat, pickupLng, dropLat, dropLng]);

  return <div ref={holder} className="size-full" />;
}
