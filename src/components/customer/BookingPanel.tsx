import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowDownUp, Clock, Loader2, Route as RouteIcon, ShieldCheck, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { MapView } from "@/components/MapView";
import { PlaceInput } from "@/components/PlaceInput";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/use-auth";
import { useCurrency } from "@/hooks/use-currency";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage, isServiceMode, isVehicleType, MODES, VEHICLES, type ServiceMode, type VehicleType } from "@/lib/catalog";
import { estimateFare } from "@/lib/fare";
import { routeBetween, type Place } from "@/lib/geo";
import { pricingQuery } from "@/lib/queries";

const DRAFT_KEY = "vtc-booking-draft";
const placeSchema = z.object({ label: z.string(), lat: z.number(), lng: z.number() });
const draftSchema = z.object({
  mode: z.string(),
  vehicle: z.string(),
  pickup: placeSchema.nullable(),
  drop: placeSchema.nullable(),
});

export function BookingPanel() {
  const { user } = useAuth();
  const { currency, money } = useCurrency();
  const queryClient = useQueryClient();
  const { data: pricing } = useSuspenseQuery(pricingQuery);
  const [mode, setMode] = useState<ServiceMode>("village_local");
  const [vehicle, setVehicle] = useState<VehicleType>("bike");
  const [pickup, setPickup] = useState<Place | null>(null);
  const [drop, setDrop] = useState<Place | null>(null);
  const [restored, setRestored] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [womenOnly, setWomenOnly] = useState(false);

  // Keep the trip while the visitor signs in.
  useEffect(() => {
    try {
      const parsed = draftSchema.safeParse(JSON.parse(window.sessionStorage.getItem(DRAFT_KEY) ?? "null"));
      if (parsed.success) {
        if (isServiceMode(parsed.data.mode)) setMode(parsed.data.mode);
        if (isVehicleType(parsed.data.vehicle)) setVehicle(parsed.data.vehicle);
        setPickup(parsed.data.pickup);
        setDrop(parsed.data.drop);
      }
    } catch {
      window.sessionStorage.removeItem(DRAFT_KEY);
    }
    setRestored(true);
  }, []);
  useEffect(() => {
    if (restored) window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ mode, vehicle, pickup, drop }));
  }, [restored, mode, vehicle, pickup, drop]);

  const route = useQuery({
    queryKey: ["route", pickup?.lat, pickup?.lng, drop?.lat, drop?.lng],
    queryFn: ({ signal }) => {
      if (!pickup || !drop) throw new Error("Choose pickup and drop");
      return routeBetween(pickup, drop, signal);
    },
    enabled: Boolean(pickup && drop),
    staleTime: Infinity,
  });
  const distanceKm = pickup && drop ? route.data?.distanceKm : undefined;
  const tooFar = distanceKm !== undefined && distanceKm > 1500;
  const tooClose = distanceKm !== undefined && distanceKm < 0.1;

  const fareFor = (id: VehicleType) => {
    const row = pricing.find((p) => p.vehicle_type === id);
    return row && distanceKm !== undefined ? estimateFare(row, distanceKm) : undefined;
  };
  const selectedFare = fareFor(vehicle);
  const selectedName = VEHICLES.find((v) => v.id === vehicle)?.name ?? "ride";

  const book = useMutation({
    mutationFn: async () => {
      if (!pickup || !drop || distanceKm === undefined) throw new Error("Choose pickup and drop locations");
      if (!agreed) throw new Error("Please agree to the Terms & Safety Rules first");
      const terms = await supabase.rpc("accept_customer_terms");
      if (terms.error) throw terms.error;
      const { error } = await supabase.rpc("request_ride", {
        _mode: mode,
        _vehicle: vehicle,
        _pickup_address: pickup.label,
        _pickup_lat: pickup.lat,
        _pickup_lng: pickup.lng,
        _drop_address: drop.label,
        _drop_lat: drop.lat,
        _drop_lng: drop.lng,
        _distance_km: distanceKm,
        _currency: currency,
        _women_only: womenOnly,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      window.sessionStorage.removeItem(DRAFT_KEY);
      setPickup(null);
      setDrop(null);
      toast.success(womenOnly ? "Ride requested. Finding a verified female driver near you." : "Ride requested. Finding the nearest verified driver.");
      setWomenOnly(false);
      await queryClient.invalidateQueries({ queryKey: ["latest-ride"] });
      await queryClient.invalidateQueries({ queryKey: ["my-rides"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const ready = Boolean(pickup && drop && selectedFare !== undefined && !tooFar && !tooClose);

  return (
    <div className="grid gap-8">
      <div>
        <h2 className="text-2xl font-extrabold sm:text-3xl">Where are you going?</h2>
        <p className="mt-1 text-sm text-muted-foreground">Pick a trip type, set your route, choose a ride and tap Book.</p>
        <div role="radiogroup" aria-label="Service mode" className="mt-4 grid gap-3 sm:grid-cols-3">
          {MODES.map(({ id, name, blurb, icon: Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setMode(id)}
                className={`group grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border p-4 text-left transition-all sm:grid-cols-1 ${
                  active ? "border-transparent bg-night-gradient text-night-foreground shadow-card" : "bg-card hover:border-primary hover:shadow-card"
                }`}
              >
                <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${active ? "bg-sunrise text-primary-foreground" : "bg-accent text-accent-foreground"}`}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-base font-bold">{name}</span>
                  <span className={`mt-0.5 block text-sm ${active ? "text-night-foreground/75" : "text-muted-foreground"}`}>{blurb}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="grid content-start gap-3 rounded-3xl border bg-card p-4 shadow-card sm:p-5">
          <PlaceInput label="Pickup" placeholder="Village, street or landmark" value={pickup} onChange={setPickup} tone="pickup" allowCurrentLocation />
          <div className="-my-1 flex justify-center">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="rounded-full"
              aria-label="Swap pickup and drop"
              disabled={!pickup && !drop}
              onClick={() => {
                setPickup(drop);
                setDrop(pickup);
              }}
            >
              <ArrowDownUp />
            </Button>
          </div>
          <PlaceInput label="Drop" placeholder="Town, city, station or airport" value={drop} onChange={setDrop} tone="drop" />
          {pickup && drop && (
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-secondary px-3 py-2.5 text-sm font-medium">
              {route.isPending ? (
                <span className="inline-flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Measuring distance…
                </span>
              ) : route.data ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <RouteIcon className="size-4 text-primary" aria-hidden="true" /> {route.data.distanceKm} km
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-4 text-primary" aria-hidden="true" /> about {route.data.minutes} min
                  </span>
                  {route.data.estimated && <span className="text-xs text-muted-foreground">approximate distance</span>}
                </>
              ) : (
                <span className="text-destructive">Could not measure this route. Try another place.</span>
              )}
            </div>
          )}
          {tooFar && <p className="text-sm text-destructive">That trip is over 1,500 km. Choose a closer drop.</p>}
          {tooClose && <p className="text-sm text-destructive">Pickup and drop are the same place.</p>}
        </div>
        <MapView className="h-56 lg:h-full lg:min-h-72" pickup={pickup} drop={drop} path={pickup && drop ? (route.data?.path ?? null) : null} />
      </div>

      <div>
        <h3 className="text-xl font-bold">Choose your ride</h3>
        <div role="radiogroup" aria-label="Vehicle" className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {VEHICLES.map(({ id, name, seats, blurb, icon: Icon }) => {
            const active = vehicle === id;
            const fare = fareFor(id);
            const row = pricing.find((p) => p.vehicle_type === id);
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setVehicle(id)}
                className={`relative rounded-2xl border-2 bg-card p-4 text-left transition-all ${
                  active ? "border-primary shadow-glow" : "border-transparent ring-1 ring-border hover:ring-primary"
                }`}
              >
                <span className={`flex size-11 items-center justify-center rounded-xl ${active ? "bg-sunrise text-primary-foreground" : "bg-secondary"}`}>
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <span className="mt-3 block font-display text-base font-bold">{name}</span>
                <span className="block text-xs text-muted-foreground">
                  {seats} · {blurb}
                </span>
                <span className="mt-2 block font-display text-xl font-extrabold">
                  {fare !== undefined ? money(fare) : row ? `${money(row.per_km)}/km` : "—"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <label
        htmlFor="she-ride-toggle"
        aria-label="Women Driver Only (For Female Passengers)"
        className={`grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-3xl border-2 border-she p-4 shadow-card transition-colors sm:p-5 ${
          womenOnly ? "bg-she-gradient text-she-foreground" : "bg-card"
        }`}
      >
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${womenOnly ? "bg-she-foreground/20" : "bg-she-gradient text-she-foreground"}`}>
          <ShieldCheck className="size-6" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block font-display text-base font-extrabold sm:text-lg">Women Driver Only (For Female Passengers)</span>
          <span className={`block text-sm ${womenOnly ? "text-she-foreground/85" : "text-muted-foreground"}`}>
            {womenOnly ? "She-Ride is on: only a Verified Female Driver can take this ride." : "She-Ride: get matched only with a Verified Female Driver."}
          </span>
        </span>
        <Switch id="she-ride-toggle" checked={womenOnly} onCheckedChange={setWomenOnly} className="scale-125 data-[state=checked]:bg-night data-[state=unchecked]:bg-she/30" />
      </label>

      <div className="sticky bottom-24 z-20 rounded-3xl bg-night p-4 text-night-foreground shadow-card sm:static">
        {user && (
          <label className="mb-3 grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-start gap-2.5 text-sm">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-5 accent-primary" />
            <span>I agree to Terms &amp; Safety Rules: helmet or seatbelt on every ride, share the OTP only with my driver, and pay the full fare.</span>
          </label>
        )}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-night-foreground/60">Fare estimate</p>
            <p className="truncate font-display text-2xl font-extrabold">
              {selectedFare !== undefined && !tooFar ? money(selectedFare) : "Set your route"}
            </p>
            <p className="inline-flex items-center gap-1 text-xs text-night-foreground/60">
              <Wallet className="size-3.5" aria-hidden="true" /> Pay your driver at the end of the ride
            </p>
          </div>
          {user ? (
            <Button
              disabled={!ready || !agreed || book.isPending}
              onClick={() => book.mutate()}
              className="h-13 rounded-full bg-sunrise px-6 py-3.5 text-base font-bold text-primary-foreground shadow-glow hover:opacity-90"
            >
              {book.isPending ? "Booking…" : `Book ${selectedName}`}
            </Button>
          ) : (
            <Button asChild className="h-13 rounded-full bg-sunrise px-6 py-3.5 text-base font-bold text-primary-foreground shadow-glow hover:opacity-90">
              <Link to="/auth" search={{ next: "/" }}>
                Sign in to book
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
