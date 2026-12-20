import { describe, expect, it } from "vitest";

import { isOverspeed, isTopPartner, SERVICE_RANGES } from "@/lib/driver-perks";
import { searchLocalPlaces } from "@/lib/places";

describe("driver perks", () => {
  it("gives the Top Global Partner badge to drivers rated 4.8 or more", () => {
    expect(isTopPartner(4.8, 3)).toBe(true);
    expect(isTopPartner(4.7, 40)).toBe(false);
    expect(isTopPartner(5, 0)).toBe(false);
  });

  it("offers 5, 10, 25, 50, 100 km and Unlimited service ranges", () => {
    expect(SERVICE_RANGES.map((range) => range.km)).toEqual([5, 10, 25, 50, 100, null]);
  });

  it("warns about overspeed only above 80 km/h", () => {
    expect(isOverspeed(80)).toBe(false);
    expect(isOverspeed(81)).toBe(true);
  });
});

describe("built-in place search", () => {
  it("finds villages and towns instantly without the network", () => {
    expect(searchLocalPlaces("thalla")[0]?.label).toContain("Thallakothapet");
    expect(searchLocalPlaces("velg")[0]?.label).toContain("Velgatur");
    expect(searchLocalPlaces("jagt")[0]?.label).toContain("Jagtial");
  });

  it("waits for two letters", () => {
    expect(searchLocalPlaces("j")).toEqual([]);
  });
});
