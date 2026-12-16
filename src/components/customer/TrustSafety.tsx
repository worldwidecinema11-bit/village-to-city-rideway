import { BadgeCheck, KeyRound, Share2 } from "lucide-react";

import { SosButton } from "@/components/SosButton";

export function TrustSafety() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-12">
      <p className="text-xs font-bold uppercase tracking-widest text-primary">Trust &amp; safety</p>
      <h2 className="mt-1 text-3xl font-extrabold sm:text-4xl">Safe on every road, day or night</h2>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <article className="rounded-3xl border bg-card p-5 shadow-card">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success px-3 py-1 text-xs font-bold text-success-foreground">
            <BadgeCheck className="size-4" aria-hidden="true" /> Verified Driver
          </span>
          <h3 className="mt-3 text-lg font-bold">Every driver is checked</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Government ID, driving licence, vehicle RC, insurance and a selfie are reviewed before a driver can take a
            single ride.
          </p>
        </article>
        <article className="rounded-3xl bg-night-gradient p-5 text-night-foreground shadow-card">
          <div className="flex items-center gap-2" aria-label="Example ride start code">
            {["4", "8", "2", "7"].map((digit, index) => (
              <span
                key={index}
                className="flex size-11 animate-otp-glow items-center justify-center rounded-xl bg-night font-display text-xl font-extrabold text-primary-glow"
              >
                {digit}
              </span>
            ))}
            <KeyRound className="ml-1 size-5 text-primary-glow" aria-hidden="true" />
          </div>
          <h3 className="mt-3 text-lg font-bold">4-digit Ride Start OTP</h3>
          <p className="mt-1 text-sm text-night-foreground/75">
            Your ride only starts when the driver enters the code shown on your phone, so you never board the wrong
            vehicle.
          </p>
        </article>
        <article className="rounded-3xl border bg-card p-5 shadow-card">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <Share2 className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-3 text-lg font-bold">Live Trip Sharing</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Send one link to family. They follow your driver, vehicle plate and position on the map until you arrive.
          </p>
        </article>
        <article className="rounded-3xl border border-destructive/30 bg-destructive/5 p-5">
          <h3 className="text-lg font-bold">SOS Emergency</h3>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            One tap calls emergency services and alerts our safety team with your location.
          </p>
          <SosButton />
        </article>
      </div>
    </section>
  );
}
