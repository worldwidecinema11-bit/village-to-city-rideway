import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { z } from "zod";

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { useCurrency } from "@/hooks/use-currency";
import { supabase } from "@/integrations/supabase/client";
import { modeName, vehicleName } from "@/lib/catalog";
import { convert } from "@/lib/fare";

const num = z.coerce.number();
const statsSchema = z.object({
  rides_completed: num,
  rides_active: num,
  rides_cancelled: num,
  gross_fares: num,
  commission_revenue: num,
  village_revenue: num,
  city_revenue: num,
  daily: z.array(z.object({ day: z.string(), rides: num, commission: num })),
  drivers_total: num,
  drivers_pending: num,
  drivers_approved: num,
  drivers_online: num,
  wallet_total: num,
  sos_open: num,
  drivers_female_verified: num,
  women_rides_completed: num,
  women_rides_active: num,
});

const chartConfig = { commission: { label: "Commission", color: "var(--chart-1)" } } satisfies ChartConfig;
const STATUS = { requested: "Requested", accepted: "Driver assigned", in_progress: "On trip", completed: "Completed", cancelled: "Cancelled" };

function Stat({ label, value, hint, tone = "card" }: { label: string; value: string; hint?: string; tone?: "card" | "night" | "sun" | "she" }) {
  const toneClass =
    tone === "night" ? "bg-night-gradient text-night-foreground" : tone === "sun" ? "bg-sunrise text-primary-foreground" : tone === "she" ? "bg-she-gradient text-she-foreground" : "border bg-card";
  return (
    <div className={`rounded-2xl p-4 shadow-card ${toneClass}`}>
      <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{label}</p>
      <p className="mt-1 truncate font-display text-2xl font-extrabold">{value}</p>
      {hint && <p className="mt-0.5 text-xs opacity-70">{hint}</p>}
    </div>
  );
}

export function AdminOverview() {
  const { money, currency, rates } = useCurrency();
  const stats = useQuery({
    queryKey: ["admin-stats"],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_stats");
      if (error) throw error;
      return statsSchema.parse(data);
    },
  });
  const recent = useQuery({
    queryKey: ["admin-recent-rides"],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rides")
        .select("id, pickup_address, drop_address, service_mode, vehicle_type, fare_base, commission_amount, status, created_at")
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });

  if (stats.isPending) return <div className="h-72 animate-pulse rounded-3xl bg-muted" />;
  if (stats.isError) return <p className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">Could not load the dashboard. Try again shortly.</p>;
  const s = stats.data;
  const chart = s.daily.map((d) => ({
    day: new Date(`${d.day}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" }),
    commission: convert(d.commission, currency, rates),
  }));

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="col-span-2">
          <Stat tone="night" label="Total revenue (commission)" value={money(s.commission_revenue)} hint={`From ${money(s.gross_fares)} in completed fares`} />
        </div>
        <Stat tone="sun" label="Village revenue" value={money(s.village_revenue)} hint="Local + village-to-city" />
        <Stat label="City revenue" value={money(s.city_revenue)} hint="Big city metro rides" />
        <div className="col-span-2">
          <Stat
            tone="she"
            label="Women Safety Rides"
            value={String(s.women_rides_completed)}
            hint={`Completed She-Rides · ${s.women_rides_active} live now · ${s.drivers_female_verified} verified female drivers`}
          />
        </div>
        <Stat label="Completed rides" value={String(s.rides_completed)} hint={`${s.rides_cancelled} cancelled`} />
        <Stat label="Live rides" value={String(s.rides_active)} />
        <Stat label="Drivers approved" value={`${s.drivers_approved} / ${s.drivers_total}`} hint={`${s.drivers_online} online now`} />
        <Stat label="Awaiting approval" value={String(s.drivers_pending)} />
        <Stat label="Driver wallets total" value={money(s.wallet_total)} />
        <Stat label="Open SOS alerts" value={String(s.sos_open)} />
      </div>

      <section className="rounded-3xl border bg-card p-5 shadow-card">
        <h2 className="text-lg font-bold">Commission, last 14 days</h2>
        <ChartContainer config={chartConfig} className="mt-3 h-56 w-full">
          <BarChart data={chart} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="commission" fill="var(--color-commission)" radius={6} />
          </BarChart>
        </ChartContainer>
      </section>

      <section className="rounded-3xl border bg-card p-5 shadow-card">
        <h2 className="text-lg font-bold">Latest rides</h2>
        {recent.data?.length === 0 && <p className="mt-2 text-sm text-muted-foreground">No rides yet.</p>}
        <ul className="mt-2 divide-y">
          {recent.data?.map((ride) => (
            <li key={ride.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {ride.pickup_address} → {ride.drop_address}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {modeName(ride.service_mode)} · {vehicleName(ride.vehicle_type)} · {STATUS[ride.status]} · {new Date(ride.created_at).toLocaleString()}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold">{money(ride.fare_base)}</p>
                {ride.commission_amount !== null && <p className="text-[11px] text-success">+{money(ride.commission_amount)}</p>}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
