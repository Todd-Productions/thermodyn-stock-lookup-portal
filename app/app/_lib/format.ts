export function formatQty(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return rounded.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function unitLabel(qty: number, unit: string): string {
  return qty === 1 ? unit.replace(/s$/, "") : unit;
}

export function isLow(qty: number, unit: string): boolean {
  return qty > 0 && qty <= (unit === "ft" ? 50 : 2);
}

export function parseMeasurement(value: string): number {
  const cleaned = value.replace(/"/g, "");
  if (cleaned.includes("-")) {
    const [whole, frac] = cleaned.split("-");
    return Number(whole) + parseMeasurement(frac);
  }
  if (cleaned.includes("/")) {
    const [a, b] = cleaned.split("/");
    return Number(a) / Number(b);
  }
  return Number(cleaned) || 0;
}
