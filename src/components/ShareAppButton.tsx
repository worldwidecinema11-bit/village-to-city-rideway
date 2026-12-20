import { Share2 } from "lucide-react";

const APP_URL = "https://village-to-city-rideway.lovable.app";
const MESSAGE = `Book safe bike, auto and cab rides from any village to any city with Village to City. Verified drivers, OTP ride start and live tracking: ${APP_URL}`;

/** One-tap WhatsApp share of the app. */
export function ShareAppButton() {
  return (
    <a
      href={`https://wa.me/?text=${encodeURIComponent(MESSAGE)}`}
      target="_blank"
      rel="noreferrer"
      className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-3xl bg-success p-4 text-success-foreground shadow-card hover:opacity-95"
    >
      <span className="flex size-11 items-center justify-center rounded-xl bg-success-foreground/20">
        <Share2 className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-base font-extrabold">Share App &amp; Refer Friends</span>
        <span className="block text-sm opacity-85">Send Village to City to family and friends on WhatsApp.</span>
      </span>
    </a>
  );
}
