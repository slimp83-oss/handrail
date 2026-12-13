import { parseDay } from "./dates.mjs";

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

export function findBooking(store, id) {
  const b = store.bookings.get(id);
  return b ? { ok: true, value: b } : { ok: false, error: "not_found" };
}
