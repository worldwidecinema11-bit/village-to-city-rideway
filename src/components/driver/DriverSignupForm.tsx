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
  fatherName: z.string().trim().min(2, "Enter your father's name").max(100),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter your date of birth"),
  emergency: z.string().trim().regex(/^\+?[0-9 -]{6,20}$/, "Enter a valid emergency family contact number"),
  villageCity: z.string().trim().min(2, "Enter your village or city").max(100),
  district: z.string().trim().min(2, "Enter your district").max(100),
  region: z.string().trim().min(2, "Enter your state").max(100),
  pincode: z.string().trim().regex(/^[A-Za-z0-9 -]{3,10}$/, "Enter a valid pincode"),
  upi: z.string().trim().max(100),
  bankAccount: z.string().trim().max(40),
  ifsc: z.string().trim().max(15),
});

const GENDERS = [
  { id: "male", label: "Male" },
  { id: "female", label: "Female" },
] as const;

export function DriverSignupForm({ existing, onDone }: { existing?: Driver; onDone?: () => void }) {
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState(existing?.full_name ?? "");
  const [phone, setPhone] = useState(existing?.phone ?? "");
  const [vehicle, setVehicle] = useState<VehicleType>(existing?.vehicle_type ?? "bike");
  const [plate, setPlate] = useState(existing?.vehicle_plate ?? "");
  const [model, setModel] = useState(existing?.vehicle_model ?? "");
  const [fatherName, setFatherName] = useState(existing?.father_name ?? "");
  const [dob, setDob] = useState(existing?.date_of_birth ?? "");
  const [emergency, setEmergency] = useState(existing?.emergency_contact ?? "");
  const [villageCity, setVillageCity] = useState(existing?.village_city ?? "");
  const [district, setDistrict] = useState(existing?.district ?? "");
  const [region, setRegion] = useState(existing?.state ?? "");
  const [pincode, setPincode] = useState(existing?.pincode ?? "");
  const [upi, setUpi] = useState(existing?.upi_id ?? "");
  const [bankAccount, setBankAccount] = useState(existing?.bank_account ?? "");
  const [ifsc, setIfsc] = useState(existing?.bank_ifsc ?? "");
  const [gender, setGender] = useState(existing?.gender === "male" || existing?.gender === "female" ? existing.gender : "");
  const [areaKind, setAreaKind] = useState(existing?.area_kind === "city" ? "city" : "village");
  const [base, setBase] = useState<Place | null>(
    existing ? { label: existing.base_address, lat: existing.base_lat, lng: existing.base_lng } : null,
  );

  const save = useMutation({
    mutationFn: async () => {
      const parsed = schema.safeParse({ fullName, phone, plate, model, fatherName, dob, emergency, villageCity, district, region, pincode, upi, bankAccount, ifsc });
      if (!gender) throw new Error("Choose your gender: Male or Female");
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check your details");
      if (!base) throw new Error("Choose your village or city from the list");
      if (!parsed.data.upi && !parsed.data.bankAccount) throw new Error("Enter your UPI ID or your bank account");
      const { error } = await supabase.rpc("register_driver", {
        _gender: gender,
        _full_name: parsed.data.fullName,
        _phone: parsed.data.phone,
        _father_name: parsed.data.fatherName,
        _date_of_birth: parsed.data.dob,
        _emergency_contact: parsed.data.emergency,
        _village_city: parsed.data.villageCity,
        _district: parsed.data.district,
        _state: parsed.data.region,
        _pincode: parsed.data.pincode,
        _upi_id: parsed.data.upi,
        _bank_account: parsed.data.bankAccount,
        _bank_ifsc: parsed.data.ifsc,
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
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Gender</legend>
        <div className="grid grid-cols-2 gap-2">
          {GENDERS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={gender === option.id}
              onClick={() => setGender(option.id)}
              className={`h-12 rounded-xl border-2 px-3 text-base font-bold ${
                gender === option.id
                  ? option.id === "female"
                    ? "border-she bg-she-gradient text-she-foreground"
                    : "border-primary bg-primary/10"
                  : "border-border"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">Must match your Aadhaar and selfie. Female drivers can take Women Driver Only rides once approved.</p>
      </fieldset>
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
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="d-father">Father's name</Label>
          <Input id="d-father" value={fatherName} onChange={(e) => setFatherName(e.target.value)} maxLength={100} required className="h-11" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="d-dob">Date of birth</Label>
          <Input id="d-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} autoComplete="bday" required className="h-11" />
        </div>
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor="d-emergency">Emergency family contact number</Label>
          <Input id="d-emergency" type="tel" value={emergency} onChange={(e) => setEmergency(e.target.value)} maxLength={20} placeholder="A family member's phone" required className="h-11" />
        </div>
      </div>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-1.5 text-sm font-medium">Permanent address</legend>
        <div className="grid gap-1.5">
          <Label htmlFor="d-village">Village / city</Label>
          <Input id="d-village" value={villageCity} onChange={(e) => setVillageCity(e.target.value)} maxLength={100} required className="h-11" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="d-district">District</Label>
          <Input id="d-district" value={district} onChange={(e) => setDistrict(e.target.value)} maxLength={100} required className="h-11" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="d-state">State</Label>
          <Input id="d-state" value={region} onChange={(e) => setRegion(e.target.value)} maxLength={100} autoComplete="address-level1" required className="h-11" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="d-pincode">Pincode</Label>
          <Input id="d-pincode" value={pincode} onChange={(e) => setPincode(e.target.value)} maxLength={10} inputMode="numeric" autoComplete="postal-code" required className="h-11" />
        </div>
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-1.5 text-sm font-medium">Where we pay you: UPI ID or bank account</legend>
        <div className="grid gap-1.5">
          <Label htmlFor="d-upi">UPI ID</Label>
          <Input id="d-upi" value={upi} onChange={(e) => setUpi(e.target.value)} maxLength={100} placeholder="name@bank" className="h-11" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="d-account">Bank account number</Label>
          <Input id="d-account" value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} maxLength={40} inputMode="numeric" className="h-11" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="d-ifsc">IFSC / bank code</Label>
          <Input id="d-ifsc" value={ifsc} onChange={(e) => setIfsc(e.target.value)} maxLength={15} className="h-11 uppercase" />
        </div>
      </fieldset>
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
