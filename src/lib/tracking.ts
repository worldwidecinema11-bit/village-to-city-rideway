// Live trip maths shown to the customer, the shared-trip viewer and the admin control room.

const oneDecimal = (km: number) => Math.round(km * 10) / 10;

/** Splits a trip into distance covered and distance remaining; never negative, never more than the trip. */
export function tripProgress(totalKm: number, remainingKm: number) {
  const total = Math.max(0, totalKm);
  const remaining = oneDecimal(Math.min(Math.max(0, remainingKm), total));
  const covered = oneDecimal(total - remaining);
  return { coveredKm: covered, remainingKm: remaining, percent: total > 0 ? Math.round((covered / total) * 100) : 0 };
}

export function arrivalText(minutes: number): string {
  const whole = Math.round(minutes);
  if (whole < 1) return "Arriving now";
  return `Arriving in ${whole} ${whole === 1 ? "min" : "mins"}`;
}

/** "Driver is 2.4 km away · Arriving in 7 mins" */
export function etaLine(distanceKm: number, minutes: number): string {
  return `Driver is ${Math.max(0, distanceKm).toFixed(1)} km away · ${arrivalText(minutes)}`;
}
