import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { LatLng } from "@/lib/fare";
import { routeBetween } from "@/lib/geo";

// About 100 m: a new road route is fetched only when a point has really moved.
const snap = (value: number) => Math.round(value * 1000) / 1000;

/** Road distance, time and path between two live points, refreshed as either one moves. */
export function useLiveLeg(from: LatLng | null, to: LatLng | null) {
  return useQuery({
    queryKey: ["live-leg", from ? snap(from.lat) : null, from ? snap(from.lng) : null, to ? snap(to.lat) : null, to ? snap(to.lng) : null],
    enabled: Boolean(from && to),
    queryFn: async ({ signal }) => {
      if (!from || !to) throw new Error("No route to measure");
      const route = await routeBetween(from, to, signal);
      return { ...route, arrivalAt: Date.now() + route.minutes * 60_000 };
    },
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    retry: false,
  });
}
