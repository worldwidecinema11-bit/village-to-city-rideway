import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Navigation, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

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
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useCurrency } from "@/hooks/use-currency";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage, modeName, type Ride } from "@/lib/catalog";
import { commissionFor } from "@/lib/fare";

const directions = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

export function DriverRide({ ride, commissionPercent }: { ride: Ride; commissionPercent: number }) {
  const { money } = useCurrency();
  const queryClient = useQueryClient();
  const [otp, setOtp] = useState("");
  const [driverSafe, setDriverSafe] = useState(false);
  const [passengerSafe, setPassengerSafe] = useState(false);
  const bike = ride.vehicle_type === "bike";
  const fare = Number(ride.fare_base);
  const commission = commissionFor(fare, commissionPercent);

  // Send this phone's position while the ride is live, so the customer and shared-trip viewers can follow it.
  const lastSent = useRef(0);
  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    const watch = navigator.geolocation.watchPosition(
      (position) => {
        const now = Date.now();
        if (now - lastSent.current < 8000) return;
        lastSent.current = now;
        void supabase
          .rpc("update_ride_location", { _ride: ride.id, _lat: position.coords.latitude, _lng: position.coords.longitude })
          .then();
      },
      () => undefined,
      { enableHighAccuracy: true, maximumAge: 5000 },
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [ride.id]);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["driver-ride"] }),
      queryClient.invalidateQueries({ queryKey: ["driver"] }),
      queryClient.invalidateQueries({ queryKey: ["wallet-tx"] }),
      queryClient.invalidateQueries({ queryKey: ["open-requests"] }),
    ]);
  };

  const start = useMutation({
    mutationFn: async () => {
      const safety = await supabase.rpc("confirm_ride_safety", { _ride: ride.id, _driver_ok: driverSafe, _passenger_ok: passengerSafe });
      if (safety.error) throw safety.error;
      const { data, error } = await supabase.rpc("start_ride", { _ride: ride.id, _otp: otp });
      if (error) throw error;
      if (!data) throw new Error("Wrong code. Ask the customer to read it again");
    },
    onSuccess: async () => {
      toast.success("Code verified. Ride started.");
      await refresh();
    },
    onError: (error) => {
      setOtp("");
      toast.error(errorMessage(error));
    },
  });

  const complete = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("complete_ride", { _ride: ride.id });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Ride completed. Now collect the payment.");
      await refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const release = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("cancel_ride", { _ride: ride.id });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Ride released to other drivers.");
      await refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const paidCash = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("confirm_cash_payment", { _ride: ride.id });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success(`Payment confirmed. ${money(commission)} commission was deducted from your wallet.`);
      await refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const accepted = ride.status === "accepted";
  const awaitingPayment = ride.status === "completed";

  return (
    <section className="rounded-3xl bg-night-gradient p-5 text-night-foreground shadow-card">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-primary-glow">{accepted ? "Go to pickup" : awaitingPayment ? "Collect payment" : "Trip in progress"}</p>
          <h2 className="mt-1 flex items-center gap-2 text-xl font-extrabold">
            <UserRound className="size-5 shrink-0" aria-hidden="true" />
            <span className="truncate">{ride.customer_name || "Customer"}</span>
          </h2>
          <p className="text-sm text-night-foreground/70">
            {modeName(ride.service_mode)} · {Number(ride.distance_km)} km
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-night-foreground/50">Collect</p>
          <p className="font-display text-2xl font-extrabold text-primary-glow">{money(fare)}</p>
        </div>
      </div>

      <dl className="mt-4 grid gap-2 rounded-2xl bg-night/60 p-3 text-sm">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5">
          <dt className="size-2.5 rounded-full bg-success" aria-label="Pickup" />
          <dd>{ride.pickup_address}</dd>
        </div>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5">
          <dt className="size-2.5 rounded-full bg-destructive" aria-label="Drop" />
          <dd>{ride.drop_address}</dd>
        </div>
      </dl>

      <Button asChild variant="outline" className="mt-3 h-11 w-full rounded-full border-night-foreground/30 bg-transparent font-semibold text-night-foreground hover:bg-night-foreground/10 hover:text-night-foreground">
        <a
          href={accepted ? directions(ride.pickup_lat, ride.pickup_lng) : directions(ride.drop_lat, ride.drop_lng)}
          target="_blank"
          rel="noreferrer"
        >
          <Navigation /> Navigate to {accepted ? "pickup" : "drop"}
        </a>
      </Button>

      {accepted ? (
        <div className="mt-5">
          <fieldset className="mb-5 grid gap-2 rounded-2xl bg-night/60 p-3 text-sm">
            <legend className="sr-only">Safety checklist</legend>
            <p className="font-semibold">Safety first: tick both before you start</p>
            <label className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5">
              <input type="checkbox" checked={driverSafe} onChange={(e) => setDriverSafe(e.target.checked)} className="size-5 accent-primary" />
              <span>{bike ? "I am wearing my helmet" : "I am wearing my seatbelt"}</span>
            </label>
            <label className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5">
              <input type="checkbox" checked={passengerSafe} onChange={(e) => setPassengerSafe(e.target.checked)} className="size-5 accent-primary" />
              <span>{bike ? "My passenger is wearing the second helmet" : "All passengers are wearing seatbelts"}</span>
            </label>
          </fieldset>
          <p className="text-center text-sm font-semibold">Enter the customer's 4-digit ride start OTP</p>
          <div className="mt-3 flex justify-center">
            <InputOTP maxLength={4} value={otp} onChange={(value) => setOtp(value.replace(/\D/g, ""))} inputMode="numeric" aria-label="Ride start OTP">
              <InputOTPGroup className="gap-2">
                {[0, 1, 2, 3].map((index) => (
                  <InputOTPSlot key={index} index={index} className="h-14 w-12 rounded-xl border border-night-foreground/30 bg-night text-2xl font-extrabold text-primary-glow first:rounded-l-xl last:rounded-r-xl" />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <Button
            disabled={!driverSafe || !passengerSafe || otp.length !== 4 || start.isPending}
            onClick={() => start.mutate()}
            className="mt-4 h-12 w-full rounded-full bg-sunrise text-base font-bold text-primary-foreground shadow-glow hover:opacity-90"
          >
            {start.isPending ? "Checking…" : "Start ride"}
          </Button>
          <Button
            variant="ghost"
            disabled={release.isPending}
            onClick={() => release.mutate()}
            className="mt-1 h-10 w-full rounded-full text-night-foreground/60 hover:bg-night-foreground/10 hover:text-night-foreground"
          >
            I can't take this ride
          </Button>
        </div>
      ) : awaitingPayment ? (
        <div className="mt-5">
          <p className="text-center text-sm text-night-foreground/80">
            Collect {money(fare)} in cash. {money(commission)} commission then comes out of your wallet and you keep {money(fare - commission)}.
          </p>
          <Button
            disabled={paidCash.isPending}
            onClick={() => paidCash.mutate()}
            className="mt-3 h-12 w-full rounded-full bg-sunrise text-base font-bold text-primary-foreground shadow-glow hover:opacity-90"
          >
            {paidCash.isPending ? "Confirming…" : "Customer paid in cash"}
          </Button>
        </div>
      ) : (
        <div className="mt-5">
          <p className="text-center text-xs text-night-foreground/60">
            {commissionPercent}% commission ({money(commission)}) comes out of your wallet when the payment is confirmed. You keep{" "}
            {money(fare - commission)}.
          </p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button disabled={complete.isPending} className="mt-3 h-12 w-full rounded-full bg-sunrise text-base font-bold text-primary-foreground shadow-glow hover:opacity-90">
                {complete.isPending ? "Completing…" : "Complete ride"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Complete this ride?</AlertDialogTitle>
                <AlertDialogDescription>
                  Confirm you reached the drop and collected {money(fare)} from the customer.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Not yet</AlertDialogCancel>
                <AlertDialogAction onClick={() => complete.mutate()}>Complete ride</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
      <div className="mt-4 flex justify-center">
        <SosButton rideId={ride.id} compact />
      </div>
    </section>
  );
}
