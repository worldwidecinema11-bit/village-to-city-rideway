import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

import { cssVar, glide, pin, TILE_OPTIONS, TILE_URL, vehicleIcon } from "@/components/leaflet-kit";
import type { LatLng } from "@/lib/fare";

export interface LiveRide {
  id: string;
  onTrip: boolean;
  vehicle: string;
  pickup: LatLng;
  drop: LatLng;
  driver: LatLng | null;
  path: [number, number][] | null;
  label: string;
}
export interface IdleDriver {
  id: string;
  vehicle: string;
  position: LatLng;
  label: string;
}

// Browser-only (Leaflet touches window on import): load lazily behind ClientOnly, as AdminLive does.
export default function LiveMapCanvas({ rides, idle }: { rides: LiveRide[]; idle: IdleDriver[] }) {
  const holder = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const routes = useRef<L.LayerGroup | null>(null);
  const vehicles = useRef(new Map<string, L.Marker>());
  const fitted = useRef("");

  useEffect(() => {
    if (!holder.current) return;
    const instance = L.map(holder.current, { zoomControl: true, scrollWheelZoom: false });
    instance.setView([20.59, 78.96], 4);
    L.tileLayer(TILE_URL, TILE_OPTIONS).addTo(instance);
    routes.current = L.layerGroup().addTo(instance);
    map.current = instance;
    const markers = vehicles.current;
    return () => {
      instance.remove();
      markers.clear();
      map.current = null;
      routes.current = null;
      fitted.current = "";
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    const group = routes.current;
    if (!instance || !group) return;
    group.clearLayers();
    const points: [number, number][] = [];
    const seen = new Set<string>();

    const place = (id: string, at: LatLng, icon: L.DivIcon, label: string) => {
      const position: [number, number] = [at.lat, at.lng];
      const existing = vehicles.current.get(id);
      if (existing) {
        existing.setIcon(icon);
        existing.setPopupContent(label);
        glide(existing, position);
      } else {
        const marker = L.marker(position, { icon, zIndexOffset: 500 }).addTo(instance);
        marker.bindPopup(label);
        vehicles.current.set(id, marker);
      }
      seen.add(id);
      points.push(position);
    };

    for (const ride of rides) {
      const pickup: [number, number] = [ride.pickup.lat, ride.pickup.lng];
      const drop: [number, number] = [ride.drop.lat, ride.drop.lng];
      L.polyline(ride.path ?? [pickup, drop], {
        color: cssVar(ride.onTrip ? "--success" : "--night-soft", "#333"),
        weight: 4,
        opacity: 0.8,
        ...(ride.path ? {} : { dashArray: "6 8" }),
      }).addTo(group);
      L.marker(pickup, { icon: pin("pickup") }).bindPopup(ride.label).addTo(group);
      L.marker(drop, { icon: pin("drop") }).bindPopup(ride.label).addTo(group);
      points.push(pickup, drop);
      if (ride.driver) place(`ride:${ride.id}`, ride.driver, vehicleIcon(ride.vehicle, ride.onTrip ? "trip" : ""), ride.label);
    }
    for (const driver of idle) place(`idle:${driver.id}`, driver.position, vehicleIcon(driver.vehicle, "idle"), driver.label);

    for (const [id, marker] of vehicles.current) {
      if (seen.has(id)) continue;
      marker.remove();
      vehicles.current.delete(id);
    }

    // Refit only when the set of rides and drivers changes, so the owner can pan and zoom between GPS updates.
    const key = [...rides.map((r) => r.id), ...idle.map((d) => d.id)].toSorted().join(",");
    if (key === fitted.current) return;
    fitted.current = key;
    const first = points[0];
    if (points.length > 1) instance.fitBounds(L.latLngBounds(points), { padding: [36, 36], maxZoom: 15 });
    else if (first) instance.setView(first, 13);
  }, [rides, idle]);

  return <div ref={holder} className="size-full" />;
}
