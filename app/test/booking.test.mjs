import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore, createBooking, findBooking } from "../src/booking.mjs";

test("createBooking validates and blocks double booking", () => {
  const s = createStore();
  const a = createBooking(s, { patient: "Kim", day: "2027-01-10", slot: "10:00", priceWon: 30000 });
  assert.equal(a.ok, true);
  assert.deepEqual(createBooking(s, { patient: "Lee", day: "2027-01-10", slot: "10:00", priceWon: 30000 }), { ok: false, error: "slot_taken" });
  assert.deepEqual(createBooking(s, { patient: "Lee", day: "2027-13-01", slot: "10:00", priceWon: 30000 }), { ok: false, error: "invalid_date" });
  assert.equal(findBooking(s, a.value.id).value.patient, "Kim");
});
