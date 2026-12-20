/** Auto rickshaw, drawn to sit beside the lucide vehicle icons. */
export function AutoIcon({ className, "aria-hidden": ariaHidden }: { className?: string; "aria-hidden"?: "true" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden={ariaHidden}>
      <path d="M3 16v-5a6 6 0 0 1 6-6h6l4 6v5" />
      <path d="M12 5v6h7" />
      <path d="M3 16h2m4 0h6m4 0h2" />
      <circle cx="7" cy="17" r="2" />
      <circle cx="17" cy="17" r="2" />
    </svg>
  );
}
