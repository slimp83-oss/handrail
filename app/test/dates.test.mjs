import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDay, addDays, daysBetween } from "../src/dates.mjs";

test("parseDay accepts real days only", () => {
  assert.deepEqual(parseDay("2027-01-17"), { ok: true, value: "2027-01-17" });
  assert.deepEqual(parseDay("2027-02-30"), { ok: false, error: "invalid_date" });
  assert.deepEqual(parseDay("17/01/2027"), { ok: false, error: "invalid_date" });
});

test("addDays and daysBetween", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(daysBetween("2027-01-01", "2027-01-17"), 16);
});
