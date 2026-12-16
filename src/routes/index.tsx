import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { Suspense, useEffect, useState } from "react";

import { ActiveRide } from "@/components/customer/ActiveRide";
import { BookingPanel } from "@/components/customer/BookingPanel";
import { Hero } from "@/components/customer/Hero";
import { RideHistory } from "@/components/customer/RideHistory";
import { TrustSafety } from "@/components/customer/TrustSafety";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useCurrency } from "@/hooks/use-currency";
import { latestRideQuery, pricingQuery, settingsQuery } from "@/lib/queries";

const TITLE = "Village to City — Safe Bike & Cab Rides from Every Village to Every City";
const DESCRIPTION =
  "Book a bike taxi, mini cab, sedan or SUV from any small village or big city worldwide. Verified drivers, OTP ride start, live trip sharing and SOS.";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    await Promise.all([context.queryClient.ensureQueryData(pricingQuery), context.queryClient.ensureQueryData(settingsQuery)]);
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const SEEN_KEY = "vtc-seen-completed";

function Index() {
  const { user } = useAuth();
  const { money } = useCurrency();
  const [seen, setSeen] = useState<string | null>(null);
  useEffect(() => setSeen(window.localStorage.getItem(SEEN_KEY) ?? ""), []);

  const latest = useQuery({
    ...latestRideQuery(user?.id ?? ""),
    enabled: Boolean(user),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "requested" || status === "accepted" || status === "in_progress" ? 4000 : false;
    },
  });
  const ride = user ? latest.data : null;
  const active = ride && (ride.status === "requested" || ride.status === "accepted" || ride.status === "in_progress");
  const justCompleted = ride && ride.status === "completed" && seen !== null && seen !== ride.id;

  return (
    <main>
      {!active && <Hero />}
      <section id="book" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-8">
        {active && ride ? (
          <div className="mx-auto max-w-xl">
            <ActiveRide ride={ride} />
          </div>
        ) : (
          <>
            {justCompleted && ride && (
              <div className="mb-8 grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-3xl border border-success/40 bg-success/10 p-5">
                <CheckCircle2 className="size-7 text-success" aria-hidden="true" />
                <div>
                  <h2 className="text-xl font-extrabold">You have arrived</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Please pay <strong className="text-foreground">{money(Number(ride.fare_base))}</strong> to your driver. Thank you for riding with
                    Village to City.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3 rounded-full"
                    onClick={() => {
                      window.localStorage.setItem(SEEN_KEY, ride.id);
                      setSeen(ride.id);
                    }}
                  >
                    Done
                  </Button>
                </div>
              </div>
            )}
            <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-muted" />}>
              <BookingPanel />
            </Suspense>
          </>
        )}
      </section>
      {user && !active && <RideHistory userId={user.id} />}
      {!active && <TrustSafety />}
      <footer className="mx-auto max-w-5xl px-4 pb-6 text-center text-xs text-muted-foreground">
        Village to City · Safe bike &amp; cab rides from every small village to every big city.
      </footer>
    </main>
  );
}
