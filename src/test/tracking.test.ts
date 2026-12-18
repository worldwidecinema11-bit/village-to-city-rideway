import { describe, expect, it } from "vitest";

import { arrivalText, etaLine, tripProgress } from "@/lib/tracking";

describe("live arrival line", () => {
  it("reads 'Driver is X.X km away · Arriving in Y mins'", () => {
    expect(etaLine(2.44, 7)).toBe("Driver is 2.4 km away · Arriving in 7 mins");
    expect(etaLine(12, 1)).toBe("Driver is 12.0 km away · Arriving in 1 min");
  });

  it("says the driver is arriving now under a minute away", () => {
    expect(arrivalText(0.3)).toBe("Arriving now");
  });
});

describe("live trip progress", () => {
  it("splits the trip into distance covered and distance remaining", () => {
    expect(tripProgress(10, 4)).toEqual({ coveredKm: 6, remainingKm: 4, percent: 60 });
  });

  it("never shows more remaining than the trip, or a negative distance", () => {
    expect(tripProgress(10, 14)).toEqual({ coveredKm: 0, remainingKm: 10, percent: 0 });
    expect(tripProgress(10, -2)).toEqual({ coveredKm: 10, remainingKm: 0, percent: 100 });
  });
});
