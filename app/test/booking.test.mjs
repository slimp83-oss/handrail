import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore, createBooking, cancelBooking, findBooking } from "../src/booking.mjs";

test("createBooking validates and blocks double booking", () => {
  const s = createStore();
  const a = createBooking(s, { patient: "Kim", day: "2027-01-10", slot: "10:00", priceWon: 30000 });
  assert.equal(a.ok, true);
  assert.deepEqual(createBooking(s, { patient: "Lee", day: "2027-01-10", slot: "10:00", priceWon: 30000 }), { ok: false, error: "slot_taken" });
  assert.deepEqual(createBooking(s, { patient: "Lee", day: "2027-13-01", slot: "10:00", priceWon: 30000 }), { ok: false, error: "invalid_date" });
  assert.equal(findBooking(s, a.value.id).value.patient, "Kim");
});

test("cancelBooking charges 50% on the day or the day before, free 2+ days ahead", () => {
  const s = createStore();
  const book = (slot, priceWon = 30000) => createBooking(s, { patient: "Kim", day: "2027-01-10", slot, priceWon }).value.id;

  assert.equal(cancelBooking(s, book("09:00"), "2027-01-10").value.feeWon, 15000); // same day
  assert.equal(cancelBooking(s, book("10:00"), "2027-01-09").value.feeWon, 15000); // day before
  assert.equal(cancelBooking(s, book("11:00"), "2027-01-08").value.feeWon, 0); // 2 days ahead
  assert.equal(cancelBooking(s, book("12:00", 30010), "2027-01-09").value.feeWon, 15000); // rounds down to 10 won

  const id = book("13:00");
  assert.deepEqual(cancelBooking(s, id, "2027-1-9"), { ok: false, error: "invalid_date" });
  assert.deepEqual(cancelBooking(s, 999, "2027-01-08"), { ok: false, error: "not_found" });
  assert.equal(cancelBooking(s, id, "2027-01-08").value.status, "cancelled");
  assert.deepEqual(cancelBooking(s, id, "2027-01-08"), { ok: false, error: "already_cancelled" });
  assert.equal(createBooking(s, { patient: "Lee", day: "2027-01-10", slot: "13:00", priceWon: 30000 }).ok, true); // slot freed
});
