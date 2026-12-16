import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, Siren } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage } from "@/lib/catalog";

export function AdminSafety() {
  const queryClient = useQueryClient();
  const alerts = useQuery({
    queryKey: ["admin-sos"],
    refetchInterval: 10_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sos_alerts")
        .select("id, raised_by, lat, lng, resolved, created_at, rides(pickup_address, drop_address, customer_name)")
        .order("resolved")
        .order("created_at", { ascending: false })
        .limit(40);
      if (error) throw error;
      return data;
    },
  });

  const resolve = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("sos_alerts").update({ resolved: true }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Alert marked as resolved.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-sos"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-stats"] }),
      ]);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  if (alerts.isPending) return <div className="h-40 animate-pulse rounded-3xl bg-muted" />;
  if (alerts.isError) return <p className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">Could not load SOS alerts.</p>;
  if (alerts.data.length === 0) {
    return <p className="rounded-3xl border border-dashed p-8 text-center text-sm text-muted-foreground">No SOS alerts. Everyone is safe.</p>;
  }

  return (
    <ul className="grid gap-3">
      {alerts.data.map((alert) => (
        <li key={alert.id} className={`rounded-3xl border p-4 ${alert.resolved ? "bg-card" : "border-destructive/50 bg-destructive/5"}`}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 text-sm font-bold">
                <Siren className={`size-4 ${alert.resolved ? "text-muted-foreground" : "text-destructive"}`} aria-hidden="true" />
                SOS from {alert.raised_by}
                {alert.rides?.customer_name ? ` · ${alert.rides.customer_name}` : ""}
              </p>
              <p className="text-xs text-muted-foreground">{new Date(alert.created_at).toLocaleString()}</p>
              {alert.rides && (
                <p className="mt-1 truncate text-sm">
                  {alert.rides.pickup_address} → {alert.rides.drop_address}
                </p>
              )}
              {alert.lat !== null && alert.lng !== null && (
                <a
                  href={`https://www.google.com/maps?q=${alert.lat},${alert.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-accent-foreground hover:underline"
                >
                  <MapPin className="size-4" aria-hidden="true" /> Open location on map
                </a>
              )}
            </div>
            {alert.resolved ? (
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold">Resolved</span>
            ) : (
              <Button size="sm" className="rounded-full" disabled={resolve.isPending} onClick={() => resolve.mutate(alert.id)}>
                Mark resolved
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
