import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { PlaceInput } from "@/components/PlaceInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage, VEHICLES, type Driver, type VehicleType } from "@/lib/catalog";
import type { Place } from "@/lib/geo";

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  phone: z.string().trim().regex(/^\+?[0-9 -]{6,20}$/, "Enter a valid phone number"),
  plate: z.string().trim().min(3, "Enter your vehicle plate number").max(20),
  model: z.string().trim().max(60),
});

export function DriverSignupForm({ existing, onDone }: { existing?: Driver; onDone?: () => void }) {
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState(existing?.full_name ?? "");
  const [phone, setPhone] = useState(existing?.phone ?? "");
  const [vehicle, setVehicle] = useState<VehicleType>(existing?.vehicle_type ?? "bike");
  const [plate, setPlate] = useState(existing?.vehicle_plate ?? "");
  const [model, setModel] = useState(existing?.vehicle_model ?? "");
  const [areaKind, setAreaKind] = useState(existing?.area_kind === "city" ? "city" : "village");
  const [base, setBase] = useState<Place | null>(
    existing ? { label: existing.base_address, lat: existing.base_lat, lng: existing.base_lng } : null,
  );

  const save = useMutation({
    mutationFn: async () => {
      const parsed = schema.safeParse({ fullName, phone, plate, model });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check your details");
      if (!base) throw new Error("Choose your village or city from the list");
      const { error } = await supabase.rpc("register_driver", {
        _full_name: parsed.data.fullName,
        _phone: parsed.data.phone,
        _vehicle_type: vehicle,
        _vehicle_plate: parsed.data.plate,
        _vehicle_model: parsed.data.model,
        _area_kind: areaKind,
        _base_address: base.label,
        _base_lat: base.lat,
        _base_lng: base.lng,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success(existing ? "Details saved. We will review them again." : "You are signed up. Now upload your documents.");
      await queryClient.invalidateQueries({ queryKey: ["driver"] });
      onDone?.();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate();
  };

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-3xl border bg-card p-5 shadow-card">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="d-name">Full name</Label>
          <Input id="d-name" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={100} autoComplete="name" required className="h-11" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="d-phone">Phone number</Label>
          <Input id="d-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} autoComplete="tel" placeholder="+91 98765 43210" required className="h-11" />
        </div>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Your vehicle</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {VEHICLES.map(({ id, name, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={vehicle === id}
              onClick={() => setVehicle(id)}
              className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-sm font-semibold ${vehicle === id ? "border-primary bg-primary/10" : "border-border"}`}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" /> {name}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="d-plate">Vehicle plate number</Label>
          <Input id="d-plate" value={plate} onChange={(e) => setPlate(e.target.value)} maxLength={20} placeholder="TS 09 AB 1234" required className="h-11 uppercase" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="d-model">Vehicle model (optional)</Label>
          <Input id="d-model" value={model} onChange={(e) => setModel(e.target.value)} maxLength={60} placeholder="Honda Shine, Swift Dzire…" className="h-11" />
        </div>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Where do you drive?</legend>
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: "village", label: "Village / rural area" },
            { id: "city", label: "Town / city" },
          ].map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={areaKind === option.id}
              onClick={() => setAreaKind(option.id)}
              className={`rounded-xl border-2 px-3 py-2.5 text-sm font-semibold ${areaKind === option.id ? "border-primary bg-primary/10" : "border-border"}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <PlaceInput label="Your base village or city" placeholder="Search your village, town or city" value={base} onChange={setBase} allowCurrentLocation />
        <p className="mt-1.5 text-xs text-muted-foreground">You will receive ride requests within 60 km of this place.</p>
      </div>
      <Button type="submit" disabled={save.isPending} className="h-12 rounded-full bg-sunrise text-base font-bold shadow-glow hover:opacity-90">
        {save.isPending ? "Saving…" : existing ? "Save and resubmit" : "Sign up as a driver"}
      </Button>
    </form>
  );
}
