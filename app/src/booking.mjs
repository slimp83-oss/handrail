import { parseDay, daysBetween } from "./dates.mjs";
import { applyPercent } from "./money.mjs";

// In-memory store for the demo. Errors are returned, never thrown (ADR-0003).
export function createStore() {
  return { bookings: new Map(), nextId: 1 };
}

export function createBooking(store, { patient, day, slot, priceWon }) {
  if (!patient) return { ok: false, error: "missing_patient" };
  const parsed = parseDay(day);
  if (!parsed.ok) return parsed;
  if (!Number.isInteger(priceWon) || priceWon < 0) return { ok: false, error: "invalid_price" };
  for (const b of store.bookings.values()) {
    if (b.day === day && b.slot === slot && b.status === "booked") return { ok: false, error: "slot_taken" };
  }
  const booking = { id: store.nextId++, patient, day, slot, priceWon, status: "booked" };
  store.bookings.set(booking.id, booking);
  return { ok: true, value: booking };
}

// Cancellation policy: on the appointment day or the day before, the fee is 50% of the price.
// Two or more days ahead is free.
export function quoteRefund(store, id, today) {
  const parsed = parseDay(today);
  if (!parsed.ok) return parsed;
  const b = store.bookings.get(id);
  if (!b) return { ok: false, error: "not_found" };
  if (b.status !== "booked") return { ok: false, error: "already_cancelled" };
  const feeWon = daysBetween(today, b.day) <= 1 ? applyPercent(b.priceWon, 50) : 0;
  return { ok: true, value: { feeWon, refundWon: b.priceWon - feeWon } };
}

export function cancelBooking(store, id, today) {
  const quote = quoteRefund(store, id, today);
  if (!quote.ok) return quote;
  const b = store.bookings.get(id);
  b.status = "cancelled";
  b.feeWon = quote.value.feeWon;
  return { ok: true, value: b };
}

export function findBooking(store, id) {
  const b = store.bookings.get(id);
  return b ? { ok: true, value: b } : { ok: false, error: "not_found" };
}
