import { useQueries, useQuery } from "@tanstack/react-query";
import { ClientOnly } from "@tanstack/react-router";
import { Radio } from "lucide-react";
import { lazy, Suspense, useMemo } from "react";

import { SheBadge } from "@/components/SheBadge";
import { supabase } from "@/integrations/supabase/client";
import { modeName, vehicleName } from "@/lib/catalog";
import { routeBetween, type RouteInfo } from "@/lib/geo";
import type { IdleDriver, LiveRide } from "./LiveMapCanvas";

const LiveMapCanvas = lazy(() => import("./LiveMapCanvas"));
const Placeholder = () => <div className="size-full animate-pulse bg-muted" />;

const STATUS = { requested: "Finding driver", accepted: "Driver on the way to pickup", in_progress: "On trip", completed: "Completed", cancelled: "Cancelled" };
const TONE = { requested: "bg-secondary", accepted: "bg-primary/15 text-foreground", in_progress: "bg-success/15 text-success", completed: "bg-secondary", cancelled: "bg-secondary" };
// Road paths are drawn for the first rides only; the rest show a straight dashed line.
const ROUTED = 12;
// Module-level so the combined list keeps its identity between renders until a road path arrives.
const pathsOf = (results: { data?: RouteInfo | undefined }[]) => results.map((result) => result.data?.path ?? null);
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Admin control room: every active ride and online driver on one live map. */
export function AdminLive() {
  const rides = useQuery({
    queryKey: ["admin-live-rides"],
    refetchInterval: 5000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rides")
        .select(
          "id, status, service_mode, vehicle_type, customer_name, driver_id, women_only, pickup_address, drop_address, pickup_lat, pickup_lng, drop_lat, drop_lng, driver_lat, driver_lng, driver_loc_at, distance_km",
        )
        .in("status", ["requested", "accepted", "in_progress"])
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });
  const drivers = useQuery({
    queryKey: ["admin-live-drivers"],
    refetchInterval: 5000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("drivers")
        .select("user_id, full_name, vehicle_type, vehicle_plate, gender, last_lat, last_lng, last_loc_at")
        .eq("is_online", true)
        .limit(300);
      if (error) throw error;
      return data;
    },
  });

  const routed = (rides.data ?? []).slice(0, ROUTED);
  const paths = useQueries({
    queries: routed.map((ride) => ({
      queryKey: ["admin-live-path", ride.id],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        routeBetween({ lat: ride.pickup_lat, lng: ride.pickup_lng }, { lat: ride.drop_lat, lng: ride.drop_lng }, signal),
      staleTime: Infinity,
      retry: false,
    })),
    combine: pathsOf,
  });

  const mapRides = useMemo<LiveRide[]>(
    () =>
      (rides.data ?? []).map((ride, index) => {
        const driver = drivers.data?.find((d) => d.user_id === ride.driver_id);
        return {
          id: ride.id,
          onTrip: ride.status === "in_progress",
          vehicle: ride.vehicle_type,
          pickup: { lat: ride.pickup_lat, lng: ride.pickup_lng },
          drop: { lat: ride.drop_lat, lng: ride.drop_lng },
          driver: ride.driver_lat !== null && ride.driver_lng !== null ? { lat: ride.driver_lat, lng: ride.driver_lng } : null,
          path: paths[index] ?? null,
          label: escapeHtml(
            `${STATUS[ride.status]} · ${ride.customer_name || "Customer"}${driver ? ` with ${driver.full_name} (${driver.vehicle_plate})` : ""} · ${ride.pickup_address} → ${ride.drop_address}`,
          ),
        };
      }),
    [rides.data, drivers.data, paths],
  );
  const idle = useMemo<IdleDriver[]>(() => {
    const busy = new Set((rides.data ?? []).map((ride) => ride.driver_id));
    return (drivers.data ?? []).flatMap((driver) =>
      busy.has(driver.user_id) || driver.last_lat === null || driver.last_lng === null
        ? []
        : [
            {
              id: driver.user_id,
              vehicle: driver.vehicle_type,
              position: { lat: driver.last_lat, lng: driver.last_lng },
              label: escapeHtml(`${driver.full_name} · ${vehicleName(driver.vehicle_type)} ${driver.vehicle_plate} · online, free`),
            },
          ],
    );
  }, [rides.data, drivers.data]);

  if (rides.isError || drivers.isError) return <p className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">Could not load live rides. Try again shortly.</p>;
  const list = rides.data ?? [];
  const onTrip = list.filter((r) => r.status === "in_progress").length;
  const coming = list.filter((r) => r.status === "accepted").length;
  const waiting = list.filter((r) => r.status === "requested").length;

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 className="text-xl font-bold">Live control room</h2>
        <p className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-success">
          <Radio className="size-3.5 animate-pulse" aria-hidden="true" /> Live
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
        {[
          ["On trip", onTrip],
          ["Going to pickup", coming],
          ["Finding driver", waiting],
          ["Drivers online", drivers.data?.length ?? 0],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border bg-card p-3">
            <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
            <dd className="font-display text-2xl font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="relative z-0 h-[26rem] overflow-hidden rounded-3xl border shadow-card sm:h-[32rem]">
        <ClientOnly fallback={<Placeholder />}>
          <Suspense fallback={<Placeholder />}>
            <LiveMapCanvas rides={mapRides} idle={idle} />
          </Suspense>
        </ClientOnly>
      </div>
      <p className="text-xs text-muted-foreground">
        Green pin = pickup, red pin = drop. Orange vehicle = going to pickup, green = on trip, dark = online and free. Tap a marker for details.
      </p>
      <section className="rounded-3xl border bg-card p-5 shadow-card">
        <h3 className="text-lg font-bold">Active rides ({list.length})</h3>
        {rides.isPending && <div className="mt-3 h-16 animate-pulse rounded-2xl bg-muted" />}
        {rides.isSuccess && list.length === 0 && <p className="mt-2 text-sm text-muted-foreground">No rides are active right now.</p>}
        <ul className="mt-2 divide-y">
          {list.map((ride) => {
            const driver = drivers.data?.find((d) => d.user_id === ride.driver_id);
            return (
              <li key={ride.id} className="grid gap-1 py-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${TONE[ride.status]}`}>{STATUS[ride.status]}</span>
                  {ride.women_only && <SheBadge>Women Driver Only</SheBadge>}
                </div>
                <p className="truncate text-sm font-semibold">
                  {ride.pickup_address} → {ride.drop_address}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {modeName(ride.service_mode)} · {vehicleName(ride.vehicle_type)} · {ride.distance_km} km · {ride.customer_name || "Customer"}
                  {driver ? ` · Driver ${driver.full_name} (${driver.vehicle_plate})` : ride.driver_id ? " · Driver assigned" : ""}
                  {ride.driver_loc_at ? ` · GPS ${new Date(ride.driver_loc_at).toLocaleTimeString()}` : ride.driver_id ? " · waiting for GPS" : ""}
                </p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
