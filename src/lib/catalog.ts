import { Bike, Building2, Car, CarFront, CarTaxiFront, Route, Trees, type LucideIcon } from "lucide-react";

import type { Database } from "@/integrations/supabase/types";

export type VehicleType = Database["public"]["Enums"]["vehicle_type"];
export type ServiceMode = Database["public"]["Enums"]["service_mode"];
export type RideStatus = Database["public"]["Enums"]["ride_status"];
export type DriverStatus = Database["public"]["Enums"]["driver_status"];
export type DocType = Database["public"]["Enums"]["doc_type"];
export type Ride = Database["public"]["Tables"]["rides"]["Row"];
export type Driver = Database["public"]["Tables"]["drivers"]["Row"];

export const VEHICLES: { id: VehicleType; name: string; seats: string; blurb: string; icon: LucideIcon }[] = [
  { id: "bike", name: "Bike Taxi", seats: "1 rider", blurb: "Fastest on narrow lanes", icon: Bike },
  { id: "mini", name: "Mini Cab", seats: "3 seats", blurb: "Everyday, low cost", icon: CarTaxiFront },
  { id: "sedan", name: "Sedan", seats: "4 seats", blurb: "Comfort for longer trips", icon: Car },
  { id: "suv", name: "SUV", seats: "6 seats", blurb: "Family and luggage", icon: CarFront },
];

export const MODES: { id: ServiceMode; name: string; blurb: string; icon: LucideIcon }[] = [
  {
    id: "village_local",
    name: "Village Local Ride",
    blurb: "Short hops inside and between nearby villages: market, school, clinic.",
    icon: Trees,
  },
  {
    id: "village_to_city",
    name: "Village-to-City Drop",
    blurb: "Door-to-door from your village to the city: station, hospital, airport.",
    icon: Route,
  },
  {
    id: "city_metro",
    name: "Big City Metro Ride",
    blurb: "Quick rides across town, any hour, in any major city.",
    icon: Building2,
  },
];

export function isVehicleType(value: unknown): value is VehicleType {
  return VEHICLES.some((v) => v.id === value);
}
export function isServiceMode(value: unknown): value is ServiceMode {
  return MODES.some((m) => m.id === value);
}

export const vehicleName = (id: VehicleType) => VEHICLES.find((v) => v.id === id)?.name ?? id;
export const modeName = (id: ServiceMode) => MODES.find((m) => m.id === id)?.name ?? id;

export const DOCS: { id: DocType; name: string; hint: string; optional?: boolean; camera?: "user" | "environment" }[] = [
  { id: "aadhaar_front", name: "Aadhaar Card (front)", hint: "Mandatory. All corners visible" },
  { id: "aadhaar_back", name: "Aadhaar Card (back)", hint: "Mandatory. Address side" },
  { id: "pan_card", name: "PAN Card", hint: "Upload at least one of PAN, Ration Card or Passport", optional: true },
  { id: "ration_card", name: "Ration Card", hint: "Upload at least one of PAN, Ration Card or Passport", optional: true },
  { id: "passport", name: "Passport", hint: "Upload at least one of PAN, Ration Card or Passport", optional: true },
  { id: "driving_license_front", name: "Driving Licence (front)", hint: "Valid and not expired" },
  { id: "driving_license_back", name: "Driving Licence (back)", hint: "Shows vehicle classes" },
  { id: "vehicle_rc", name: "Vehicle RC", hint: "Registration certificate of your bike or cab" },
  { id: "insurance", name: "Vehicle Insurance", hint: "Current policy, dates visible" },
  { id: "vehicle_photo", name: "Live vehicle photo", hint: "Take it now, number plate clearly visible", camera: "environment" },
  { id: "selfie", name: "Live selfie", hint: "Take it now. Customers see this during a ride", camera: "user" },
];

export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again"): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return fallback;
}
