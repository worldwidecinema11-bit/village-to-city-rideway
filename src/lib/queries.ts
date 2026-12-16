import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { parseRates } from "./fare";

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("app_settings").select("commission_percent, rates").single();
    if (error) throw error;
    return { commissionPercent: Number(data.commission_percent), rates: parseRates(data.rates) };
  },
  staleTime: 60_000,
});

export const pricingQuery = queryOptions({
  queryKey: ["pricing"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("vehicle_pricing")
      .select("vehicle_type, base_fare, per_km, min_fare")
      .order("per_km");
    if (error) throw error;
    return data;
  },
  staleTime: 60_000,
});

/** The signed-in customer's most recent ride (active, or just finished). */
export const latestRideQuery = (userId: string) =>
  queryOptions({
    queryKey: ["latest-ride", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rides")
        .select("*")
        .eq("customer_id", userId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const driverQuery = (userId: string) =>
  queryOptions({
    queryKey: ["driver", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("drivers").select("*").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const driverDocsQuery = (driverId: string) =>
  queryOptions({
    queryKey: ["driver-docs", driverId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("driver_documents")
        .select("doc_type, file_path, created_at")
        .eq("driver_id", driverId);
      if (error) throw error;
      return data;
    },
  });

export async function signedDocUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from("driver-docs").createSignedUrl(path, 600);
  if (error) throw error;
  return data.signedUrl;
}
