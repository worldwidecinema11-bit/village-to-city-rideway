import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

export function SignInCard({ icon: Icon, title, text, next }: { icon: LucideIcon; title: string; text: string; next: string }) {
  return (
    <div className="rounded-3xl bg-night-gradient p-6 text-night-foreground shadow-card sm:p-8">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-sunrise text-primary-foreground">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-2xl font-extrabold">{title}</h2>
      <p className="mt-2 text-sm text-night-foreground/75">{text}</p>
      <Button asChild className="mt-5 h-12 rounded-full bg-sunrise px-6 text-base font-bold text-primary-foreground shadow-glow hover:opacity-90">
        <Link to="/auth" search={{ next }}>
          Sign in or create account
        </Link>
      </Button>
    </div>
  );
}
