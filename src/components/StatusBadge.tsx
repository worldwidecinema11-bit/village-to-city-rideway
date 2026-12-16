import { BadgeCheck, Clock, XCircle } from "lucide-react";

import type { DriverStatus } from "@/lib/catalog";

const STYLE = {
  pending: { label: "Pending", icon: Clock, className: "bg-primary-glow/30 text-foreground ring-1 ring-primary" },
  approved: { label: "Approved", icon: BadgeCheck, className: "bg-success text-success-foreground" },
  rejected: { label: "Rejected", icon: XCircle, className: "bg-destructive text-destructive-foreground" },
};

export function StatusBadge({ status }: { status: DriverStatus }) {
  const { label, icon: Icon, className } = STYLE[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${className}`}>
      <Icon className="size-3.5" aria-hidden="true" /> {label}
    </span>
  );
}
