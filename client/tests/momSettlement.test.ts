import { describe, expect, it } from "vitest";
import { calculateMomSettlement } from "../src/utils/momSettlement";

describe("Mom transfer settlement", () => {
  it("calculates the actual Venmo transfer", () => {
    expect(
      calculateMomSettlement({
        collectedByMom: 310 + 140,
        momReimbursement: 100,
      }),
    ).toEqual({
      transferToYou: 350,
      keptByMom: 100,
      remainingReimbursement: 0,
    });
  });

  it("never creates a negative transfer", () => {
    expect(
      calculateMomSettlement({
        collectedByMom: 80,
        momReimbursement: 100,
      }),
    ).toEqual({
      transferToYou: 0,
      keptByMom: 80,
      remainingReimbursement: 20,
    });
  });

  it("rejects invalid amounts", () => {
    expect(() =>
      calculateMomSettlement({
        collectedByMom: -50,
        momReimbursement: 100,
      }),
    ).toThrow(RangeError);
  });
});
