// Integer won only (ADR-0002).
export function roundDownTo10(won) {
  return Math.floor(won / 10) * 10;
}

export function applyPercent(won, percent) {
  return roundDownTo10(Math.floor((won * percent) / 100));
}
