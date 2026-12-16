import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Globe2, KeyRound } from "lucide-react";

import hero from "@/assets/hero.asset.json";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-night text-night-foreground">
      <img
        src={hero.url}
        alt="A bike taxi and a cab driving from a small village toward a big city skyline at sunrise"
        width={1600}
        height={900}
        fetchPriority="high"
        className="absolute inset-0 -z-10 size-full object-cover object-[62%_center]"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-night via-night/75 to-night/25" />
      <div className="mx-auto flex min-h-[78vh] max-w-5xl flex-col justify-end px-4 pb-10 pt-28 sm:min-h-[70vh] sm:pb-14">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-night-foreground/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm">
          <Globe2 className="size-3.5" aria-hidden="true" /> Bike &amp; cab booking, worldwide
        </span>
        <h1 className="mt-4 max-w-3xl text-[2.1rem] font-extrabold leading-[1.05] sm:text-5xl md:text-6xl">
          From Every Small Village to Every Big City Worldwide —{" "}
          <span className="bg-sunrise bg-clip-text text-transparent">Safe Bike &amp; Cab Services Everywhere!</span>
        </h1>
        <p className="mt-4 max-w-xl text-base text-night-foreground/80 sm:text-lg">
          Book a ride from a remote hamlet or a busy metro in two taps, or put your own bike or cab to work.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild className="h-13 rounded-full bg-sunrise px-7 py-3.5 text-base font-bold text-primary-foreground shadow-glow hover:opacity-90">
            <a href="#book">
              Book a ride <ArrowRight />
            </a>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-13 rounded-full border-night-foreground/40 bg-night-foreground/10 px-7 py-3.5 text-base font-semibold text-night-foreground backdrop-blur-sm hover:bg-night-foreground/20 hover:text-night-foreground"
          >
            <Link to="/driver">Drive with us</Link>
          </Button>
        </div>
        <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-night-foreground/85">
          <li className="inline-flex items-center gap-1.5">
            <BadgeCheck className="size-4 text-primary-glow" aria-hidden="true" /> Verified drivers
          </li>
          <li className="inline-flex items-center gap-1.5">
            <KeyRound className="size-4 text-primary-glow" aria-hidden="true" /> OTP ride start
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="font-bold text-primary-glow">₹ $ € £</span> Pay in your currency
          </li>
        </ul>
      </div>
    </section>
  );
}
