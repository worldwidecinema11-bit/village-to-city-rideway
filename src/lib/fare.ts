import { z } from "zod";

// Money rules for Village to City. The database applies the same formulas when a ride is
// requested and completed; these copies drive the live estimates shown before booking.

export const CURRENCIES = ["INR", "USD", "EUR", "GBP"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const CURRENCY_SYMBOL: Record<Currency, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };

export function isCurrency(value: unknown): value is Currency {
  return typeof value === "string" && CURRENCIES.some((c) => c === value);
}

export type Rates = Record<Currency, number>;
export const DEFAULT_RATES: Rates = { INR: 1, USD: 0.012, EUR: 0.011, GBP: 0.0094 };

const ratesSchema = z.object({
  INR: z.number().positive(),
  USD: z.number().positive(),
  EUR: z.number().positive(),
  GBP: z.number().positive(),
});

export function parseRates(value: unknown): Rates {
  const parsed = ratesSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_RATES;
}

export interface VehiclePricing {
  base_fare: number;
  per_km: number;
  min_fare: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Fare in the base currency (₹): base fare + per-km price × distance, never below the minimum fare. */
export function estimateFare(pricing: VehiclePricing, distanceKm: number): number {
  return Math.round(Math.max(pricing.min_fare, pricing.base_fare + pricing.per_km * distanceKm));
}

/** Admin commission taken from the driver's prepaid wallet when a ride completes. */
export function commissionFor(fare: number, commissionPercent: number): number {
  return round2((fare * commissionPercent) / 100);
}

export function driverEarnings(fare: number, commissionPercent: number): number {
  return round2(fare - commissionFor(fare, commissionPercent));
}

export function convert(baseAmount: number, currency: Currency, rates: Rates): number {
  return round2(baseAmount * rates[currency]);
}

export function formatMoney(baseAmount: number, currency: Currency, rates: Rates): string {
  const value = convert(baseAmount, currency, rates);
  const digits = currency === "INR" ? 0 : 2;
  return `${CURRENCY_SYMBOL[currency]}${value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}
