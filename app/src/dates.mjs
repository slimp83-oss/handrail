// The only module allowed to construct Date objects (ADR-0001). Always UTC.
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function parseDay(day) {
  if (typeof day !== "string" || !ISO.test(day)) return { ok: false, error: "invalid_date" };
  const d = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== day) return { ok: false, error: "invalid_date" };
  return { ok: true, value: day };
}

export function addDays(day, n) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from, to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}
