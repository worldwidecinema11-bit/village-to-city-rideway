// Driver service range and partner badge rules.

/** Pickup distances a driver can choose; null means unlimited. */
export const SERVICE_RANGES: { km: number | null; label: string }[] = [
  { km: 5, label: "5 km" },
  { km: 10, label: "10 km" },
  { km: 25, label: "25 km" },
  { km: 50, label: "50 km" },
  { km: 100, label: "100 km" },
  { km: null, label: "Unlimited" },
];

export const TOP_PARTNER_RATING = 4.8;

/** "⭐ Top Global Partner": an average rating of 4.8 or more from at least one review. */
export function isTopPartner(rating: number, reviews: number): boolean {
  return reviews > 0 && rating >= TOP_PARTNER_RATING;
}

export const OVERSPEED_KMH = 80;

/** Overspeed warning shows above 80 km/h. */
export function isOverspeed(speedKmh: number): boolean {
  return speedKmh > OVERSPEED_KMH;
}
