import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

import type { RouteMapProps } from "./RouteMap";

const RouteMap = lazy(() => import("./RouteMap"));

const Placeholder = () => <div className="size-full animate-pulse bg-muted" />;

export function MapView({ className = "h-56", ...props }: RouteMapProps & { className?: string }) {
  return (
    <div className={`relative z-0 overflow-hidden rounded-2xl border ${className}`}>
      <ClientOnly fallback={<Placeholder />}>
        <Suspense fallback={<Placeholder />}>
          <RouteMap {...props} />
        </Suspense>
      </ClientOnly>
    </div>
  );
}
