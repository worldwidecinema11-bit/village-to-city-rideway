import logoAsset from "@/assets/village-to-city-logo.png.asset.json";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-lg font-extrabold tracking-tight ${className}`}>
      <img src={logoAsset.url} alt="" width={36} height={36} className="size-9 shrink-0 rounded-[22%]" />
      <span className="truncate">Village to City</span>
    </span>
  );
}
