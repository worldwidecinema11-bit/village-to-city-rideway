import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

/** Pink/purple She-Ride badge: Verified Female Driver, Women Driver Only, and so on. */
export function SheBadge({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-she-gradient px-2 py-0.5 text-[11px] font-bold text-she-foreground ${className}`}>
      <ShieldCheck className="size-3.5" aria-hidden="true" /> {children}
    </span>
  );
}
