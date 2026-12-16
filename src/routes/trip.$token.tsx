import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Radio } from "lucide-react";

import { MapView } from "@/components/MapView";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { modeName, vehicleName } from "@/lib/catalog";

export const Route = createFileRoute("/trip/$token")({
  head: () => ({
    meta: [
      { title: "Live trip — Village to City" },
      { name: "description", content: "Follow a Village to City ride live: driver, vehicle and position on the map." },
      { property: "og:title", content: "Live trip — Village to City" },
      { property: "og:description", content: "Follow a Village to City ride live: driver, vehicle and position on the map." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SharedTrip,
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUS = {
  requested: "Waiting for a driver",
  accepted: "Driver is on the way to pickup",
  in_progress: "Trip in progress",
  completed: "Arrived safely",
  cancelled: "Cancelled",
};

function SharedTrip() {
  const { token } = Route.useParams();
  const valid = UUID.test(token);
  const trip = useQuery({
    queryKey: ["shared-trip", token],
    enabled: valid,
    refetchInterval: 8000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_shared_trip", { _token: token });
      if (error) throw error;
      return data[0] ?? null;
    },
  });
  const data = trip.data;

  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent-foreground">
        <Radio className="size-3.5" aria-hidden="true" /> Live trip sharing
      </p>
      {valid && trip.isPending && <div className="mt-4 h-80 animate-pulse rounded-3xl bg-muted" />}
      {(!valid || trip.isError || (trip.isSuccess && !data)) && (
        <div className="mt-4 rounded-3xl border bg-card p-6 shadow-card">
          <h1 className="text-2xl font-extrabold">This trip link has ended</h1>
          <p className="mt-2 text-sm text-muted-foreground">Trip links stop working shortly after the ride finishes or is cancelled.</p>
          <Button asChild className="mt-4 rounded-full">
            <Link to="/">Go to Village to City</Link>
          </Button>
        </div>
      )}
      {data && (
        <div className="mt-4 grid gap-4">
          <div className="rounded-3xl bg-night-gradient p-5 text-night-foreground shadow-card">
            <h1 className="text-2xl font-extrabold">{STATUS[data.status]}</h1>
            <p className="mt-1 text-sm text-night-foreground/70">
              {modeName(data.service_mode)} · {vehicleName(data.vehicle_type)}
            </p>
            {data.driver_name && (
              <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-night/60 p-3">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-[11px] font-bold text-success-foreground">
                    <BadgeCheck className="size-3.5" aria-hidden="true" /> Verified Driver
                  </span>
                  <p className="mt-1 truncate font-display text-lg font-bold">
                    {data.driver_name}
                    {data.vehicle_model ? ` · ${data.vehicle_model}` : ""}
                  </p>
                </div>
                <p className="rounded-lg bg-night-foreground px-2 py-1 font-mono text-sm font-bold text-night">{data.vehicle_plate}</p>
              </div>
            )}
          </div>
          <MapView
            className="h-72"
            pickup={{ lat: data.pickup_lat, lng: data.pickup_lng }}
            drop={{ lat: data.drop_lat, lng: data.drop_lng }}
            driver={data.driver_lat !== null && data.driver_lng !== null ? { lat: data.driver_lat, lng: data.driver_lng } : null}
          />
          <dl className="grid gap-2 rounded-3xl border bg-card p-4 text-sm shadow-card">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5">
              <dt className="size-2.5 rounded-full bg-success" aria-label="Pickup" />
              <dd>{data.pickup_address}</dd>
            </div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5">
              <dt className="size-2.5 rounded-full bg-destructive" aria-label="Drop" />
              <dd>{data.drop_address}</dd>
            </div>
            {data.driver_loc_at && (
              <p className="border-t pt-2 text-xs text-muted-foreground">
                Driver position updated at {new Date(data.driver_loc_at).toLocaleTimeString()}
              </p>
            )}
          </dl>
        </div>
      )}
    </main>
  );
}
