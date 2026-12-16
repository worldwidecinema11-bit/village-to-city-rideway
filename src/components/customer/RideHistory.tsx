import { useQuery } from "@tanstack/react-query";

import { useCurrency } from "@/hooks/use-currency";
import { supabase } from "@/integrations/supabase/client";
import { vehicleName } from "@/lib/catalog";

const LABEL = { requested: "Requested", accepted: "Driver assigned", in_progress: "On trip", completed: "Completed", cancelled: "Cancelled" };

export function RideHistory({ userId }: { userId: string }) {
  const { money } = useCurrency();
  const rides = useQuery({
    queryKey: ["my-rides", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rides")
        .select("id, pickup_address, drop_address, vehicle_type, fare_base, status, created_at")
        .eq("customer_id", userId)
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      return data;
    },
  });
  if (!rides.data || rides.data.length === 0) return null;

  return (
    <section className="mx-auto max-w-5xl px-4 pb-4">
      <h2 className="text-xl font-bold">Your recent rides</h2>
      <ul className="mt-3 grid gap-2">
        {rides.data.map((ride) => (
          <li key={ride.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {ride.pickup_address} → {ride.drop_address}
              </p>
              <p className="text-xs text-muted-foreground">
                {vehicleName(ride.vehicle_type)} · {new Date(ride.created_at).toLocaleDateString()} · {LABEL[ride.status]}
              </p>
            </div>
            <p className="font-display text-base font-bold">{money(Number(ride.fare_base))}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
