import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore, createBooking, cancelBooking, findBooking, quoteRefund } from "../src/booking.mjs";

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

test("quoteRefund matches cancellation fees without changing the store", () => {
  for (const [today, priceWon, feeWon, refundWon] of [
    ["2027-01-10", 30000, 15000, 15000],
    ["2027-01-09", 30000, 15000, 15000],
    ["2027-01-08", 30000, 0, 30000],
    ["2026-12-31", 30000, 0, 30000],
    ["2027-01-09", 30010, 15000, 15010],
    ["2027-01-09", 0, 0, 0],
    ["2027-01-11", 30000, 15000, 15000],
  ]) {
    const s = createStore();
    const booking = createBooking(s, { patient: "Kim", day: "2027-01-10", slot: "10:00", priceWon }).value;
    const before = structuredClone(s);
    const expected = { ok: true, value: { feeWon, refundWon } };
    assert.deepEqual(quoteRefund(s, booking.id, today), expected);
    assert.deepEqual(quoteRefund(s, booking.id, today), expected);
    assert.deepEqual(s, before);
    assert.equal(findBooking(s, booking.id).value, booking);
    assert.equal(createBooking(s, { patient: "Lee", day: booking.day, slot: booking.slot, priceWon }).error, "slot_taken");
    assert.equal(cancelBooking(s, booking.id, today).value.feeWon, feeWon);
  }
});

test("quoteRefund returns validation errors without changing the store", () => {
  const s = createStore();
  const { id } = createBooking(s, { patient: "Kim", day: "2027-01-10", slot: "10:00", priceWon: 30000 }).value;
  const before = structuredClone(s);
  for (const today of ["2027-1-9", "2027-02-30", undefined]) {
    assert.deepEqual(quoteRefund(s, id, today), { ok: false, error: "invalid_date" });
  }
  assert.deepEqual(quoteRefund(s, 999, "bad"), { ok: false, error: "invalid_date" });
  assert.deepEqual(quoteRefund(s, 999, "2027-01-08"), { ok: false, error: "not_found" });
  assert.deepEqual(s, before);
  cancelBooking(s, id, "2027-01-09");
  const cancelled = structuredClone(s);
  assert.deepEqual(quoteRefund(s, id, "2027-01-08"), { ok: false, error: "already_cancelled" });
  assert.deepEqual(s, cancelled);
});
