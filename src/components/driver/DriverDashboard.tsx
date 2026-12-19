import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight, MapPinOff, Wallet } from "lucide-react";
import { toast } from "sonner";

import { SheBadge } from "@/components/SheBadge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useCurrency } from "@/hooks/use-currency";
import { useDriverBroadcast } from "@/hooks/use-driver-broadcast";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage, modeName, type Driver } from "@/lib/catalog";
import { settingsQuery } from "@/lib/queries";
import { DriverRide } from "./DriverRide";

export function DriverDashboard({ driver }: { driver: Driver }) {
  const { money } = useCurrency();
  const queryClient = useQueryClient();
  const settings = useQuery(settingsQuery);
  const commissionPercent = settings.data?.commissionPercent ?? 15;
  const balance = driver.wallet_balance;

  const ride = useQuery({
    queryKey: ["driver-ride", driver.user_id],
    refetchInterval: 5000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rides")
        .select("*")
        .eq("driver_id", driver.user_id)
        .or("status.in.(accepted,in_progress),and(status.eq.completed,payment_status.eq.unpaid)")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const requests = useQuery({
    queryKey: ["open-requests", driver.user_id],
    enabled: driver.is_online && ride.isSuccess && !ride.data,
    refetchInterval: 6000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_open_requests");
      if (error) throw error;
      return data;
    },
  });

  const history = useQuery({
    queryKey: ["wallet-tx", driver.user_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wallet_transactions")
        .select("id, amount, kind, note, balance_after, created_at")
        .eq("driver_id", driver.user_id)
        .order("created_at", { ascending: false })
        .limit(15);
      if (error) throw error;
      return data;
    },
  });

  const liveRide = ride.data?.status === "accepted" || ride.data?.status === "in_progress";
  const locationBlocked = useDriverBroadcast(driver.is_online || liveRide);

  const womenOnly = useMutation({
    mutationFn: async (on: boolean) => {
      const { error } = await supabase.rpc("set_driver_women_only", { _on: on });
      if (error) throw error;
      return on;
    },
    onSuccess: async (on) => {
      toast.success(on ? "You will now receive rides from women passengers only." : "You will now receive rides from all passengers.");
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["driver"] }), queryClient.invalidateQueries({ queryKey: ["open-requests"] })]);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const toggle = useMutation({
    mutationFn: async (online: boolean) => {
      const { error } = await supabase.rpc("set_driver_online", { _online: online });
      if (error) throw error;
      return online;
    },
    onSuccess: async (online) => {
      toast.success(online ? "You are online. Ride requests will appear here." : "You are offline.");
      await queryClient.invalidateQueries({ queryKey: ["driver"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const accept = useMutation({
    mutationFn: async (rideId: string) => {
      const { error } = await supabase.rpc("accept_ride", { _ride: rideId });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Ride accepted. Head to the pickup.");
      await queryClient.invalidateQueries({ queryKey: ["driver-ride"] });
    },
    onError: async (error) => {
      toast.error(errorMessage(error));
      await queryClient.invalidateQueries({ queryKey: ["open-requests"] });
    },
  });

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label
          htmlFor="online-toggle"
          aria-label={driver.is_online ? "Online. Switch off to stop receiving rides" : "Offline. Switch on to receive rides"}
          className={`grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-3xl p-5 shadow-card ${
            driver.is_online ? "bg-success text-success-foreground" : "border bg-card"
          }`}
        >
          <span>
            <span className="block font-display text-2xl font-extrabold">{driver.is_online ? "Online" : "Offline"}</span>
            <span className={`block text-sm ${driver.is_online ? "text-success-foreground/80" : "text-muted-foreground"}`}>
              {driver.is_online ? "Receiving ride requests" : "Switch on to receive rides"}
            </span>
          </span>
          <Switch
            id="online-toggle"
            checked={driver.is_online}
            disabled={toggle.isPending}
            onCheckedChange={(checked) => toggle.mutate(checked)}
            className="scale-125 data-[state=checked]:bg-night"
          />
        </label>
        <div className="rounded-3xl bg-night-gradient p-5 text-night-foreground shadow-card">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-night-foreground/60">
            <Wallet className="size-4" aria-hidden="true" /> Prepaid wallet
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold text-primary-glow">{money(balance)}</p>
          <p className="mt-1 text-xs text-night-foreground/60">
            {balance <= 0
              ? "Your wallet is empty. Ask the admin for a recharge to go online."
              : `${commissionPercent}% commission is deducted here after each paid ride.`}
          </p>
        </div>
      </div>

      {locationBlocked && (
        <p role="alert" className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 rounded-2xl bg-destructive/10 p-4 text-sm font-medium text-destructive">
          <MapPinOff className="size-5" aria-hidden="true" />
          Location is switched off. Allow location for this site so customers can see how far away you are and you get the nearest rides.
        </p>
      )}

      {driver.gender === "female" && (
        <label
          htmlFor="women-only-toggle"
          aria-label="Accept Women Passengers Only"
          className={`grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-3xl border-2 border-she p-5 shadow-card ${
            driver.women_passengers_only ? "bg-she-gradient text-she-foreground" : "bg-card"
          }`}
        >
          <span>
            <span className="block font-display text-lg font-extrabold">Accept Women Passengers Only</span>
            <span className={`block text-sm ${driver.women_passengers_only ? "text-she-foreground/85" : "text-muted-foreground"}`}>
              {driver.women_passengers_only ? "On: only women passengers are matched to you." : "Optional, for your own safety. Switch on any time."}
            </span>
          </span>
          <Switch
            id="women-only-toggle"
            checked={driver.women_passengers_only}
            disabled={womenOnly.isPending}
            onCheckedChange={(checked) => womenOnly.mutate(checked)}
            className="scale-125 data-[state=checked]:bg-night"
          />
        </label>
      )}

      {ride.data ? (
        <DriverRide ride={ride.data} commissionPercent={commissionPercent} />
      ) : (
        <section className="rounded-3xl border bg-card p-5 shadow-card">
          <h2 className="text-xl font-bold">Ride requests near you</h2>
          {!driver.is_online && <p className="mt-2 text-sm text-muted-foreground">Go online to get the nearest ride requests within 60 km of you.</p>}
          {driver.is_online && requests.isPending && <div className="mt-3 h-20 animate-pulse rounded-2xl bg-muted" />}
          {driver.is_online && requests.data?.length === 0 && (
            <p className="mt-2 text-sm text-muted-foreground">No requests right now. Keep this screen open; the nearest ride is assigned to you automatically.</p>
          )}
          <ul className="mt-3 grid gap-3">
            {driver.is_online &&
              requests.data?.map((request) => (
                <li key={request.id} className="rounded-2xl bg-secondary p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wide text-primary">{modeName(request.service_mode)}</p>
                      {request.women_only && <SheBadge className="mt-1">Women Driver Only</SheBadge>}
                      <p className="mt-1 truncate text-sm font-semibold">{request.pickup_address}</p>
                      <p className="truncate text-sm text-muted-foreground">→ {request.drop_address}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {request.distance_km} km trip · pickup {request.pickup_distance_km} km from you
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-xl font-extrabold">{money(request.fare_base)}</p>
                      <p className="text-[11px] text-muted-foreground">−{money(request.commission_estimate)} commission</p>
                    </div>
                  </div>
                  <Button
                    disabled={accept.isPending}
                    onClick={() => accept.mutate(request.id)}
                    className="mt-3 h-11 w-full rounded-full bg-sunrise font-bold text-primary-foreground hover:opacity-90"
                  >
                    Accept ride
                  </Button>
                </li>
              ))}
          </ul>
        </section>
      )}

      <section className="rounded-3xl border bg-card p-5 shadow-card">
        <h2 className="text-xl font-bold">Wallet history</h2>
        {history.data?.length === 0 && <p className="mt-2 text-sm text-muted-foreground">No wallet activity yet.</p>}
        <ul className="mt-3 divide-y">
          {history.data?.map((tx) => {
            const amount = tx.amount;
            return (
              <li key={tx.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                <span className={`flex size-9 items-center justify-center rounded-full ${amount >= 0 ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive"}`}>
                  {amount >= 0 ? <ArrowDownLeft className="size-4" aria-hidden="true" /> : <ArrowUpRight className="size-4" aria-hidden="true" />}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{tx.kind === "recharge" ? "Wallet recharge" : "Ride commission"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {new Date(tx.created_at).toLocaleString()} {tx.note ? `· ${tx.note}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${amount >= 0 ? "text-success" : "text-destructive"}`}>
                    {amount >= 0 ? "+" : "−"}
                    {money(Math.abs(amount))}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Balance {money(tx.balance_after)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
