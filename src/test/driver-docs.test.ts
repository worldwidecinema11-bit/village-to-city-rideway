import { describe, expect, it } from "vitest";

import { missingDocs, REQUIRED_DOCS } from "@/lib/legal";

describe("driver document rules", () => {
  it("blocks submission while a mandatory document is missing", () => {
    const result = missingDocs(["aadhaar_front", "pan_card"]);
    expect(result.required).toContain("aadhaar_back");
    expect(result.required).toContain("selfie");
  });

  it("needs at least one of PAN Card, Ration Card or Passport", () => {
    expect(missingDocs([...REQUIRED_DOCS]).needsExtraId).toBe(true);
    expect(missingDocs([...REQUIRED_DOCS, "ration_card"])).toEqual({ required: [], needsExtraId: false });
  });
});
