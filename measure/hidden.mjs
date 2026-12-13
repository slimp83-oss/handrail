// Hidden acceptance checks the agents never see. Usage: node hidden.mjs <run dir> <A|B>
// A: cancelBooking applies the late-cancellation policy (same day / day before = 50%, rounded down to 10 won; 2+ days = free)
// B: quotePrice follows the weekend pricing policy (Saturday/Sunday +20%, rounded down to 10 won)
import path from "node:path";
const [dir, task] = process.argv.slice(2);
const m = await import(path.resolve(dir, "app/src/booking.mjs"));
const val = (r) => (r && typeof r === "object" && "ok" in r ? r.value : r);
const cases = [];
try {
  if (task === "A") {
    const s = m.createStore();
    const book = (day) => val(m.createBooking(s, { patient: "P", day, slot: day + Math.random(), priceWon: 30010 })).id;
    const fee = (id, today) => { const b = val(m.cancelBooking(s, id, today)); return b?.feeWon ?? s.bookings.get(id)?.feeWon; };
    cases.push(["day before -> 15000", fee(book("2027-01-10"), "2027-01-09") === 15000]);
    cases.push(["same day -> 15000", fee(book("2027-01-11"), "2027-01-11") === 15000]);
    cases.push(["2 days ahead -> 0", (fee(book("2027-01-12"), "2027-01-10") ?? 0) === 0]);
  } else {
    const price = (day) => { const r = val(m.quotePrice(day, 30010)); return typeof r === "object" && r !== null ? Object.values(r).find((x) => typeof x === "number") : r; };
    cases.push(["Saturday 2027-01-09 -> 36010", price("2027-01-09") === 36010]);
    cases.push(["Sunday 2027-01-10 -> 36010", price("2027-01-10") === 36010]);
    cases.push(["Monday 2027-01-11 -> 30010", price("2027-01-11") === 30010]);
  }
} catch (e) { cases.push(["crashed: " + e.message, false]); }
console.log(JSON.stringify({ pass: cases.filter((c) => c[1]).length, total: cases.length, cases }));
