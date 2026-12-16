import { PhoneCall, Siren } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage } from "@/lib/catalog";
import { currentPosition } from "@/lib/geo";

/** Red emergency button: alerts the Village to City safety team and offers a call to emergency services. */
export function SosButton({ rideId, compact = false }: { rideId?: string; compact?: boolean }) {
  const { user } = useAuth();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const sendAlert = async () => {
    if (!user) return;
    setSending(true);
    try {
      const position = await currentPosition().catch(() => null);
      const { error } = await supabase.rpc("raise_sos", {
        ...(rideId ? { _ride: rideId } : {}),
        ...(position ? { _lat: position.lat, _lng: position.lng } : {}),
      });
      if (error) throw error;
      setSent(true);
      toast.success("SOS sent. Our safety team has been alerted.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not send the alert. Call emergency services now."));
    } finally {
      setSending(false);
    }
  };

  return (
    <AlertDialog onOpenChange={(open) => !open && setSent(false)}>
      <AlertDialogTrigger asChild>
        <Button
          variant="destructive"
          className={`animate-sos-pulse rounded-full font-bold uppercase tracking-wide ${compact ? "h-10 px-4" : "h-14 w-full text-base"}`}
        >
          <Siren className={compact ? "" : "!size-5"} /> SOS Emergency
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you in danger?</AlertDialogTitle>
          <AlertDialogDescription>
            Call emergency services right away. 112 works in most countries; dial your local number if it is
            different.
            {user
              ? " You can also alert the Village to City safety team with your location."
              : " Sign in to also alert the Village to City safety team."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="grid gap-2">
          <Button asChild variant="destructive" className="h-12 rounded-full text-base font-bold">
            <a href="tel:112">
              <PhoneCall /> Call 112
            </a>
          </Button>
          {user && (
            <Button
              variant="outline"
              className="h-12 rounded-full border-destructive font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
              disabled={sending || sent}
              onClick={() => void sendAlert()}
            >
              <Siren /> {sent ? "Safety team alerted" : sending ? "Sending alert…" : "Alert safety team"}
            </Button>
          )}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Close</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
