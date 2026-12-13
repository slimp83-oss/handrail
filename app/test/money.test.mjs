import { test } from "node:test";
import assert from "node:assert/strict";
import { roundDownTo10, applyPercent } from "../src/money.mjs";

test("integer won math", () => {
  assert.equal(roundDownTo10(12345), 12340);
  assert.equal(applyPercent(12345, 10), 1230);
});
