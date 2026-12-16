export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-lg font-extrabold tracking-tight ${className}`}>
      <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="16" className="fill-night" />
        <circle cx="46" cy="20" r="8" className="fill-primary-glow" />
        <path
          d="M10 50c10 0 12-14 22-14s10-10 22-10"
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          className="stroke-primary"
        />
        <circle cx="12" cy="50" r="5" className="fill-night-foreground" />
      </svg>
      <span className="truncate">Village to City</span>
    </span>
  );
}
