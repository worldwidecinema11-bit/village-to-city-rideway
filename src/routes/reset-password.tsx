import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage } from "@/lib/catalog";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — Village to City" },
      { name: "description", content: "Choose a new password for your Village to City account." },
      { property: "og:title", content: "Set a new password — Village to City" },
      { property: "og:description", content: "Choose a new password for your Village to City account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<"checking" | "ok" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (isRecovery && session)) setReady("ok");
    });
    void supabase.auth.getSession().then(({ data: { session } }) => {
      setReady((current) => (current === "ok" ? "ok" : session && isRecovery ? "ok" : session ? "ok" : "invalid"));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password.length < 8) {
      toast.error("Password needs at least 8 characters");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(errorMessage(error));
      return;
    }
    toast.success("Password updated. You are signed in.");
    void navigate({ to: "/" });
  };

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <div className="rounded-3xl border bg-card p-6 shadow-card sm:p-8">
        <h1 className="text-3xl font-extrabold">Set a new password</h1>
        {ready === "checking" && <p className="mt-3 text-sm text-muted-foreground">Checking your reset link…</p>}
        {ready === "invalid" && (
          <p className="mt-3 text-sm text-muted-foreground">
            This reset link is no longer valid. Go back to sign in and choose “Forgot password?” to get a new one.
          </p>
        )}
        {ready === "ok" && (
          <form onSubmit={(event) => void submit(event)} className="mt-5 grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required
                className="h-11"
              />
            </div>
            <Button type="submit" disabled={busy} className="h-12 rounded-full bg-sunrise text-base font-bold shadow-glow hover:opacity-90">
              {busy ? "Saving…" : "Save password"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
