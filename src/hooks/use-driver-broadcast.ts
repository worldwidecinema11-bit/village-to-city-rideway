import { useEffect, useRef, useState } from "react";

import { supabase } from "@/integrations/supabase/client";

/** Sends this phone's GPS position while the driver is online or on a ride. Returns true when location is blocked. */
export function useDriverBroadcast(active: boolean): boolean {
  const lastSent = useRef(0);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!active) return;
    if (!("geolocation" in navigator)) {
      setBlocked(true);
      return;
    }
    const watch = navigator.geolocation.watchPosition(
      (position) => {
        setBlocked(false);
        const now = Date.now();
        if (now - lastSent.current < 5000) return;
        lastSent.current = now;
        void supabase
          .rpc("update_driver_location", { _lat: position.coords.latitude, _lng: position.coords.longitude })
          .then(() => undefined);
      },
      (error) => setBlocked(error.code === error.PERMISSION_DENIED),
      { enableHighAccuracy: true, maximumAge: 5000 },
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [active]);

  return active && blocked;
}
