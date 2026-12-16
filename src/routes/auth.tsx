import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MailCheck, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { GoogleIcon } from "@/components/GoogleIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage } from "@/lib/catalog";

const NEXT_KEY = "vtc-next";

export const Route = createFileRoute("/auth")({
  validateSearch: z.object({ next: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Sign in — Village to City" },
      { name: "description", content: "Sign in or create your Village to City account to book or offer rides." },
      { property: "og:title", content: "Sign in — Village to City" },
      { property: "og:description", content: "Sign in or create your Village to City account to book or offer rides." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

const credentials = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(8, "Password needs at least 8 characters").max(72),
});
const nameSchema = z.string().trim().min(2, "Enter your name").max(100);

type Mode = "signin" | "signup" | "forgot";

function destination(next: string | null | undefined) {
  if (next === "/driver") return "/driver";
  if (next === "/admin") return "/admin";
  return "/";
}

function AuthPage() {
  const { next } = Route.useSearch();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (next) window.sessionStorage.setItem(NEXT_KEY, next);
  }, [next]);

  useEffect(() => {
    if (!user) return;
    const saved = window.sessionStorage.getItem(NEXT_KEY);
    window.sessionStorage.removeItem(NEXT_KEY);
    void navigate({ to: destination(next ?? saved), replace: true });
  }, [user, next, navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === "forgot") {
        const parsed = credentials.shape.email.safeParse(email);
        if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Enter a valid email address");
        const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice("If that email has an account, a reset link is on its way.");
        return;
      }
      const parsed = credentials.safeParse({ email, password });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check your details");
      if (mode === "signup") {
        const parsedName = nameSchema.safeParse(name);
        if (!parsedName.success) throw new Error(parsedName.error.issues[0]?.message ?? "Enter your name");
        const { data, error } = await supabase.auth.signUp({
          ...parsed.data,
          options: { emailRedirectTo: `${window.location.origin}/auth`, data: { full_name: parsedName.data } },
        });
        if (error) throw error;
        if (!data.session) setNotice("Check your email and tap the confirmation link to finish creating your account.");
      } else {
        const { error } = await supabase.auth.signInWithPassword(parsed.data);
        if (error) throw error;
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const oauth = async (provider: "google" | "lovable") => {
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
    if (result.error) toast.error(errorMessage(result.error, "Sign-in did not complete. Please try again"));
  };

  const title = mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Welcome back";

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <div className="rounded-3xl border bg-card p-6 shadow-card sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
          <ShieldCheck className="size-3.5" aria-hidden="true" /> Secure sign-in
        </span>
        <h1 className="mt-3 text-3xl font-extrabold">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">One account to book rides, drive and manage your wallet.</p>

        {notice ? (
          <div className="mt-6 rounded-2xl bg-accent p-5 text-accent-foreground">
            <MailCheck className="size-6" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium">{notice}</p>
            <Button
              variant="link"
              className="mt-2 h-auto p-0 text-accent-foreground"
              onClick={() => {
                setNotice(null);
                setMode("signin");
              }}
            >
              Back to sign in
            </Button>
          </div>
        ) : (
          <>
            {mode !== "forgot" && (
              <div className="mt-6 grid gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void oauth("google")}
                  className="h-11 w-full gap-2.5 rounded-full border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium text-[#1F1F1F] hover:bg-[#F2F2F2] hover:text-[#1F1F1F]"
                >
                  <GoogleIcon /> Continue with Google
                </Button>
                <Button type="button" variant="outline" onClick={() => void oauth("lovable")} className="h-11 w-full gap-2.5 rounded-full">
                  <LovableMark className="!size-[18px]" /> Continue with Lovable
                </Button>
                <div className="my-1 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" /> or with email <span className="h-px flex-1 bg-border" />
                </div>
              </div>
            )}
            <form onSubmit={(event) => void submit(event)} className={`grid gap-4 ${mode === "forgot" ? "mt-6" : ""}`}>
              {mode === "signup" && (
                <div className="grid gap-1.5">
                  <Label htmlFor="name">Full name</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={100} required className="h-11" />
                </div>
              )}
              <div className="grid gap-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={255} required className="h-11" />
              </div>
              {mode !== "forgot" && (
                <div className="grid gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    {mode === "signin" && (
                      <button type="button" className="text-xs font-semibold text-accent-foreground hover:underline" onClick={() => setMode("forgot")}>
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    minLength={8}
                    maxLength={72}
                    required
                    className="h-11"
                  />
                </div>
              )}
              <Button type="submit" disabled={busy} className="h-12 rounded-full bg-sunrise text-base font-bold shadow-glow hover:opacity-90">
                {busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}
              </Button>
            </form>
            <p className="mt-5 text-center text-sm text-muted-foreground">
              {mode === "signin" ? "New here?" : "Already have an account?"}{" "}
              <button type="button" className="font-semibold text-foreground underline-offset-4 hover:underline" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
                {mode === "signin" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </>
        )}
      </div>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        <Link to="/" className="underline-offset-4 hover:underline">
          Back to home
        </Link>
      </p>
    </main>
  );
}
