import { describe, expect, it } from "vitest";

import { commissionFor, convert, DEFAULT_RATES, driverEarnings, estimateFare, formatMoney } from "@/lib/fare";

describe("commission engine", () => {
  it("takes 15% admin commission from a completed ride", () => {
    expect(commissionFor(200, 15)).toBe(30);
    expect(driverEarnings(200, 15)).toBe(170);
  });

  it("follows the commission percentage the admin sets", () => {
    expect(commissionFor(200, 10)).toBe(20);
    expect(commissionFor(333, 15)).toBe(49.95);
  });
});

describe("fare estimate", () => {
  const bike = { base_fare: 15, per_km: 6, min_fare: 25 };

  it("charges base fare plus the per-km price", () => {
    expect(estimateFare(bike, 10)).toBe(75);
  });

  it("never goes below the minimum fare", () => {
    expect(estimateFare(bike, 0.5)).toBe(25);
  });
});

describe("multi-currency pricing", () => {
  it("shows the same fare in ₹, $, € and £", () => {
    expect(formatMoney(1000, "INR", DEFAULT_RATES)).toBe("₹1,000");
    expect(formatMoney(1000, "USD", DEFAULT_RATES)).toBe("$12.00");
    expect(formatMoney(1000, "EUR", DEFAULT_RATES)).toBe("€11.00");
    expect(formatMoney(1000, "GBP", DEFAULT_RATES)).toBe("£9.40");
    expect(convert(1000, "USD", DEFAULT_RATES)).toBe(12);
  });
});
