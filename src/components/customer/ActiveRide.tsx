import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Phone, Share2, UserRound, X } from "lucide-react";
import { toast } from "sonner";

import { RideTracker } from "@/components/RideTracker";
import { SheBadge } from "@/components/SheBadge";
import { SosButton } from "@/components/SosButton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useCurrency } from "@/hooks/use-currency";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage, modeName, vehicleName, type Ride } from "@/lib/catalog";
import { signedDocUrl } from "@/lib/queries";

const STEPS = ["Finding driver", "Driver on the way", "On trip"];

export function ActiveRide({ ride }: { ride: Ride }) {
  const { money } = useCurrency();
  const queryClient = useQueryClient();
  const step = ride.status === "requested" ? 0 : ride.status === "accepted" ? 1 : 2;

  const otp = useQuery({
    queryKey: ["ride-otp", ride.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("ride_otps").select("otp").eq("ride_id", ride.id).maybeSingle();
      if (error) throw error;
      return data?.otp ?? null;
    },
    staleTime: Infinity,
  });

  const driver = useQuery({
    queryKey: ["ride-driver", ride.id, ride.driver_id],
    enabled: Boolean(ride.driver_id),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_ride_driver", { _ride: ride.id });
      if (error) throw error;
      return data[0] ?? null;
    },
  });
  const selfiePath = driver.data?.selfie_path;
  const photo = useQuery({
    queryKey: ["driver-photo", selfiePath],
    enabled: Boolean(selfiePath),
    queryFn: () => signedDocUrl(selfiePath ?? ""),
    staleTime: 5 * 60_000,
    retry: false,
  });

  const cancel = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("cancel_ride", { _ride: ride.id });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Ride cancelled.");
      await queryClient.invalidateQueries({ queryKey: ["latest-ride"] });
      await queryClient.invalidateQueries({ queryKey: ["my-rides"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const share = async () => {
    const url = `${window.location.origin}/trip/${ride.share_token}`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: "Follow my Village to City ride", text: "Follow my ride live:", url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Trip link copied. Send it to family or friends.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Could not share the trip link.");
    }
  };

  return (
    <div className="grid gap-4">
      <div className="rounded-3xl bg-night-gradient p-5 text-night-foreground shadow-card">
        <ol className="grid grid-cols-3 gap-2" aria-label="Ride progress">
          {STEPS.map((label, index) => (
            <li key={label} aria-current={index === step ? "step" : undefined}>
              <span className={`block h-1.5 rounded-full ${index <= step ? "bg-sunrise" : "bg-night-foreground/20"}`} />
              <span className={`mt-1.5 block text-xs font-semibold ${index === step ? "text-primary-glow" : "text-night-foreground/50"}`}>{label}</span>
            </li>
          ))}
        </ol>

        {ride.status === "requested" && (
          <div className="mt-5 flex items-center gap-4">
            <span className="relative flex size-12 shrink-0 items-center justify-center">
              <span className="absolute inset-0 animate-radar rounded-full bg-primary/50" />
              <span className="relative size-4 rounded-full bg-primary-glow" />
            </span>
            <div>
              <h2 className="text-xl font-extrabold">{ride.women_only ? "Finding a verified female driver…" : "Finding the nearest driver…"}</h2>
              <p className="text-sm text-night-foreground/70">
                {ride.women_only
                  ? `Only Verified Female ${vehicleName(ride.vehicle_type)} drivers can take this ride.`
                  : `The nearest online ${vehicleName(ride.vehicle_type)} driver is assigned automatically.`}
              </p>
              {ride.women_only && <SheBadge className="mt-2">Women Driver Only</SheBadge>}
            </div>
          </div>
        )}

        {ride.status !== "requested" && (
          <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
            {photo.data ? (
              <img src={photo.data} alt={`Driver ${driver.data?.full_name ?? ""}`} className="size-16 rounded-2xl object-cover ring-2 ring-primary-glow" />
            ) : (
              <span className="flex size-16 items-center justify-center rounded-2xl bg-night-foreground/10">
                <UserRound className="size-7" aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-[11px] font-bold text-success-foreground">
                <BadgeCheck className="size-3.5" aria-hidden="true" /> Verified Driver
              </span>
              {driver.data?.verified_female && <SheBadge className="ml-1.5">{ride.women_only ? "Female Driver Assigned" : "Verified Female Driver"}</SheBadge>}
              <p className="mt-1 truncate font-display text-lg font-bold">{driver.data?.full_name ?? "Your driver"}</p>
              <p className="truncate text-sm text-night-foreground/70">
                {vehicleName(ride.vehicle_type)}
                {driver.data?.vehicle_model ? ` · ${driver.data.vehicle_model}` : ""}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-night-foreground/50">Plate</p>
              <p className="rounded-lg bg-night-foreground px-2 py-1 font-mono text-sm font-bold text-night">{driver.data?.vehicle_plate ?? "…"}</p>
            </div>
          </div>
        )}

        {ride.status === "accepted" && (
          <div className="mt-5 rounded-2xl bg-night/60 p-4 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-night-foreground/60">Ride start OTP</p>
            <div className="mt-3 flex justify-center gap-2.5" aria-label={`Ride start code ${otp.data ?? ""}`}>
              {(otp.data ?? "····").split("").map((digit, index) => (
                <span
                  key={index}
                  className="flex h-14 w-12 animate-otp-glow items-center justify-center rounded-xl bg-night font-display text-3xl font-extrabold text-primary-glow"
                >
                  {digit}
                </span>
              ))}
            </div>
            <p className="mt-3 text-sm text-night-foreground/70">Tell this code to your driver only after you check the plate.</p>
          </div>
        )}

        {ride.status === "in_progress" && (
          <p className="mt-4 rounded-2xl bg-night/60 p-3 text-sm text-night-foreground/80">
            You are on your way. Pay <strong className="text-primary-glow">{money(ride.fare_base)}</strong> to your driver when you arrive.
          </p>
        )}
      </div>

      <RideTracker ride={ride} mapClassName="h-64" />

      <div className="rounded-3xl border bg-card p-4 shadow-card">
        <dl className="grid gap-2 text-sm">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5">
            <dt className="size-2.5 rounded-full bg-success" aria-label="Pickup" />
            <dd className="truncate">{ride.pickup_address}</dd>
          </div>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5">
            <dt className="size-2.5 rounded-full bg-destructive" aria-label="Drop" />
            <dd className="truncate">{ride.drop_address}</dd>
          </div>
        </dl>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-2 border-t pt-3">
          <p className="text-sm text-muted-foreground">
            {modeName(ride.service_mode)} · {ride.distance_km} km
          </p>
          <p className="font-display text-2xl font-extrabold">{money(ride.fare_base)}</p>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <Button variant="outline" className="h-12 rounded-full font-semibold" onClick={() => void share()}>
          <Share2 /> Share live trip
        </Button>
        {driver.data?.phone && ride.status !== "requested" && (
          <Button asChild variant="outline" className="h-12 rounded-full font-semibold">
            <a href={`tel:${driver.data.phone.replace(/[^+\d]/g, "")}`}>
              <Phone /> Call driver
            </a>
          </Button>
        )}
      </div>
      <SosButton rideId={ride.id} />
      {ride.status !== "in_progress" && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" className="h-11 rounded-full text-muted-foreground" disabled={cancel.isPending}>
              <X /> Cancel ride
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel this ride?</AlertDialogTitle>
              <AlertDialogDescription>Your request will be withdrawn and no driver will come.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep ride</AlertDialogCancel>
              <AlertDialogAction onClick={() => cancel.mutate()}>Cancel ride</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
