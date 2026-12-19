import { createFileRoute } from "@tanstack/react-router";
import { LayoutDashboard, Lock } from "lucide-react";

import { AdminDrivers } from "@/components/admin/AdminDrivers";
import { AdminLive } from "@/components/admin/AdminLive";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { AdminPricing } from "@/components/admin/AdminPricing";
import { AdminSafety } from "@/components/admin/AdminSafety";
import { SignInCard } from "@/components/SignInCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Village to City" },
      { name: "description", content: "Owner dashboard: revenue, driver approvals, commission, pricing and wallets." },
      { property: "og:title", content: "Admin — Village to City" },
      { property: "og:description", content: "Owner dashboard: revenue, driver approvals, commission, pricing and wallets." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { user, loading, isAdmin, adminLoading } = useAuth();

  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <p className="text-xs font-bold uppercase tracking-widest text-primary">Admin · Owner</p>
      <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Your business at a glance</h1>

      {loading || adminLoading ? (
        <div className="mt-6 h-64 animate-pulse rounded-3xl bg-muted" />
      ) : !user ? (
        <div className="mt-6">
          <SignInCard icon={LayoutDashboard} title="Owner sign-in" text="Sign in with the owner account to see revenue, approve drivers and set prices." next="/admin" />
        </div>
      ) : !isAdmin ? (
        <div className="mt-6 rounded-3xl border bg-card p-6 shadow-card">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-secondary">
            <Lock className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-2xl font-extrabold">Owner access only</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            You are signed in as {user.email}, which is not the owner account. Use the Customer or Driver tab below.
          </p>
        </div>
      ) : (
        <Tabs defaultValue="overview" className="mt-5">
          <TabsList className="grid h-auto w-full grid-cols-5 rounded-full p-1">
            <TabsTrigger value="overview" className="rounded-full px-1 py-2 text-xs sm:text-sm">Overview</TabsTrigger>
            <TabsTrigger value="live" className="rounded-full px-1 py-2 text-xs sm:text-sm">Live Rides</TabsTrigger>
            <TabsTrigger value="drivers" className="rounded-full px-1 py-2 text-xs sm:text-sm">Drivers</TabsTrigger>
            <TabsTrigger value="pricing" className="rounded-full px-1 py-2 text-xs sm:text-sm">Pricing</TabsTrigger>
            <TabsTrigger value="safety" className="rounded-full px-1 py-2 text-xs sm:text-sm">SOS</TabsTrigger>
          </TabsList>
          <TabsContent value="live" className="mt-5">
            <AdminLive />
          </TabsContent>
          <TabsContent value="overview" className="mt-5">
            <AdminOverview />
          </TabsContent>
          <TabsContent value="drivers" className="mt-5">
            <AdminDrivers />
          </TabsContent>
          <TabsContent value="pricing" className="mt-5">
            <AdminPricing />
          </TabsContent>
          <TabsContent value="safety" className="mt-5">
            <AdminSafety />
          </TabsContent>
        </Tabs>
      )}
    </main>
  );
}
