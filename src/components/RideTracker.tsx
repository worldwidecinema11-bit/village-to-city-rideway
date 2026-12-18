import { Clock, Flag, Navigation, Radio } from "lucide-react";

import { MapView } from "@/components/MapView";
import { useLiveLeg } from "@/hooks/use-live-leg";
import type { RideStatus } from "@/lib/catalog";
import { etaLine, tripProgress } from "@/lib/tracking";

export interface TrackedRide {
  status: RideStatus;
  vehicle_type: string;
  pickup_lat: number;
  pickup_lng: number;
  drop_lat: number;
  drop_lng: number;
  driver_lat: number | null;
  driver_lng: number | null;
  driver_loc_at: string | null;
  distance_km?: number;
}

const clock = (value: number | string) => new Date(value).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

/** Live map plus "Driver is X km away" before the trip and covered / remaining / drop time during it. */
export function RideTracker({ ride, mapClassName = "h-64" }: { ride: TrackedRide; mapClassName?: string }) {
  const pickup = { lat: ride.pickup_lat, lng: ride.pickup_lng };
  const drop = { lat: ride.drop_lat, lng: ride.drop_lng };
  const driver = ride.driver_lat !== null && ride.driver_lng !== null ? { lat: ride.driver_lat, lng: ride.driver_lng } : null;
  const onTrip = ride.status === "in_progress";
  const coming = ride.status === "accepted";

  const whole = useLiveLeg(pickup, drop);
  const leg = useLiveLeg(coming || onTrip ? driver : null, coming ? pickup : onTrip ? drop : null);
  const live = driver ? leg.data : undefined;
  const total = ride.distance_km ?? whole.data?.distanceKm;
  const progress = onTrip && live && total !== undefined ? tripProgress(total, live.distanceKm) : null;
  const path = coming || onTrip ? (live?.path ?? null) : (whole.data?.path ?? null);

  return (
    <div className="grid gap-3">
      {(coming || onTrip) && (
        <section aria-live="polite" className="rounded-3xl border bg-card p-4 shadow-card">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-success">
            <Radio className="size-3.5 animate-pulse" aria-hidden="true" /> Live GPS
            {ride.driver_loc_at && <span className="font-medium normal-case tracking-normal text-muted-foreground">· updated {clock(ride.driver_loc_at)}</span>}
          </p>
          {!driver ? (
            <p className="mt-2 text-sm text-muted-foreground">Waiting for your driver's live location…</p>
          ) : !live ? (
            <div className="mt-2 h-7 animate-pulse rounded-lg bg-muted" />
          ) : coming ? (
            <p className="mt-1.5 font-display text-xl font-extrabold">{etaLine(live.distanceKm, live.minutes)}</p>
          ) : (
            <>
              <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-secondary p-2.5">
                  <dt className="flex items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground">
                    <Navigation className="size-3.5" aria-hidden="true" /> Distance covered
                  </dt>
                  <dd className="font-display text-lg font-extrabold">{progress ? `${progress.coveredKm} km` : "—"}</dd>
                </div>
                <div className="rounded-2xl bg-secondary p-2.5">
                  <dt className="flex items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground">
                    <Flag className="size-3.5" aria-hidden="true" /> Distance remaining
                  </dt>
                  <dd className="font-display text-lg font-extrabold">{progress ? progress.remainingKm : live.distanceKm} km</dd>
                </div>
                <div className="rounded-2xl bg-secondary p-2.5">
                  <dt className="flex items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground">
                    <Clock className="size-3.5" aria-hidden="true" /> Estimated drop time
                  </dt>
                  <dd className="font-display text-lg font-extrabold">{clock(live.arrivalAt)}</dd>
                </div>
              </dl>
              {progress && (
                <div
                  role="progressbar"
                  aria-label="Trip progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress.percent}
                  className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"
                >
                  <div className="h-full rounded-full bg-sunrise transition-all duration-1000" style={{ width: `${progress.percent}%` }} />
                </div>
              )}
            </>
          )}
        </section>
      )}
      <MapView className={mapClassName} pickup={pickup} drop={drop} driver={driver} path={path} vehicle={ride.vehicle_type} />
    </div>
  );
}
