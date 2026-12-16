import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Bike, FileCheck2, PencilLine, Wallet } from "lucide-react";
import { useState } from "react";

import { DriverDashboard } from "@/components/driver/DriverDashboard";
import { DriverDocs } from "@/components/driver/DriverDocs";
import { DriverSignupForm } from "@/components/driver/DriverSignupForm";
import { SignInCard } from "@/components/SignInCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { vehicleName } from "@/lib/catalog";
import { driverQuery } from "@/lib/queries";

const TITLE = "Drive with Village to City — Earn with your Bike or Cab";
const DESCRIPTION =
  "Rural and urban drivers: sign up in minutes, upload your documents, get approved and start earning with your bike taxi or cab.";

export const Route = createFileRoute("/driver")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DriverPage,
});

const STEPS = [
  { icon: PencilLine, title: "Sign up", text: "Tell us about you and your bike or cab." },
  { icon: FileCheck2, title: "Upload documents", text: "ID, licence, RC, insurance and a selfie." },
  { icon: Wallet, title: "Go online and earn", text: "Keep your prepaid wallet topped up and accept rides." },
];

function DriverPage() {
  const { user, loading } = useAuth();
  const [editing, setEditing] = useState(false);
  const driver = useQuery({ ...driverQuery(user?.id ?? ""), enabled: Boolean(user), refetchInterval: 15_000 });

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <p className="text-xs font-bold uppercase tracking-widest text-primary">Driver · Bike &amp; cab owners</p>
      <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Earn from your village or your city</h1>

      {loading || (user && driver.isPending) ? (
        <div className="mt-6 h-64 animate-pulse rounded-3xl bg-muted" />
      ) : !user ? (
        <div className="mt-6 grid gap-5">
          <ol className="grid gap-3 sm:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, index) => (
              <li key={title} className="rounded-2xl border bg-card p-4">
                <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <p className="mt-2 font-display font-bold">
                  {index + 1}. {title}
                </p>
                <p className="text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
          <SignInCard icon={Bike} title="Start driving today" text="Create a free account to sign up as a driver. It takes about five minutes." next="/driver" />
        </div>
      ) : driver.isError ? (
        <p className="mt-6 rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">Could not load your driver account. Pull down to refresh.</p>
      ) : !driver.data ? (
        <div className="mt-6 grid gap-3">
          <p className="text-sm text-muted-foreground">Fill in your details. Next you will upload your documents for approval.</p>
          <DriverSignupForm />
        </div>
      ) : (
        <div className="mt-6 grid gap-4">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-3xl border bg-card p-5 shadow-card">
            <div className="min-w-0">
              <p className="truncate font-display text-xl font-bold">{driver.data.full_name}</p>
              <p className="truncate text-sm text-muted-foreground">
                {vehicleName(driver.data.vehicle_type)} · {driver.data.vehicle_plate} · {driver.data.base_address}
              </p>
            </div>
            <StatusBadge status={driver.data.status} />
          </div>

          {driver.data.status === "approved" ? (
            <DriverDashboard driver={driver.data} />
          ) : (
            <>
              <p className="rounded-2xl bg-accent p-4 text-sm font-medium text-accent-foreground">
                {driver.data.status === "pending"
                  ? "Upload all five documents. Our team reviews them and approves your account, usually within a day."
                  : "Your application was not approved. Check your details and documents, then resubmit."}
              </p>
              <DriverDocs userId={driver.data.user_id} />
              {editing ? (
                <DriverSignupForm existing={driver.data} onDone={() => setEditing(false)} />
              ) : (
                <Button variant="outline" className="h-11 rounded-full" onClick={() => setEditing(true)}>
                  <PencilLine /> Edit my details
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </main>
  );
}
