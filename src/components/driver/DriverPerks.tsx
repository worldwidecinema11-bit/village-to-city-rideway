import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Gauge, Star, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { useCurrency } from "@/hooks/use-currency";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage, type Driver } from "@/lib/catalog";
import { isTopPartner, SERVICE_RANGES } from "@/lib/driver-perks";

const num = z.coerce.number();
const todaySchema = z.object({ earnings: num, rides: num, rating: num, reviews: num });

/** Daily earnings meter, rating badge and the Service Range selector. */
export function DriverPerks({ driver }: { driver: Driver }) {
  const { money } = useCurrency();
  const queryClient = useQueryClient();

  const today = useQuery({
    queryKey: ["driver-today", driver.user_id],
    refetchInterval: 60_000,
    queryFn: async () => {
      const midnight = new Date();
      midnight.setHours(0, 0, 0, 0);
      const { data, error } = await supabase.rpc("driver_today", { _since: midnight.toISOString() });
      if (error) throw error;
      return todaySchema.parse(data);
    },
  });

  const range = useMutation({
    mutationFn: async (km: number | null) => {
      // The generated type marks the argument as a number; the database function also accepts null for Unlimited.
      const { error } = km === null ? await supabase.rpc("set_driver_range", {}) : await supabase.rpc("set_driver_range", { _km: km });
      if (error) throw error;
      return km;
    },
    onSuccess: async (km) => {
      toast.success(km === null ? "Service range set to Unlimited." : `You now get rides within ${km} km of you.`);
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["driver"] }), queryClient.invalidateQueries({ queryKey: ["open-requests"] })]);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const stats = today.data;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <section className="rounded-3xl bg-sunrise p-5 text-primary-foreground shadow-card">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest opacity-80">
          <TrendingUp className="size-4" aria-hidden="true" /> Daily earnings meter
        </p>
        <p className="mt-1 font-display text-3xl font-extrabold">{stats ? money(stats.earnings) : "…"}</p>
        <p className="mt-1 text-sm opacity-85">
          {stats ? `${stats.rides} paid ${stats.rides === 1 ? "ride" : "rides"} today, after commission` : "Adding up today's rides"}
        </p>
        {stats && stats.reviews > 0 && (
          <p className="mt-2 inline-flex items-center gap-1 text-sm font-semibold">
            <Star className="size-4 fill-current" aria-hidden="true" /> {stats.rating.toFixed(1)} from {stats.reviews} {stats.reviews === 1 ? "review" : "reviews"}
          </p>
        )}
        {stats && isTopPartner(stats.rating, stats.reviews) && (
          <p className="mt-2 inline-flex rounded-full bg-night px-3 py-1 text-xs font-bold text-night-foreground">⭐ Top Global Partner</p>
        )}
      </section>
      <fieldset className="rounded-3xl border bg-card p-5 shadow-card">
        <legend className="sr-only">Service range</legend>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-muted-foreground">
          <Gauge className="size-4" aria-hidden="true" /> Service range
        </p>
        <p className="mt-1 text-sm text-muted-foreground">How far from you a pickup can be.</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {SERVICE_RANGES.map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={driver.service_range_km === option.km}
              disabled={range.isPending}
              onClick={() => range.mutate(option.km)}
              className={`h-11 rounded-xl border-2 text-sm font-bold ${driver.service_range_km === option.km ? "border-primary bg-primary/10" : "border-border"}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
