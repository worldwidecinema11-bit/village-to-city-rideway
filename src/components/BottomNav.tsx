import { Link } from "@tanstack/react-router";
import { Bike, LayoutDashboard, UserRound } from "lucide-react";

import { useAuth } from "@/hooks/use-auth";

const TABS = [
  { to: "/", label: "Customer", icon: UserRound },
  { to: "/driver", label: "Driver", icon: Bike },
  { to: "/admin", label: "Admin", icon: LayoutDashboard },
] as const;

export function BottomNav() {
  const { isAdmin } = useAuth();
  const tabs = TABS.filter((tab) => tab.to !== "/admin" || isAdmin);
  return (
    <nav
      aria-label="Switch role"
      className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]"
    >
      <div className="mx-auto grid max-w-md auto-cols-fr grid-flow-col gap-1 rounded-full bg-night p-1.5 shadow-card ring-1 ring-night-soft">
        {tabs.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: true }}
            className="flex items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-sm font-semibold text-night-foreground/70 transition-colors hover:text-night-foreground"
            activeProps={{ className: "bg-sunrise !text-primary-foreground shadow-glow" }}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
