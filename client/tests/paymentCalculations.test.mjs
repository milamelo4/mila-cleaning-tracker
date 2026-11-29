import test from "node:test";
import assert from "node:assert/strict";
import { calculateCleaningHelperPayout } from "../src/utils/paymentCalculations.ts";

test("uses custom 35% rate", () => {
  assert.equal(
    calculateCleaningHelperPayout(200, ["a"], [
      { uid: "a", payoutPercentage: 35 },
    ]),
    70,
  );
});

test("defaults to 50% when rate is not configured", () => {
  assert.equal(
    calculateCleaningHelperPayout(200, ["a"], [{ uid: "a" }]),
    100,
  );
});

test("adds distinct helper payouts without duplicates", () => {
  assert.equal(
    calculateCleaningHelperPayout(200, ["a", "b", "a"], [
      { uid: "a", payoutPercentage: 35 },
      { uid: "b", payoutPercentage: 20 },
    ]),
    110,
  );
});

test("returns zero when no helper is assigned", () => {
  assert.equal(calculateCleaningHelperPayout(0, [], []), 0);
});

test("rejects unknown assigned helpers", () => {
  assert.throws(() => calculateCleaningHelperPayout(200, ["a"], []));
});

test("rejects invalid percentages", () => {
  assert.throws(() =>
    calculateCleaningHelperPayout(200, ["a"], [
      { uid: "a", payoutPercentage: -1 },
    ]),
  );
});
